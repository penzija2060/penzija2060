export const breakpoints = {
  xs: 0,
  sm: 561,
  md: 721,
  lg: 1025,
  xl: 1360,
} as const;

type Breakpoint = keyof typeof breakpoints;
export type Responsive = Partial<Record<Breakpoint, number>>;

const scaled = (sizes: Responsive, lineHeightRatio: number) => ({
  fontSize: sizes,
  lineHeight: Object.fromEntries(
    Object.entries(sizes).map(([breakpoint, size]) => [
      breakpoint,
      Math.round(size * lineHeightRatio),
    ]),
  ) as Responsive,
});

// Tones with one meaning each (spec section 6). Oxblood: a step that was taken, a demand with no
// progress, against. Copper: now, in draft, partial. Teal: 2060, the blueprint, done, good, for.
// Neutral: a proposal, no reply. Nothing else is saturated; never a party colour.
export const tones = {
  bad: { mark: "#8E1F23", ink: "#8E1F23", surface: "#F4E3E3", line: "#DDB3B3" },
  mid: { mark: "#B0662E", ink: "#7A4114", surface: "#F5E6D9", line: "#E5C7AE" },
  good: { mark: "#1F8A6A", ink: "#13664E", surface: "#DFF2EC", line: "#B5DDD0" },
  neutral: { mark: "#9A9EA4", ink: "#44494F", surface: "#EBEBE7", line: "#E3E3DF" },
} as const;

export type Tone = keyof typeof tones;

const card = {
  backgroundColor: "#FFFFFF",
  borderWidth: 1,
  borderColor: "#E3E3DF",
  borderRadius: 20,
} as const;

export const lightTheme = {
  surfaces: { card },
  colors: {
    background: "#F4F4F2",
    card: card.backgroundColor,
    line: card.borderColor,
    // Text inputs only: the 1 px `line` is 1.3:1 on white, too faint an edge for low vision;
    // this is 3.8:1 on white and 3.4:1 on the ground (WCAG 1.4.11 asks 3:1). Launch checklist, C16.
    lineStrong: "#80848A",
    soft: "#EBEBE7",
    track: "#E9E9E5",
    ink: "#1F2328",
    body: "#44494F",
    muted: "#565B62",
    faint: "#9A9EA4",
    primary: "#3D4754",
    primaryHover: "#2F3742",
    onPrimary: "#FFFFFF",
    onPrimaryMuted: "#E3E6EA",
    // The highlighter mark under "оваа зима".
    highlight: "#F0D9C2",
    // The faint "2060" behind the hero: desktop and tablet, then the lighter phone tint.
    ghost: "#EAEAE6",
    ghostPhone: "#EDEDE9",
    // Header rows of data tables.
    tableHead: "#F8F8F6",
  },
  tones,
  space: {
    s1: 4,
    s2: 8,
    s3: 12,
    s4: 16,
    s5: 24,
    s6: 32,
    s7: 48,
    s8: 64,
  },
  radius: {
    xs: 6,
    sm: 12,
    md: 16,
    lg: 20,
    // The large white panels that hold a page's sections (spec section 6).
    panel: 24,
    xl: 28,
    pill: 999,
  },
  // Web font stacks: the family, then its fallback face (`<Family> Fallback`, in
  // public/fonts/fonts.css, written by scripts/fonts.ts), which stands in until the file has
  // loaded (the faces are `font-display: optional`: a font that is late is not swapped in) and is
  // scaled to occupy about the same space; then the system fonts for a browser that lacks the
  // fallback's `local()` font (stock Android: there nothing is scaled). The site is web only; this
  // file is also read by Node scripts, so it does not branch on `Platform`.
  fonts: {
    body: "Onest, 'Onest Fallback', 'Helvetica Neue', Arial, sans-serif",
    mono: "'JetBrains Mono', 'JetBrains Mono Fallback', ui-monospace, monospace",
    // Only for the brand number: "2060" in the wordmark, "Не во 2060.", the ghost year, the
    // supporter number and the 9/10 score.
    display: "Unbounded, 'Unbounded Fallback', Onest, 'Onest Fallback', sans-serif",
  },
  layout: {
    maxWidth: 1240,
    // The widest a run of text gets (a lead, a paragraph in a card, a footnote): about 66 Cyrillic
    // characters at 16 px, so a line can be read without losing the return sweep. The card around
    // it keeps its width.
    measure: 640,
    gutter: { xs: 16, sm: 24, md: 32 },
    // Space between page sections: phone, tablet, desktop.
    section: { xs: 56, md: 72, lg: 96 },
    pad: { xs: 16, md: 20, lg: 24 },
    gap: { xs: 12, md: 16 },
    // Inside the large white cards (panels) that hold a page's sections.
    panelPad: { xs: 20, md: 28, lg: 32 },
  },
  typography: {
    display: scaled({ xs: 40, md: 52, lg: 64 }, 1.05),
    // Side-by-side hero: the sentence next to the big "Не во 2060." line.
    heroSentence: scaled({ xs: 36, md: 44, lg: 48 }, 1.05),
    heroDisplay: scaled({ xs: 60, md: 72, lg: 88 }, 0.95),
    // Phone and tablet headings run to three lines in a narrow column, so their leading is looser
    // (1.12 and 1.2) than the desktop's (1.08 and 1.15), where a heading rarely stacks that deep.
    h1: { fontSize: { xs: 34, md: 44, lg: 52 }, lineHeight: { xs: 38, md: 49, lg: 56 } },
    h2: { fontSize: { xs: 26, md: 32, lg: 36 }, lineHeight: { xs: 31, md: 38, lg: 41 } },
    h3: scaled({ xs: 20, lg: 24 }, 1.2),
    stat: scaled({ xs: 30, lg: 40 }, 1.1),
    lead: scaled({ xs: 17, lg: 19 }, 1.55),
    // Fixed sizes: body text, then smaller ones for captions, chips, table headers, dense rows
    // and chart labels. `Text`'s variants read these.
    body: { fontSize: 16, lineHeight: 25 },
    caption: { fontSize: 14, lineHeight: 20 },
    small: { fontSize: 13, lineHeight: 18 },
    micro: { fontSize: 12, lineHeight: 16 },
  },
} as const;

export type AppTheme = typeof lightTheme;

// The name of the theme Unistyles starts in (`settings.initialTheme` in src/unistyles.ts), and the
// class it puts on <html>, which src/app/+html.tsx renders into the server HTML.
export const INITIAL_THEME = "light";
