import type { Responsive } from "@/theme/theme";

// The size of the supporter number on the welcome page. Unbounded 900 is wide (about three quarters
// of its size per character, a separator included): "#10.000" at 72 px is 386 px across and does
// not fit a 360 px phone, whose column is 328. So the size steps down with the number of digits,
// which is a property of the content and is in the server HTML, never a branch on the viewport (a
// number that changed size after first paint would move the page). Inside each step the usual
// breakpoints apply, 96 px from `md` where the column is 640 wide. The line height and the
// letter-spacing follow the size (`BrandNumber`).
export function numberSizes(supporterNumber: number): Responsive {
  const digits = String(Math.trunc(Math.abs(supporterNumber))).length;
  if (digits <= 4) return { xs: 72, md: 96 };
  if (digits === 5) return { xs: 56, md: 96 };
  if (digits === 6) return { xs: 48, md: 96 };
  return { xs: 40, md: 72 };
}
