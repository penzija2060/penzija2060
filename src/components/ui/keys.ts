// A checkbox or a radio is toggled with the space bar, which React Native Web's `Pressable` only
// turns into a press for a `button` role. The handler goes in as a plain object because the types
// of a Pressable do not list `onKeyDown`.
type KeyEvent = { key: string; preventDefault: () => void };

export const onSpace = (action: () => void): object => ({
  onKeyDown: (event: KeyEvent) => {
    if (event.key !== " " && event.key !== "Spacebar") return;
    // The page would scroll otherwise.
    event.preventDefault();
    action();
  },
});
