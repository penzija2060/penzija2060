import type { Inputs } from "@/features/calculator/model";
import type { RoadmapItem } from "@/features/roadmap/types";
import type { Language } from "@/i18n/languages";

import type { ASSEMBLY_SEATS } from "../mps/data/assembly";

// What the data strip, the hero's trust line and the allies tiles show. `lastNumber` is the last
// supporter number ever assigned (the hero says "#lastNumber + 1"), which is not the count.
export type HomeCounts = {
  supporters: number;
  lastNumber: number;
  organisations: number;
  mpsFor: number;
  mpsTotal: typeof ASSEMBLY_SEATS;
};

// The home loader's data: plain JSON, in the server HTML and handed to the client as it is.
export type HomeData = {
  language: Language;
  // For the structured data (JSON-LD): the site's origin and the public contact address
  // (`CONTACT_EMAIL`, null until set).
  origin: string;
  contactEmail: string | null;
  counts: HomeCounts;
  demands: RoadmapItem[];
  // The calculator inputs of a shared link (`?vozrast=…&plata=…`), or null when none was shared.
  inputs: Inputs | null;
  fromUrl: boolean;
  // Sample data (development without a database): the counts are placeholders.
  isSample: boolean;
  emailAvailable: boolean;
  emailSenderIsTest: boolean;
  viberUrl?: string;
};
