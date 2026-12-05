import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Grid from "@/components/layout/Grid";
import SectionHead from "@/components/layout/SectionHead";
import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";

import { LAW_NOTE, LAW_STEPS } from "../data/law";

// How ten thousand voters propose a law (Article 71 of the Constitution, Articles 66-73 of the Law
// on Referendum): five steps in one panel, in a row from `lg`, two across on a tablet, one on a
// phone. The caption names the legal basis and the check that is still open.
export default function LawCards() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <View>
      <SectionHead title={t("path.lawTitle")} />
      <View style={styles.panel}>
        <Grid columns={{ xs: 1, md: 2, lg: 5 }}>
          {LAW_STEPS.map((step) => (
            <View key={step.articles.en} style={styles.step}>
              <Text variant="mono" style={styles.articles}>
                {step.articles[language]}
              </Text>
              <Text variant="label" style={styles.title}>
                {step.title[language]}
              </Text>
              <Text style={styles.text}>{step.text[language]}</Text>
            </View>
          ))}
        </Grid>
      </View>
      <Text variant="caption" style={styles.note}>
        {LAW_NOTE[language]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  panel: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
  },
  step: {
    flexGrow: 1,
    gap: theme.space.s2,
  },
  articles: {
    color: theme.colors.muted,
  },
  title: {
    fontWeight: "700",
    color: theme.colors.ink,
  },
  text: {
    color: theme.colors.body,
  },
  // A footnote is a sentence: Onest at the caption size, at a reading width.
  note: {
    marginTop: theme.space.s4,
    maxWidth: theme.layout.measure,
  },
}));
