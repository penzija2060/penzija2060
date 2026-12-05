import type { LocalizedText } from "@/i18n/languages";

// One row of the "Македонија денес" table: a labelled value with the registry ids that back it.
export type Fact = { label: LocalizedText; value: LocalizedText; sourceIds: string[] };

// The two-letter code names the flag file, `public/flags/<code>.svg`.
export type CountryCode = "au" | "cl" | "dk" | "gb" | "nl" | "nz" | "se" | "sg";

export type Country = { name: LocalizedText; code: CountryCode; what: LocalizedText };

// Where the government's current drafts stand against the step's "instead" rule.
export type DraftStatus = "none" | "draft" | "partial" | "here";

// The personal cost the model can derive for a step by holding everything else constant.
export type StepCost = "entryFee" | "allocation" | "delay";

export type Step = {
  n: number;
  slug: string;
  title: LocalizedText;
  definition: LocalizedText;
  // The one line on the home card and the share card, with its sources.
  summary: LocalizedText;
  summarySourceIds: string[];
  done: boolean;
  // The year the step was taken, when one date is honest ("од 2006, уште трае").
  since?: string;
  facts: Fact[];
  why: LocalizedText;
  instead: {
    rule: LocalizedText;
    countries: Country[];
    draftStatus: DraftStatus;
    draftNote: LocalizedText;
    sourceIds: string[];
  };
  cost?: StepCost;
};
