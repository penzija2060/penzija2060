import { useSyncExternalStore } from "react";

// Nothing to subscribe to: the value only changes between the server and client snapshots.
const unsubscribe = () => undefined;
const subscribe = () => unsubscribe;

// False in the server HTML and during hydration, true once the page's JavaScript is running.
// Pages render before their script loads, so a form typed into earlier would be reset.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
