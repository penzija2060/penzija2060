import { useTranslation } from "react-i18next";
import { View } from "react-native";

import Page from "@/components/layout/Page";
import UpdatedLine from "@/components/ui/UpdatedLine";
import { UPDATED as ASSUMPTIONS_UPDATED } from "../data/assumptions";
import { UPDATED as EXAMPLES_UPDATED } from "../data/examples";
import { UPDATED as PRESETS_UPDATED } from "../data/presets";
import SectionHead from "@/components/layout/SectionHead";

import type { Inputs } from "../model";
import AssumptionsList from "./AssumptionsList";
import CalculatorPanel from "./CalculatorPanel";
import WorkedExamples from "./WorkedExamples";

type Props = {
  initial: Inputs;
  fromUrl: boolean;
};

// The full calculator page: the panel (with a link to this exact calculation) and every assumption
// with its sources. A new link opened on this page starts the panel afresh, hence the key.
export default function CalculatorScreen({ initial, fromUrl }: Props) {
  const { t } = useTranslation();

  return (
    <Page>
      <View>
        <SectionHead level="h1" title={t("calculator.title")} />
        <CalculatorPanel
          key={`${fromUrl}:${initial.age}:${initial.salary}`}
          initial={initial}
          fromUrl={fromUrl}
          standalone
        />
      </View>
      <WorkedExamples />
      <AssumptionsList />
      <UpdatedLine dates={[ASSUMPTIONS_UPDATED, PRESETS_UPDATED, EXAMPLES_UPDATED]} />
    </Page>
  );
}
