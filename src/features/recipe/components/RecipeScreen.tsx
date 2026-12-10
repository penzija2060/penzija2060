import { useTranslation } from "react-i18next";
import { View } from "react-native";

import Page from "@/components/layout/Page";
import UpdatedLine from "@/components/ui/UpdatedLine";
import { UPDATED as STEPS_UPDATED } from "../data/steps";
import SectionHead from "@/components/layout/SectionHead";
import StepsGrid from "@/features/home/components/StepsGrid";

// The recipe's own page: its name as the page's h1, then the same ten cards as the home page, with
// the headline and the score above them.
export default function RecipeScreen() {
  const { t } = useTranslation();

  return (
    <Page>
      <View>
        <SectionHead level="h1" title={t("recipe.title")} />
        <StepsGrid />
      </View>
      <UpdatedLine dates={[STEPS_UPDATED]} />
    </Page>
  );
}
