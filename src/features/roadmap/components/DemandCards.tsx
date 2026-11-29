import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Grid from "@/components/layout/Grid";
import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";

import type { Lane, RoadmapItem } from "../types";
import { statusLabel } from "../utils/status";
import { statusTone } from "../utils/tone";

type Props = { demands: RoadmapItem[] };

// "Сега" and "Потоа": the demands in two cards, each row with its status as a chip with a word in
// it (oxblood: none, copper: in draft or partly, teal: here, neutral: a proposal). The home page
// and /patot both show them, with a heading of their own above.
export default function DemandCards({ demands }: Props) {
  const { t } = useTranslation();

  return (
    <Grid columns={{ xs: 1, md: 2 }}>
      <DemandCard
        lane="now"
        title={t("home.nowTitle")}
        subtitle={t("home.nowSubtitle")}
        items={demands.filter((item) => item.lane === "now")}
      />
      <DemandCard
        lane="later"
        title={t("home.laterTitle")}
        subtitle={t("home.laterSubtitle")}
        items={demands.filter((item) => item.lane === "later")}
      />
    </Grid>
  );
}

type CardProps = { lane: Lane; title: string; subtitle: string; items: RoadmapItem[] };

function DemandCard({ lane, title, subtitle, items }: CardProps) {
  const language = useLanguage();

  return (
    <View style={styles.card(lane)}>
      <View style={styles.head}>
        <Heading level="h3">{title}</Heading>
        <Text variant="caption">{subtitle}</Text>
      </View>
      <View role="list" style={styles.list}>
        {items.map((item) => (
          <View role="listitem" key={item.key} style={styles.row}>
            <Text style={styles.title}>{item.title[language]}</Text>
            <Chip
              tone={statusTone("demand", item.status)}
              label={statusLabel("demand", item.status, language)}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Copper on top for "now", teal for "later" (the blueprint).
  card: (lane: Lane) => ({
    ...theme.surfaces.card,
    flexGrow: 1,
    padding: theme.layout.panelPad,
    gap: theme.space.s4,
    borderTopWidth: 6,
    borderTopColor: lane === "now" ? theme.tones.mid.mark : theme.tones.good.mark,
  }),
  head: {
    gap: theme.space.s1,
  },
  list: {
    gap: theme.space.s3,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.space.s3,
  },
  title: {
    flexShrink: 1,
    minWidth: 0,
    color: theme.colors.body,
  },
}));
