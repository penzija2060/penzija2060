import { useEffect, useState } from "react";

// True while a place is showing new numbers for the first time: from the render that puts them on
// screen until two frames later, and only when `swapping` says the numbers differ from what the
// server's HTML showed. The place hides itself (`visibility: hidden`) for that stretch, so the
// browser never compares the words around a number before and after the number's width changed,
// which it would count as a layout shift (the text after a wider number starts further right).
// Hidden content keeps its room, so nothing else moves. Two frames, because the first painted
// frame must be the hidden one. False on the server and in the first client render, and where
// there are no animation frames to wait for (nothing could ever reveal the place again).
export function useConcealed(swapping: boolean): boolean {
  const [revealed, setRevealed] = useState(false);
  const canWait = typeof requestAnimationFrame === "function";

  useEffect(() => {
    if (!swapping || !canWait) return undefined;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setRevealed(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [swapping, canWait]);

  return swapping && canWait && !revealed;
}
