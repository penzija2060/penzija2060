import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import Icon from "@/components/ui/Icon";
import SiteLink from "@/components/ui/SiteLink";
import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";
import { useLanguage } from "@/i18n/provider";
import { displayHost } from "@/lib/webAddress";
import { scaleSizes, tracking } from "@/theme/responsive";
import type { Tone } from "@/theme/theme";

import type { RoadmapItem } from "../types";
import { statusLabel } from "../utils/status";
import { statusTone } from "../utils/tone";

const TITLE_SIZE = { xs: 17, md: 17, lg: 17 } as const;

// One numbered milestone: the number in a badge (teal and filled with a check once done, a copper
// ring while it is under way, grey while it waits), what it is, a chip with a word in it for the
// two statuses that say something the lane does not ("done", "in progress": "next" and "later"
// are implied by the lane and the place in it), a bar when it has a target, the date it has held
// its status since, and the source of its numbers when it has one.
export default function Milestone({ item }: { item: RoadmapItem }) {
  const { theme } = useUnistyles();
  const { t } = useTranslation();
  const language = useLanguage();
  const { date } = useFormat();
  const tone = statusTone("milestone", item.status);

  return (
    <View role="listitem" style={styles.row}>
      <View aria-hidden style={styles.badge(tone)}>
        {tone === "good" ? (
          <Icon name="check" color={theme.colors.onPrimary} size={18} strokeWidth={3} />
        ) : (
          <Text style={styles.number(tone)}>{item.order}</Text>
        )}
      </View>
      <View style={styles.body}>
        <View style={styles.heading}>
          <Heading level="h3" style={styles.title}>
            {item.title[language]}
          </Heading>
          {item.status === "done" || item.status === "current" ? (
            <Chip tone={tone} label={statusLabel("milestone", item.status, language)} />
          ) : null}
        </View>
        <Text style={styles.text}>{item.text[language]}</Text>
        {item.target !== undefined && item.progress !== undefined ? (
          <Progress title={item.title[language]} progress={item.progress} target={item.target} />
        ) : null}
        {item.date ? (
          <Text variant="mono" style={styles.date}>
            {t("path.milestoneDate", { date: date(item.date) })}
          </Text>
        ) : null}
        {item.sourceUrl ? (
          <SiteLink url={item.sourceUrl} label={displayHost(item.sourceUrl)} variant="mono" />
        ) : null}
      </View>
    </View>
  );
}

type ProgressProps = { title: string; progress: number; target: number };

// "N of target", from day one: a count that has not started is "0 of 10", never a bare zero. The
// fill is the share reached, at most the whole bar.
function Progress({ title, progress, target }: ProgressProps) {
  const { t } = useTranslation();
  const { number } = useFormat();
  const share = target > 0 ? Math.min(100, Math.max(0, (progress / target) * 100)) : 0;

  return (
    <View style={styles.progress}>
      <View
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={Math.min(progress, target)}
        style={styles.track}
      >
        <View aria-hidden style={[styles.fill, { width: `${share}%` }]} />
      </View>
      <Text variant="small">
        {t("path.progress", { progress: number(progress), target: number(target) })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: { xs: theme.space.s3, md: theme.space.s4 },
    paddingVertical: theme.space.s4,
    borderTopWidth: 1,
    borderTopColor: theme.colors.soft,
  },
  // The sizes of the step badge on the home page's cards.
  badge: (tone: Tone) => ({
    width: { xs: 32, md: 36 },
    height: { xs: 32, md: 36 },
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.pill,
    backgroundColor: tone === "good" ? theme.tones.good.mark : theme.colors.card,
    borderWidth: tone === "good" ? 0 : tone === "mid" ? 3 : 2,
    borderColor: theme.tones[tone].mark,
  }),
  number: (tone: Tone) => ({
    ...theme.typography.caption,
    fontWeight: "800",
    color: tone === "mid" ? theme.tones.mid.ink : theme.colors.muted,
  }),
  body: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    gap: theme.space.s2,
  },
  heading: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    columnGap: theme.space.s3,
    rowGap: theme.space.s2,
  },
  // 17 px at every width, as in the mock, with no tracking (an item title). Unistyles merges
  // breakpoint objects key by key, so every breakpoint the heading sets is set here too.
  title: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: TITLE_SIZE,
    lineHeight: scaleSizes(TITLE_SIZE, 1.25),
    letterSpacing: tracking(TITLE_SIZE, 0),
  },
  // What the milestone is, a sentence to read: body size, not a caption.
  text: {
    maxWidth: theme.layout.measure,
    color: theme.colors.body,
  },
  progress: {
    gap: theme.space.s2,
  },
  // A track of fixed height that the fill sits in, so the bar never changes the row's height.
  track: {
    height: 8,
    maxWidth: 320,
    overflow: "hidden",
    borderRadius: theme.radius.xs,
    backgroundColor: theme.colors.track,
  },
  fill: {
    height: "100%",
    borderRadius: theme.radius.xs,
    backgroundColor: theme.tones.mid.mark,
  },
  date: {
    color: theme.colors.muted,
  },
}));
