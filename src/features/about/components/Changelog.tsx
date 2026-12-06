import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";
import { useLocalize } from "@/i18n/localize";

import { CHANGELOG } from "../data/changelog";
import InfoCard from "./InfoCard";

// Newest first (ISO dates compare as text); entries of one day keep the order they were written
// in (the sort is stable).
const NEWEST_FIRST = [...CHANGELOG].sort((a, b) =>
  a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
);

// "Mistakes and changes": every factual correction, dated, with the day in mono.
export default function Changelog() {
  const { t } = useTranslation();
  const { date } = useFormat();
  const localize = useLocalize();

  return (
    <InfoCard title={t("about.changelogTitle")} anchor="dnevnik">
      <Text variant="caption">{t("about.changelogIntro")}</Text>
      <View role="list">
        {NEWEST_FIRST.map((entry, index) => (
          <View
            key={`${entry.date}-${entry.text.en}`}
            role="listitem"
            style={[styles.entry, index > 0 && styles.divided]}
          >
            <Text variant="mono" style={styles.date}>
              {date(entry.date)}
            </Text>
            <Text style={styles.text}>{localize(entry.text)}</Text>
          </View>
        ))}
      </View>
    </InfoCard>
  );
}

const styles = StyleSheet.create((theme) => ({
  entry: {
    flexDirection: { xs: "column", md: "row" },
    alignItems: "flex-start",
    columnGap: theme.space.s4,
    rowGap: theme.space.s1,
    paddingVertical: theme.space.s3,
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.soft,
  },
  // A fixed column, so the texts line up under each other.
  date: {
    width: { xs: "auto", md: 110 },
    flexShrink: 0,
    color: theme.colors.muted,
  },
  text: {
    flexShrink: 1,
    minWidth: 0,
    color: theme.colors.ink,
  },
}));
