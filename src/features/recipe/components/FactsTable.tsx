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
            <Text>
              <Text style={styles.label}>{fact.label[language]}</Text>
              <Text style={styles.label}>: </Text>
              <Text variant="strong">{fact.value[language]}</Text>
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
  // One line of "Label: value" that wraps, so the row stays together wherever the text is read.
  row: {
    paddingVertical: theme.space.s3,
    borderTopWidth: 1,
    borderTopColor: theme.colors.soft,
  },
  label: {
    color: theme.colors.body,
  },
}));
