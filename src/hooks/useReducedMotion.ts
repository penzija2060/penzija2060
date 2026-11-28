import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const noop = () => undefined;

const hasMatchMedia = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function";

function subscribe(onChange: () => void) {
  if (!hasMatchMedia()) return noop;
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// True when the visitor asked the system for less motion. Always false on the server and during
// hydration, so the server HTML and the first client render agree; it switches right after.
// Always false where there is no `matchMedia` (native).
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => hasMatchMedia() && window.matchMedia(QUERY).matches,
    () => false,
  );
}
