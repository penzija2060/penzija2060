import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";

import type { ReviewCounts } from "../types";

// The numbers a reviewer wants at the top of the page. The supporter counts are the pledges by
// status (only the confirmed ones are public); the rest are the public ones the home page shows.
export default function Counts({ counts }: { counts: ReviewCounts }) {
  const { t } = useTranslation();
  const { number } = useFormat();

  const tiles = [
    { key: "confirmed", label: t("review.counts.confirmed"), value: number(counts.confirmed) },
    { key: "pending", label: t("review.counts.pending"), value: number(counts.pending) },
    { key: "deleted", label: t("review.counts.deleted"), value: number(counts.deleted) },
    {
      key: "organisations",
      label: t("review.counts.organisations"),
      value: number(counts.organisations),
    },
    { key: "experts", label: t("review.counts.experts"), value: number(counts.experts) },
    {
      key: "mpsFor",
      label: t("review.counts.mpsFor"),
      // At most 120: nothing to group.
      value: t("common.ofTotal", { count: counts.mpsFor, total: counts.mpsTotal }),
    },
  ];

  return (
    <View style={styles.section}>
      <Heading level="h2">{t("review.counts.title")}</Heading>
      <View style={styles.tiles}>
        {tiles.map((tile) => (
          <View key={tile.key} style={styles.tile}>
            <Text style={styles.value}>{tile.value}</Text>
            <Text variant="caption">{tile.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: {
    gap: theme.space.s4,
  },
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.space.s3,
  },
  tile: {
    ...theme.surfaces.card,
    flexGrow: 1,
    // Two to a row on a phone, four on a desktop: "0 од 120" must fit on one line.
    flexBasis: { xs: 150, md: 200, lg: 270 },
    padding: theme.layout.pad,
    gap: theme.space.s1,
  },
  value: {
    ...theme.typography.stat,
    fontWeight: "800",
  },
}));
