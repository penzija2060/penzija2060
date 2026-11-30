import { usePathname } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

// How long after the page appears to keep looking for the anchor: the server HTML is there at
// once, the page's script (and the fonts and sheets that come with it) a little later.
const ATTEMPTS_MS = [0, 150, 500, 1200];

// After a click on a link to a section of this page the router needs a moment to show the page.
const AFTER_CLICK_MS = [0, 150];

// What the visitor does to take the page back from the hash: scrolling, tapping or typing.
const TAKEOVER_EVENTS = ["wheel", "touchstart", "keydown", "pointerdown"] as const;

const isBrowser = () =>
  typeof window !== "undefined" &&
  typeof window.addEventListener === "function" &&
  typeof document !== "undefined" &&
  typeof document.querySelectorAll === "function";

// The id a hash names. A hash that is not valid percent-encoding (`#%`) names nothing: it must not
// throw from a timer or an event handler.
function idOf(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return "";
  }
}

// The element with this id. Server rendering can leave a hidden duplicate of a page, so the one
// with a box on screen is the one to aim at.
function anchor(id: string): Element | null {
  if (!id) return null;
  return (
    [...document.querySelectorAll(`[id="${CSS.escape(id)}"]`)].find(
      (element) => element.getClientRects().length > 0,
    ) ?? null
  );
}

const scrollTo = (id: string) => anchor(id)?.scrollIntoView({ block: "start" });
const scrollToHash = () => scrollTo(idOf(window.location.hash));

// The section a click asks for: the hash of the link under it, when the link goes to another place
// on the page the visitor is already on (a footer link to `/za-nas#greska` on `/za-nas`). A click
// that opens a new tab is not asking for one. The router handles the click itself (it calls
// `preventDefault`), so that is no reason to skip it.
function sectionClicked(event: MouseEvent): string | null {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    return null;
  }
  const target = event.target as Element | null;
  const link = target?.closest?.<HTMLAnchorElement>("a[href]");
  if (!link || link.target === "_blank") return null;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) {
    return null;
  }
  return url.hash ? idOf(url.hash) : null;
}

/**
 * Links like `/za-nas#greska`. The page scrolls inside its own container and renders after the
 * browser's own jump to a hash, so this scrolls to the anchor once the page is there, and again
 * when the hash changes. A link to another section of the page the visitor is on changes the
 * address without any event (the router replaces the history entry), so the click on it is
 * watched instead; clicking the same link twice scrolls twice, as a plain anchor does.
 *
 * It stops trying as soon as the visitor takes over, so a late attempt never pulls the page back
 * from where they scrolled to. Scrolling to an anchor moves nothing: it is not a layout shift.
 */
export function useScrollToHash() {
  const pathname = usePathname();

  useEffect(() => {
    // Nothing to scroll without a browser (the server runs no effects; a renderer that only
    // stands in for one, in a test, has no events and no document to look in).
    if (Platform.OS !== "web" || !isBrowser()) return undefined;

    let visitorTookOver = false;
    const timers = ATTEMPTS_MS.map((delay) =>
      setTimeout(() => {
        if (!visitorTookOver) scrollToHash();
      }, delay),
    );
    const takeOver = () => {
      visitorTookOver = true;
    };
    // A hash the visitor asked for (back/forward, or a link the browser follows) is always
    // followed.
    const follow = () => {
      visitorTookOver = false;
      scrollToHash();
    };
    const onClick = (event: MouseEvent) => {
      const id = sectionClicked(event);
      if (id === null) return;
      visitorTookOver = false;
      for (const delay of AFTER_CLICK_MS) timers.push(setTimeout(() => scrollTo(id), delay));
    };

    for (const type of TAKEOVER_EVENTS) window.addEventListener(type, takeOver, { passive: true });
    window.addEventListener("hashchange", follow);
    window.addEventListener("popstate", follow);
    // After the router's own handler, which runs first on the way up.
    document.addEventListener("click", onClick);

    return () => {
      timers.forEach(clearTimeout);
      for (const type of TAKEOVER_EVENTS) window.removeEventListener(type, takeOver);
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("popstate", follow);
      document.removeEventListener("click", onClick);
    };
  }, [pathname]);
}
