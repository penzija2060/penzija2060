// react-dom ships no types here; the facts-table test renders to static markup with this one call.
declare module "react-dom/server" {
  import type { ReactNode } from "react";
  export function renderToStaticMarkup(node: ReactNode): string;
}
