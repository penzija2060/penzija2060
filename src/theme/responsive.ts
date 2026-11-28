import type { Responsive } from "./theme";

const mapSizes = (sizes: Responsive, map: (size: number) => number): Responsive =>
  Object.fromEntries(Object.entries(sizes).map(([key, size]) => [key, map(size)])) as Responsive;

// Letter-spacing in em, as a pixel value per breakpoint, so it follows a responsive font size.
export const tracking = (sizes: Responsive, em: number): Responsive =>
  mapSizes(sizes, (size) => em * size);

// Every breakpoint's size times `ratio`, in whole pixels (a line height, or a smaller companion
// size set beside a big one).
export const scaleSizes = (sizes: Responsive, ratio: number): Responsive =>
  mapSizes(sizes, (size) => Math.round(ratio * size));
