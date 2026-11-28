import { Platform } from "react-native";

import type { Inputs } from "../model";
import { paramsFromInputs } from "./params";

// How long the inputs sit still before the address follows them. A slider fires an `input` event
// for every step of a drag, and browsers limit `replaceState` (Safari throws a SecurityError past
// about 100 calls in 30 seconds; Chromium and Firefox throttle past about 200 in 10 seconds), after
// which the address would stop following the inputs.
export const ADDRESS_DELAY_MS = 200;

export type AddressWriter = {
  // Schedule the address to show `inputs`; a later call within the delay replaces this one.
  write: (inputs: Inputs) => void;
  // Write what is pending now (a page that is going away).
  flush: () => void;
};

const currentAddress = () => `${window.location.pathname}${window.location.search}`;

// Keeps the router's history state (react-navigation finds its way back with it), the pathname and
// the hash; only the query changes. The address is a convenience: it never throws into the handler
// that is updating the numbers.
function replaceAddress(inputs: Inputs) {
  try {
    const { pathname, hash } = window.location;
    window.history.replaceState(
      window.history.state,
      "",
      `${pathname}?${paramsFromInputs(inputs)}${hash}`,
    );
  } catch {
    // A browser that refuses the call (rate limit, sandbox): the numbers still work.
  }
}

// Web only; elsewhere it does nothing. A write that comes due after the page moved on (a link was
// followed, the language was switched) is dropped rather than stamped onto the new address.
export function createAddressWriter(delayMs = ADDRESS_DELAY_MS): AddressWriter {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Inputs | undefined;
  let startedAt = "";

  const flush = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    const inputs = pending;
    pending = undefined;
    if (inputs && currentAddress() === startedAt) replaceAddress(inputs);
  };

  const write = (inputs: Inputs) => {
    if (Platform.OS !== "web") return;
    if (pending === undefined) startedAt = currentAddress();
    pending = inputs;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(flush, delayMs);
  };

  return { write, flush };
}
