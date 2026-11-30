import { act, renderHook } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import { Platform } from "react-native";

import { useScrollToHash } from "../useScrollToHash";

jest.mock("expo-router", () => ({ usePathname: jest.fn() }));

// The few parts of a browser the hook touches, kept small and in this file: Jest here has a
// `window` but no DOM.
type Listener = () => void;
type Fake = { id: string; shown: boolean; scrollIntoView: jest.Mock };

const listeners = new Map<string, Set<Listener>>();
const docListeners = new Map<string, Set<(event: unknown) => void>>();
const element = (id: string, shown = true): Fake => ({ id, shown, scrollIntoView: jest.fn() });
let elements: Fake[] = [];
// What the test replaces on the global object, and what to put back (or take away).
const NAMES = ["addEventListener", "removeEventListener", "location", "document", "CSS"];
const original = new Map(
  NAMES.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const),
);
const define = (name: string, value: unknown) =>
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

const fire = (type: string) => listeners.get(type)?.forEach((listener) => listener());
// A click on `href` (what the link's `href` property reads: an absolute address).
const click = (href: string | null, init: Record<string, unknown> = {}) => {
  const event = {
    button: 0,
    defaultPrevented: true,
    target: { closest: () => (href === null ? null : { href: new URL(href, ORIGIN).href }) },
    ...init,
  };
  for (const listener of docListeners.get("click") ?? []) listener(event);
};
const ORIGIN = "https://site.test";
const setHash = (hash: string, pathname = "/za-nas") =>
  define("location", { hash, pathname, origin: ORIGIN, href: `${ORIGIN}${pathname}${hash}` });
const advance = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, "OS", "web");
  jest.mocked(usePathname).mockReturnValue("/za-nas");
  listeners.clear();
  docListeners.clear();
  elements = [];
  define("addEventListener", (type: string, listener: Listener) => {
    listeners.set(type, (listeners.get(type) ?? new Set()).add(listener));
  });
  define("removeEventListener", (type: string, listener: Listener) => {
    listeners.get(type)?.delete(listener);
  });
  define("document", {
    addEventListener: (type: string, listener: Listener) => {
      docListeners.set(type, (docListeners.get(type) ?? new Set()).add(listener));
    },
    removeEventListener: (type: string, listener: Listener) => {
      docListeners.get(type)?.delete(listener);
    },
    querySelectorAll: (selector: string) =>
      elements
        .filter((fake) => selector === `[id="${fake.id}"]`)
        .map((fake) => ({
          getClientRects: () => (fake.shown ? [{}] : []),
          scrollIntoView: fake.scrollIntoView,
        })),
  });
  define("CSS", { escape: (value: string) => value });
  setHash("");
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  for (const [name, descriptor] of original) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});

describe("useScrollToHash", () => {
  it("scrolls the anchor to the top of its container once the page is there", async () => {
    const target = element("greska");
    elements = [target];
    setHash("#greska");
    await renderHook(() => useScrollToHash());

    await advance(0);
    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
  });

  it("tries again while the page settles, at 150, 500 and 1200 ms", async () => {
    const target = element("greska");
    elements = [target];
    setHash("#greska");
    await renderHook(() => useScrollToHash());

    await advance(1300);
    expect(target.scrollIntoView).toHaveBeenCalledTimes(4);
  });

  it("aims at the element that is on screen, not a hidden duplicate with the same id", async () => {
    const hidden = element("greska", false);
    const shown = element("greska");
    elements = [hidden, shown];
    setHash("#greska");
    await renderHook(() => useScrollToHash());

    await advance(0);
    expect(shown.scrollIntoView).toHaveBeenCalled();
    expect(hidden.scrollIntoView).not.toHaveBeenCalled();
  });

  it("reads a hash that is percent-encoded", async () => {
    const target = element("грешка");
    elements = [target];
    setHash(`#${encodeURIComponent("грешка")}`);
    await renderHook(() => useScrollToHash());

    await advance(0);
    expect(target.scrollIntoView).toHaveBeenCalled();
  });

  it("does not throw on a hash that is not valid percent-encoding, such as #%", async () => {
    const target = element("greska");
    elements = [target];
    setHash("#%");
    await renderHook(() => useScrollToHash());

    // The timers on mount, the two events a visitor's back button fires, and a click on a link
    // to such a hash: none may throw, and none scrolls anywhere.
    await advance(1300);
    expect(() => fire("hashchange")).not.toThrow();
    expect(() => fire("popstate")).not.toThrow();
    expect(() => click("/za-nas#%")).not.toThrow();
    await advance(1300);
    expect(target.scrollIntoView).not.toHaveBeenCalled();
  });

  it("does nothing without a hash, or when nothing on the page has that id", async () => {
    const target = element("greska");
    elements = [target];
    await renderHook(() => useScrollToHash());
    await advance(1300);
    expect(target.scrollIntoView).not.toHaveBeenCalled();

    setHash("#nema-takov");
    fire("hashchange");
    await advance(1300);
    expect(target.scrollIntoView).not.toHaveBeenCalled();
  });

  it("stops pulling the page back once the visitor scrolls", async () => {
    const target = element("greska");
    elements = [target];
    setHash("#greska");
    await renderHook(() => useScrollToHash());

    await advance(0);
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
    fire("wheel");
    await advance(1300);
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("follows a hash the visitor asks for later, even after they scrolled", async () => {
    const target = element("finansii");
    elements = [target];
    await renderHook(() => useScrollToHash());
    fire("pointerdown");

    setHash("#finansii");
    fire("hashchange");
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
    fire("popstate");
    expect(target.scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it("follows a click on a link to another section of the page, which the router handles itself", async () => {
    const target = element("finansii");
    elements = [target];
    setHash("");
    await renderHook(() => useScrollToHash());
    fire("pointerdown");

    // The router has handled the click (`defaultPrevented`) and not yet changed the address.
    click("/za-nas#finansii");
    await advance(0);
    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    await advance(150);
    expect(target.scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it("scrolls again when the same link is clicked twice, as a plain anchor does", async () => {
    const target = element("finansii");
    elements = [target];
    setHash("#finansii");
    await renderHook(() => useScrollToHash());
    await advance(1300);
    target.scrollIntoView.mockClear();

    click("/za-nas#finansii");
    await advance(0);
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("ignores clicks that are not asking for a section of this page", async () => {
    const target = element("finansii");
    elements = [target];
    await renderHook(() => useScrollToHash());

    click("/izvori#finansii");
    click("https://other.test/za-nas#finansii");
    click("/za-nas");
    click(null);
    click("/za-nas#finansii", { ctrlKey: true });
    click("/za-nas#finansii", { metaKey: true });
    click("/za-nas#finansii", { button: 1 });
    await advance(1300);
    expect(target.scrollIntoView).not.toHaveBeenCalled();
  });

  it("removes every listener when the page goes", async () => {
    const { unmount } = await renderHook(() => useScrollToHash());
    await unmount();

    for (const type of [
      "hashchange",
      "popstate",
      "wheel",
      "touchstart",
      "keydown",
      "pointerdown",
    ]) {
      expect(listeners.get(type)?.size ?? 0).toBe(0);
    }
    expect(docListeners.get("click")?.size ?? 0).toBe(0);
  });

  it("does nothing off the web", async () => {
    jest.replaceProperty(Platform, "OS", "ios");
    const target = element("greska");
    elements = [target];
    setHash("#greska");
    await renderHook(() => useScrollToHash());

    await advance(1300);
    expect(target.scrollIntoView).not.toHaveBeenCalled();
    expect(docListeners.get("click")?.size ?? 0).toBe(0);
  });
});
