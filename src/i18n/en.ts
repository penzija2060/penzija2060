// The first draft of every public string; the maintainer reviews them before launch. `mk` is typed
// against this tree, so a key added here and missing there fails typecheck.
export const en = {
  app: {
    brand: "Пензија 2060",
    documentTitle: "Пензија 2060 — your pension is being decided this winter",
    description:
      "A civic initiative to reform the pension system in Macedonia. Every number has a source and a date.",
    language: "Language / Јазик",
  },
  nav: {
    home: "Пензија 2060, home",
    label: "Main navigation",
    calculator: "Calculator",
    recipe: "The recipe",
    path: "The path",
    allies: "Allies",
    mps: "MPs",
    about: "About",
  },
  common: {
    denars: "{{value}} MKD",
    // The unit after a count, glued to it with a no-break space (see `years` in format.ts).
    years: { one: "year", other: "years" },
    copy: "Copy",
    copied: "Copied",
  },
  footer: {
    about:
      "Пензија 2060 is a civic initiative. Every number has a source and a date. The content is free to reuse (CC BY).",
  },
  notFound: {
    title: "Page not found",
    home: "Back to the home page",
  },
};
