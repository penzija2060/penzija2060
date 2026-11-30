import { Platform } from "react-native";

/**
 * Loads the page again, so its data is read again, and lands on `anchor` (the id of the card the
 * reviewer was working on: the page scrolls inside its own container, so a reload would otherwise
 * start at the top; `useScrollToHash` in `Page` follows the hash once the page is there). A full
 * load is what this private tool uses to show a change: after a sign-in or sign-out it is also what
 * leaves nothing of the old state behind.
 */
export function reloadPage(anchor?: string): void {
  if (Platform.OS !== "web") return;
  if (anchor) window.history.replaceState(null, "", `#${anchor}`);
  window.location.reload();
}
