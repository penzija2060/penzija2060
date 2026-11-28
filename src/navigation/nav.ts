import type { ParseKeys } from "i18next";

// The six header links, in order. `href` is the Macedonian path; render it with `localizedHref`.
// The label is `nav.<key>` in the translation trees.
export const NAV: {
  key: "calculator" | "recipe" | "path" | "allies" | "mps" | "about";
  href: "/presmetaj" | "/recept" | "/patot" | "/sojuznici" | "/pratenici" | "/za-nas";
}[] = [
  { key: "calculator", href: "/presmetaj" },
  { key: "recipe", href: "/recept" },
  { key: "path", href: "/patot" },
  { key: "allies", href: "/sojuznici" },
  { key: "mps", href: "/pratenici" },
  { key: "about", href: "/za-nas" },
];

// The footer links: Task 14 fills this in. `label` is a translation key (`footer.*`, or a `nav.*`
// one); `footer.about` is the caption, not a link. `href` is the Macedonian path.
export const FOOTER: { label: ParseKeys; href: string }[] = [];
