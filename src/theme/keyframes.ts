// Unistyles turns `_web` styles into plain CSS declarations and has no way to carry a keyframes
// object, so the @keyframes rule lives in the page's base CSS (src/app/+html.tsx) and styles
// refer to it by name.
export const RISE_ANIMATION = "penzija-rise";

export const keyframesCss = `@keyframes ${RISE_ANIMATION} { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }`;
