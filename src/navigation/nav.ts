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

// The footer links, in order. `label` is a translation key (`footer.*`); `footer.about` is the
// caption and `footer.licence` the licence line, not links. `href` is the Macedonian path, with the
// anchor it lands on: render it with `localizedHref`, which keeps the hash.
export const FOOTER: { label: ParseKeys; href: string }[] = [
  { label: "footer.faq", href: "/prasanja" },
  { label: "footer.assumptions", href: "/presmetaj#pretpostavki" },
  { label: "footer.sources", href: "/izvori" },
  { label: "footer.funding", href: "/za-nas#finansii" },
  { label: "footer.changelog", href: "/za-nas#dnevnik" },
  { label: "footer.privacy", href: "/privatnost" },
];
