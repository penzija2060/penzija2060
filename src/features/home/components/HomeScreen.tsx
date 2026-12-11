import { useTranslation } from "react-i18next";

import JsonLd from "@/components/layout/JsonLd";
import Page from "@/components/layout/Page";
import TextLink from "@/components/ui/TextLink";
import UpdatedLine from "@/components/ui/UpdatedLine";
import { useLanguage } from "@/i18n/provider";
import { organization, webSite } from "@/lib/jsonld";
import { UPDATED as HOME_UPDATED } from "@/features/home/data/home";
import { UPDATED as STEPS_UPDATED } from "@/features/recipe/data/steps";
import { UPDATED as SEED_UPDATED } from "@/features/roadmap/data/seed";

import type { HomeData } from "../types";
import AlliesTiles from "./AlliesTiles";
import DataStrip from "./DataStrip";
import DemandLists from "./DemandLists";
import FounderBand from "./FounderBand";
import Hero from "./Hero";
import StepsGrid from "./StepsGrid";

// The home page, in the order of the mock: the hero with the calculator and the join form, the data
// strip, the ten steps, the demands now and later, the allies, the founder band, then a link to the
// questions page. The hero is a band across the whole page (its ghost year sits at the page's
// edge); the rest is the column.
export default function HomeScreen({ data }: { data: HomeData }) {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <Page
      banner={
        <Hero data={data}>
          <DataStrip counts={data.counts} isSample={data.isSample} />
        </Hero>
      }
    >
      <StepsGrid />
      <DemandLists demands={data.demands} />
      <AlliesTiles counts={data.counts} />
      <FounderBand />
      {/* Not wrapped with the updated line: a block that is half link is dropped by a reader
          that keeps only the content (Readability), and the date with it. */}
      <TextLink href="/prasanja" label={t("faq.homeLink")} />
      <UpdatedLine dates={[HOME_UPDATED, STEPS_UPDATED, SEED_UPDATED]} />
      <JsonLd
        data={[
          organization(data.origin, data.contactEmail ?? undefined),
          webSite(data.origin, language),
        ]}
      />
    </Page>
  );
}
