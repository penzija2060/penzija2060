import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Grid from "@/components/layout/Grid";
import Text from "@/components/ui/Text";
import { NBSP, useFormat } from "@/i18n/format";
import { tracking } from "@/theme/responsive";
import type { Tone } from "@/theme/theme";

import type { Tally as TallyCounts } from "../utils/tally";

type Props = {
  counts: TallyCounts;
  // ISO timestamp of the newest letter, or undefined while none has been sent.
  letterSentAt?: string;
};

// Four tiles, one per answer, never merged: for (teal), against (oxblood), partly (copper) and no
// reply (plain ink: silence is neither good nor bad). Every tile is set the same way, so the four
// numbers can be compared at a glance. The letter's date sits under the last tile, because "no
// reply" only means something once a letter has gone out; while none has, the page says so once,
// above the table.
export default function Tally({ counts, letterSentAt }: Props) {
  const { t } = useTranslation();
  const { date } = useFormat();

  return (
    <Grid columns={{ xs: 2, md: 4 }}>
      <Tile value={counts.for} label={t("mps.tally.for")} tone="good" />
      <Tile value={counts.against} label={t("mps.tally.against")} tone="bad" />
      <Tile value={counts.partial} label={t("mps.tally.partial")} tone="mid" />
      <Tile
        value={counts.noReply}
        label={t("mps.tally.noReply")}
        caption={letterSentAt ? t("mps.letterSent", { date: date(letterSentAt) }) : undefined}
      />
    </Grid>
  );
}

type TileProps = { value: number; label: string; tone?: Tone; caption?: string };

// The number and its label are one run of text with a no-break space between them (so a line never
// ends after the number), and the label takes its own line under the number.
function Tile({ value, label, tone, caption }: TileProps) {
  const { number } = useFormat();

  return (
    <View style={styles.tile}>
      <Text style={styles.figure(tone)}>
        {number(value)}
        {NBSP}
        <Text variant="caption" style={styles.label}>
          {label}
        </Text>
      </Text>
      {caption ? <Text variant="small">{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  tile: {
    ...theme.surfaces.card,
    flexGrow: 1,
    padding: theme.layout.pad,
    gap: theme.space.s1,
    borderRadius: theme.radius.md,
  },
  figure: (tone?: Tone) => ({
    ...theme.typography.stat,
    fontWeight: "800",
    letterSpacing: tracking(theme.typography.stat.fontSize, -0.02),
    color: tone ? theme.tones[tone].ink : theme.colors.ink,
  }),
  // Inside the figure's text, so it takes the figure's weight and tracking unless told otherwise.
  label: {
    fontWeight: "400",
    letterSpacing: 0,
    _web: { display: "block" },
  },
}));
