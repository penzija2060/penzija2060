import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Grid from "@/components/layout/Grid";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";

import type { Lane, RoadmapItem } from "../types";
import Milestone from "./Milestone";

// The milestones in two lanes, "now" and "later", side by side from `md` and stacked below. Copper
// on top for "now", teal for "later", as on the demand cards.
export default function Lanes({ milestones }: { milestones: RoadmapItem[] }) {
  const { t } = useTranslation();

  return (
    <Grid columns={{ xs: 1, md: 2 }}>
      <LaneCard
        lane="now"
        title={t("path.nowTitle")}
        subtitle={t("path.nowSubtitle")}
        items={milestones.filter((item) => item.lane === "now")}
      />
      <LaneCard
        lane="later"
        title={t("path.laterTitle")}
        subtitle={t("path.laterSubtitle")}
        items={milestones.filter((item) => item.lane === "later")}
      />
    </Grid>
  );
}

type CardProps = { lane: Lane; title: string; subtitle: string; items: RoadmapItem[] };

function LaneCard({ lane, title, subtitle, items }: CardProps) {
  return (
    <View style={styles.card(lane)}>
      <View style={styles.head}>
        {/* A lane's name is a section heading (h2 for the outline) at the demand cards' title size. */}
        <Heading level="h3" aria-level={2}>
          {title}
        </Heading>
        <Text variant="caption">{subtitle}</Text>
      </View>
      <View role="list">
        {items.map((item) => (
          <Milestone key={item.key} item={item} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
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
}));
