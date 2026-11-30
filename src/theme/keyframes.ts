// Unistyles turns `_web` styles into plain CSS declarations and has no way to carry a keyframes
// object, so the @keyframes rules live in the page's base CSS (src/app/+html.tsx) and styles
// refer to them by name. The reduced-motion rule sits next to them because the server HTML plays
// the entrance before any script can ask `useReducedMotion()`; it resets `animation` and
// `transition` for every element, so the hover fades and the bars' growth stop with the entrance
// (the JS side, `useReducedMotion()`, stops them from being asked for at all). A style that
// animates must therefore REST in its finished state (the animation only starts from the hidden
// one), so `animation: none` leaves it fully shown.
export const RISE_ANIMATION = "penzija-rise";
// The highlighter under a headline phrase drawing itself: the mark rests at full width.
export const DRAW_ANIMATION = "penzija-draw";

export const keyframesCss = `@keyframes ${RISE_ANIMATION} { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }\n@keyframes ${DRAW_ANIMATION} { from { background-size: 0% 100%; } to { background-size: 100% 100%; } }\n@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }`;
