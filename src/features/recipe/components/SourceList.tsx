import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { sourceById } from "@/features/sources/data/sources";
import { useFormat } from "@/i18n/format";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

// The sources behind a block, once: each by its full title (a page has the room; the cards use the
// short form), linking to its entry on the sources page, with the date it was checked. One date
// when the sources share it, each one's own when they differ. A title is a sentence, so it is set
// in Onest at the caption size like every other link; mono is for the date only.
export default function SourceList({ ids }: { ids: string[] }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { date } = useFormat();
  const sources = [...new Set(ids)]
    .map((id) => sourceById(id))
    .filter((source) => source !== undefined);
  if (sources.length === 0) return null;

  const dates = new Set(sources.map((source) => source.checkedOn));
  const shared = dates.size === 1 ? [...dates][0] : null;

  return (
    <View style={styles.list}>
      <Text variant="small">{t("common.sources")}</Text>
      {sources.map((source) => (
        <View key={source.id} style={styles.row}>
          <Link href={localizedHref(`/izvori#${source.id}`, language) as Href}>
            <Text variant="caption" style={styles.link}>
              {source.title[language]}
            </Text>
          </Link>
          {shared === null ? (
            <Text variant="mono" style={styles.date}>
              {t("common.checkedOn", { date: date(source.checkedOn) })}
            </Text>
          ) : null}
        </View>
      ))}
      {shared === null ? null : (
        <Text variant="mono" style={styles.date}>
          {t("common.checkedOn", { date: date(shared) })}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  list: {
    gap: theme.space.s2,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: theme.space.s3,
    rowGap: theme.space.s1,
  },
  link: {
    flexShrink: 1,
    color: theme.colors.primary,
    _web: { textDecorationLine: "underline", cursor: "pointer" },
  },
  date: {
    color: theme.colors.muted,
  },
}));
