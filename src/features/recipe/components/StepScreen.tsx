import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import JsonLd from "@/components/layout/JsonLd";
import Page from "@/components/layout/Page";
import UpdatedLine from "@/components/ui/UpdatedLine";
import { UPDATED as STEPS_UPDATED } from "../data/steps";
import { UPDATED as SOURCES_UPDATED } from "@/features/sources/data/sources";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import TextLink from "@/components/ui/TextLink";
import type { Inputs } from "@/features/calculator/model";
import { useLanguage } from "@/i18n/provider";
import { article, breadcrumbs } from "@/lib/jsonld";
import { latestUpdated } from "@/lib/updated";

import type { Step } from "../data/types";
import FactsTable from "./FactsTable";
import InsteadBox from "./InsteadBox";
import PersonalCost from "./PersonalCost";
import ShareRow from "./ShareRow";
import StepNav from "./StepNav";

type Props = {
  step: Step;
  // The calculation a shared link carries, if any (see `stepLoader`).
  inputs: Inputs | null;
  fromUrl: boolean;
  // The site's origin, for the structured data.
  origin: string;
};

// One step of the recipe, in the order of the mock: where you are, the step and what it means, then
// two columns from `lg`: the facts and why this is a step towards ruin, beside what it costs you
// and the rule that would replace it. The share card closes the page. The cards are of one rank:
// every title is an h2 in the outline, set at the h3 size so none competes with the page's title.
export default function StepScreen({ step, inputs, fromUrl, origin }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const updated = latestUpdated(STEPS_UPDATED, SOURCES_UPDATED);

  return (
    <Page>
      <View style={styles.page}>
        <View style={styles.head}>
          <View style={styles.crumb}>
            <TextLink href="/recept" label={t("recipe.title")} quiet />
            <Text variant="caption">{t("recipe.crumb", { n: step.n })}</Text>
          </View>
          <StepNav current={step.n} />
          <Heading level="h1">{step.title[language]}</Heading>
          <Text style={styles.lead}>{step.definition[language]}</Text>
        </View>
        <View style={styles.detail}>
          <View style={styles.main}>
            <FactsTable step={step} />
            <View style={styles.why}>
              <Heading level="h3" aria-level={2}>
                {t("recipe.whyTitle")}
              </Heading>
              <Text style={styles.whyText}>{step.why[language]}</Text>
            </View>
          </View>
          <View style={styles.side}>
            <PersonalCost step={step} initial={inputs} fromUrl={fromUrl} />
            <InsteadBox step={step} />
          </View>
        </View>
        <ShareRow step={step} />
      </View>
      <UpdatedLine dates={[STEPS_UPDATED, SOURCES_UPDATED]} />
      <JsonLd
        data={[
          article(step, language, origin, updated),
          breadcrumbs(
            [
              { name: t("recipe.title"), path: "/recept" },
              { name: step.title[language], path: `/recept/${step.n}` },
            ],
            origin,
            language,
          ),
        ]}
      />
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Title to content: 32 (spec section 6); the share card sits the same distance below.
  page: {
    gap: theme.space.s6,
  },
  head: {
    maxWidth: 760,
    gap: theme.space.s3,
  },
  // Where you are: the recipe (a link) and the step's place in it, one line.
  crumb: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: theme.space.s3,
  },
  lead: {
    ...theme.typography.lead,
    color: theme.colors.body,
  },
  // Cards: 16 apart. Two columns from `lg`, the facts a little wider than the rest (1.2 to 1); the
  // basis stays `auto` while they stack, because a zero basis in a column collapses them.
  detail: {
    flexDirection: { xs: "column", lg: "row" },
    alignItems: { xs: "stretch", lg: "flex-start" },
    gap: theme.space.s4,
  },
  main: {
    flexGrow: 1.2,
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
    gap: theme.space.s4,
  },
  side: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
    gap: theme.space.s4,
  },
  why: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s3,
  },
  whyText: {
    maxWidth: theme.layout.measure,
    color: theme.colors.body,
  },
}));
