import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

type Props = {
  // Alphabetical, once each (`parties`).
  parties: string[];
  // The party the page is filtered to, or null for all.
  current: string | null;
};

// "Сите групи", then each party in alphabetical order: every chip is a plain link to
// `?partija=<party>` (the first to the bare path), so the filter works before the script has loaded
// and a filtered page can be shared. Neutral grey for all of them, the selected one in slate: a
// party never has a colour of its own and is never ranked.
export default function PartyFilter({ parties, current }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const items = [
    { key: "all", label: t("mps.allParties"), path: "/pratenici", selected: current === null },
    ...parties.map((party) => ({
      key: party,
      label: party,
      path: `/pratenici?partija=${encodeURIComponent(party)}`,
      selected: current === party,
    })),
  ];

  return (
    <View role="navigation" aria-label={t("mps.filterLabel")} style={styles.row}>
      {items.map(({ key, label, path, selected }) => (
        <Link key={key} href={localizedHref(path, language) as Href} push asChild>
          <Pressable role="link" aria-current={selected ? "true" : undefined} style={styles.link}>
            <View style={styles.chip(selected)}>
              <Text style={styles.label(selected)}>{label}</Text>
            </View>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: theme.space.s2,
  },
  // The link is the 44 px target; the chip inside it is the 26 px pill.
  link: {
    minHeight: 44,
    justifyContent: "center",
    _web: { cursor: "pointer" },
  },
  chip: (selected: boolean) => ({
    minHeight: 26,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: theme.radius.pill,
    backgroundColor: selected ? theme.colors.primary : theme.tones.neutral.surface,
  }),
  label: (selected: boolean) => ({
    ...theme.typography.small,
    fontWeight: "700",
    color: selected ? theme.colors.onPrimary : theme.tones.neutral.ink,
  }),
}));
