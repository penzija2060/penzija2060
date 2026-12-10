import Page from "@/components/layout/Page";
import UpdatedLine from "@/components/ui/UpdatedLine";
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
// strip, the ten steps, the demands now and later, the allies, the founder band. The hero is a
// band across the whole page (its ghost year sits at the page's edge); the rest is the column.
export default function HomeScreen({ data }: { data: HomeData }) {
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
      <UpdatedLine dates={[HOME_UPDATED, STEPS_UPDATED, SEED_UPDATED]} />
    </Page>
  );
}
