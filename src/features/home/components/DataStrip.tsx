import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { NBSP, useFormat } from "@/i18n/format";
import { useLanguage } from "@/i18n/provider";

import { ORGANISATION_SLOTS } from "../data/home";
import type { HomeCounts } from "../types";
import { splitCount, supporterLabel } from "../utils/counts";
import { dataDates } from "../utils/dataDates";

type Stat = { strong: string; text: string };

type Props = { counts: HomeCounts; isSample: boolean };

// The line under the hero: where the numbers come from and when they were last checked, as one
// sentence ("Податоци: МАПАС, ПИОМ и ДЗР, проверени 27.11.2026."; a date after each agency when
// they differ), then the three public counts. A count that has not started is framed as what is
// open ("10 места", "0 од 120"), never a bare zero.
export default function DataStrip({ counts, isSample }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { date } = useFormat();

  const dates = dataDates(language);
  const checked = new Set(dates.map(({ checkedOn }) => checkedOn));
  const shared = checked.size === 1 ? [...checked][0] : undefined;
  const names = dates.map(({ name, checkedOn }) =>
    shared ? name : `${name} (${date(checkedOn)})`,
  );
  const sources =
    names.length > 1
      ? `${names.slice(0, -1).join(", ")} ${t("common.and")} ${names.at(-1)}`
      : (names[0] ?? "");
  const supporters = supporterLabel(counts.supporters, language);
  const organisations =
    counts.organisations >= 1
      ? splitCount(t("home.organisations", { count: counts.organisations }))
      : {
          figure: t("home.organisationsSlots", { count: ORGANISATION_SLOTS }),
          rest: t("home.organisationsSlotsFor"),
        };
  const stats: Stat[] = [
    { strong: supporters.value, text: supporters.label },
    { strong: organisations.figure, text: organisations.rest },
    {
      strong: t("home.mpsValue", { count: counts.mpsFor }),
      text: t("home.mpsLabel"),
    },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.strip}>
        <View style={styles.item}>
          <View aria-hidden style={styles.dot} />
          <Text variant="caption">
            {shared
              ? t("home.dataChecked", { sources, date: date(shared) })
              : t("home.dataSources", { sources })}
          </Text>
        </View>
        {stats.map(({ strong, text }) => (
          <Text key={strong} variant="caption">
            <Text variant="caption" style={styles.strong}>
              {strong}
            </Text>
            {`${NBSP}${text}`}
          </Text>
        ))}
      </View>
      {isSample ? <Text variant="small">{t("home.sampleData")}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // The gap above is the hero's to the strip: 48 on desktop and tablet, 32 on phones.
  wrap: {
    marginTop: { xs: theme.space.s6, md: theme.space.s7 },
    gap: theme.space.s2,
  },
  strip: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: theme.space.s5,
    rowGap: theme.space.s2,
    paddingVertical: theme.space.s4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.line,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.s2,
    flexShrink: 1,
  },
  // Teal: the sources are the ground the numbers stand on, and a fresh date is a good sign.
  dot: {
    width: 8,
    height: 8,
    borderRadius: theme.radius.xs,
    backgroundColor: theme.tones.good.mark,
  },
  strong: {
    color: theme.colors.ink,
    fontWeight: "700",
  },
}));
