import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { statusTone } from "@/features/roadmap/utils/tone";
import { useLanguage } from "@/i18n/provider";

import type { Step } from "../data/types";
import SourceList from "./SourceList";

// "Наместо тоа": the rule, the two countries that run it, where the government's drafts stand
// against it (a chip with a word in it: oxblood none, copper in draft or partly, teal here), and
// the sources. On the teal surface, because this is the blueprint. A country gets a neutral colour
// square, never a flag.
export default function InsteadBox({ step }: { step: Step }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { rule, countries, draftStatus, draftNote, sourceIds } = step.instead;

  return (
    <View style={styles.box}>
      <Heading level="h3" style={styles.title}>
        {t("recipe.insteadTitle")}
      </Heading>
      <Text style={styles.text}>{rule[language]}</Text>
      <View role="list" style={styles.countries}>
        {countries.map((country) => (
          <View role="listitem" key={country.name.en} style={styles.country}>
            <View aria-hidden style={styles.swatch} />
            <Text style={styles.countryText}>
              <Text variant="strong">{country.name[language]}</Text>
              {`: ${country.what[language]}`}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.draft}>
        <Text variant="caption" style={styles.draftLabel}>
          {t("recipe.draftLabel")}
        </Text>
        <Chip
          tone={statusTone("demand", draftStatus)}
          label={t(`recipe.draftStatus.${draftStatus}`)}
        />
        <Text style={styles.text}>{draftNote[language]}</Text>
      </View>
      <SourceList ids={sourceIds} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  box: {
    padding: theme.layout.panelPad,
    gap: theme.space.s4,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.tones.good.surface,
  },
  title: {
    color: theme.tones.good.ink,
  },
  text: {
    color: theme.colors.ink,
  },
  countries: {
    gap: theme.space.s3,
  },
  country: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.space.s3,
  },
  // Where a flag would be: the same size, no flag.
  swatch: {
    width: 36,
    height: 24,
    marginTop: 2,
    borderRadius: theme.radius.xs,
    backgroundColor: theme.tones.neutral.mark,
  },
  countryText: {
    flexShrink: 1,
    minWidth: 0,
    color: theme.colors.ink,
  },
  draft: {
    gap: theme.space.s2,
  },
  draftLabel: {
    color: theme.tones.good.ink,
  },
}));
