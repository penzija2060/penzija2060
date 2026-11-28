import { Platform } from "react-native";

import { createAddressWriter, ADDRESS_DELAY_MS } from "../utils/address";

type FakeWindow = {
  location: { pathname: string; search: string; hash: string };
  history: { state: unknown; replaceState: jest.Mock };
};

const routerState = { id: "router-entry-1" };
const realWindow = Object.getOwnPropertyDescriptor(globalThis, "window");

function fakeWindow(location: Partial<FakeWindow["location"]> = {}): FakeWindow {
  const fake: FakeWindow = {
    location: {
      pathname: "/presmetaj",
      search: "?vozrast=45&plata=90000",
      hash: "#r",
      ...location,
    },
    history: { state: routerState, replaceState: jest.fn() },
  };
  Object.defineProperty(globalThis, "window", { value: fake, configurable: true, writable: true });
  return fake;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, "OS", "web");
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  if (realWindow) Object.defineProperty(globalThis, "window", realWindow);
});

test("writes the new query once the inputs have been still for the delay", () => {
  const { history } = fakeWindow();
  const writer = createAddressWriter();

  writer.write({ age: 50, salary: 80000 });
  jest.advanceTimersByTime(ADDRESS_DELAY_MS - 1);
  expect(history.replaceState).not.toHaveBeenCalled();

  jest.advanceTimersByTime(1);
  expect(history.replaceState).toHaveBeenCalledTimes(1);
  // The router's own state, the same pathname, the new query, the same hash.
  expect(history.replaceState).toHaveBeenCalledWith(
    routerState,
    "",
    "/presmetaj?vozrast=50&plata=80000#r",
  );
});

test("a burst of changes (a dragged slider) is one write, with the last value", () => {
  const { history } = fakeWindow();
  const writer = createAddressWriter();

  for (let salary = 0; salary <= 300000; salary += 500) {
    writer.write({ age: 45, salary });
    jest.advanceTimersByTime(5);
  }
  expect(history.replaceState).not.toHaveBeenCalled();

  jest.advanceTimersByTime(ADDRESS_DELAY_MS);
  expect(history.replaceState).toHaveBeenCalledTimes(1);
  expect(history.replaceState).toHaveBeenCalledWith(
    routerState,
    "",
    "/presmetaj?vozrast=45&plata=300000#r",
  );
});

test("a pause between two changes is two writes", () => {
  const { history } = fakeWindow();
  const writer = createAddressWriter();

  writer.write({ age: 40, salary: 60000 });
  jest.advanceTimersByTime(ADDRESS_DELAY_MS);
  writer.write({ age: 41, salary: 60000 });
  jest.advanceTimersByTime(ADDRESS_DELAY_MS);

  expect(history.replaceState).toHaveBeenCalledTimes(2);
});

test("flush writes what is pending at once and leaves nothing for the timer", () => {
  const { history } = fakeWindow();
  const writer = createAddressWriter();

  writer.write({ age: 50, salary: 80000 });
  writer.flush();
  expect(history.replaceState).toHaveBeenCalledTimes(1);

  jest.advanceTimersByTime(ADDRESS_DELAY_MS * 2);
  expect(history.replaceState).toHaveBeenCalledTimes(1);
  writer.flush();
  expect(history.replaceState).toHaveBeenCalledTimes(1);
});

test("a write that comes due after the page moved on is dropped", () => {
  const fake = fakeWindow();
  const writer = createAddressWriter();

  writer.write({ age: 50, salary: 80000 });
  // A link was followed, or the language switched, before the delay ran out.
  fake.location.pathname = "/en/presmetaj";
  writer.flush();
  jest.advanceTimersByTime(ADDRESS_DELAY_MS);

  expect(fake.history.replaceState).not.toHaveBeenCalled();
});

test("a browser that refuses replaceState does not throw into the handler", () => {
  const { history } = fakeWindow();
  history.replaceState.mockImplementation(() => {
    throw new DOMException("too many calls", "SecurityError");
  });
  const writer = createAddressWriter();

  writer.write({ age: 50, salary: 80000 });
  expect(() => jest.advanceTimersByTime(ADDRESS_DELAY_MS)).not.toThrow();
  expect(history.replaceState).toHaveBeenCalledTimes(1);
});

test("does nothing away from the web", () => {
  jest.replaceProperty(Platform, "OS", "ios");
  const { history } = fakeWindow();
  const writer = createAddressWriter();

  writer.write({ age: 50, salary: 80000 });
  jest.advanceTimersByTime(ADDRESS_DELAY_MS);
  expect(history.replaceState).not.toHaveBeenCalled();
});
