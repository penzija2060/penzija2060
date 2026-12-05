import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";

import type { Step } from "../data/types";
import SourceList from "./SourceList";

// "Македонија денес": whether the step was taken (and since when), the rows of the table, and
// under them, once, every source behind a row.
export default function FactsTable({ step }: { step: Step }) {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <View style={styles.card}>
      <View style={styles.status}>
        <Chip
          tone={step.done ? "bad" : "good"}
          label={step.done ? t("recipe.done") : t("recipe.notYet")}
        />
        {step.since ? (
          <Text variant="caption">{t("recipe.since", { year: step.since })}</Text>
        ) : null}
      </View>
      <Heading level="h3" aria-level={2}>
        {t("recipe.factsTitle")}
      </Heading>
      <View role="list">
        {step.facts.map((fact) => (
          <View role="listitem" key={fact.label.en} style={styles.row}>
            <Text style={styles.label}>{fact.label[language]}</Text>
            <Text variant="strong" style={styles.value}>
              {fact.value[language]}
            </Text>
          </View>
        ))}
      </View>
      <SourceList ids={step.facts.flatMap((fact) => fact.sourceIds)} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s5,
  },
  status: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.space.s3,
  },
  // A label and its value side by side from `md` (the value, which is the longer text, takes three
  // fifths), one over the other on a phone.
  row: {
    flexDirection: { xs: "column", md: "row" },
    gap: { xs: theme.space.s1, md: theme.space.s4 },
    paddingVertical: theme.space.s3,
    borderTopWidth: 1,
    borderTopColor: theme.colors.soft,
  },
  label: {
    flexGrow: { xs: 1, md: 2 },
    flexShrink: 1,
    flexBasis: { xs: "auto", md: 0 },
    minWidth: 0,
    color: theme.colors.body,
  },
  value: {
    flexGrow: { xs: 1, md: 3 },
    flexShrink: 1,
    flexBasis: { xs: "auto", md: 0 },
    minWidth: 0,
  },
}));
