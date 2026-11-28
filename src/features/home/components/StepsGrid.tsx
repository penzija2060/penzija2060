import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Grid from "@/components/layout/Grid";
import SectionHead from "@/components/layout/SectionHead";
import BrandNumber from "@/components/ui/BrandNumber";
import Text from "@/components/ui/Text";
import { STEPS } from "@/features/recipe/data/steps";

import StepCard from "./StepCard";

const TAKEN = STEPS.filter((step) => step.done).length;

// The recipe in ten cards, with the score ("9/10 steps taken. One remains.") beside the title.
export default function StepsGrid() {
  const { t } = useTranslation();

  return (
    <View>
      <SectionHead
        title={`${t("home.recipeTitle")}\n${t("home.recipeTitleSecond")}`}
        lead={t("home.recipeIntro")}
        aside={
          <View style={styles.score}>
            <View style={styles.figure}>
              <BrandNumber size={{ xs: 48, md: 64 }} color="oxblood">
                {TAKEN}
              </BrandNumber>
              <BrandNumber size={{ xs: 24, md: 32 }} style={styles.of}>
                {`/${STEPS.length}`}
              </BrandNumber>
            </View>
            <Text variant="caption" style={styles.caption}>
              {t("home.recipeScore")}
            </Text>
          </View>
        }
      />
      <Grid columns={{ xs: 1, md: 2 }}>
        {STEPS.map((step) => (
          <StepCard key={step.n} step={step} />
        ))}
      </Grid>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  score: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
  },
  figure: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  of: {
    color: theme.colors.muted,
  },
  caption: {
    maxWidth: 150,
  },
}));
