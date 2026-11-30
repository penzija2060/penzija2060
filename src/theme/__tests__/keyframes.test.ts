import { DRAW_ANIMATION, RISE_ANIMATION, keyframesCss } from "@/theme/keyframes";

// The rules of the `@media (prefers-reduced-motion: reduce)` block.
const reducedMotionRules = () => {
  const start = keyframesCss.indexOf("@media (prefers-reduced-motion: reduce)");
  return start < 0 ? "" : keyframesCss.slice(start);
};

test("every animation the styles name has its keyframes in the base CSS", () => {
  for (const name of [RISE_ANIMATION, DRAW_ANIMATION]) {
    expect(keyframesCss).toContain(`@keyframes ${name} {`);
  }
});

test("a visitor who asked for less motion gets no animation and no transition anywhere", () => {
  const rules = reducedMotionRules();
  expect(rules).toMatch(/\*\s*{[^}]*animation:\s*none\s*!important/);
  expect(rules).toMatch(/\*\s*{[^}]*transition:\s*none\s*!important/);
});
