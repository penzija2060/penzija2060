import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useFormat } from "@/i18n/format";

const NBSP = " ";
// The shorter bar never shrinks below this, so a small pension is still a visible bar.
const MIN_SHARE = 4;

type Props = {
  today: number;
  blueprint: number;
};

// Two monthly pensions as labelled bars: today's rules (grey) and Пензија 2060 (teal). The
// blueprint bar is the full width, today's is its share of it.
export default function ResultBars({ today, blueprint }: Props) {
  const { t } = useTranslation();
  const hasPension = blueprint > 0;
  const todayShare = hasPension ? Math.min(100, Math.max(MIN_SHARE, (100 * today) / blueprint)) : 0;

  return (
    <View style={styles.bars}>
      <Text style={styles.title}>{t("calculator.resultTitle")}</Text>
      <Bar label={t("calculator.todayLabel")} value={today} share={todayShare} tone="today" />
      <Bar
        label={t("calculator.blueprintLabel")}
        value={blueprint}
        share={hasPension ? 100 : 0}
        tone="blueprint"
      />
    </View>
  );
}

function Bar({
  label,
  value,
  share,
  tone,
}: {
  label: string;
  value: number;
  share: number;
  tone: "today" | "blueprint";
}) {
  const { t } = useTranslation();
  const { number } = useFormat();
  const reducedMotion = useReducedMotion();

  return (
    <View style={styles.bar}>
      <View style={styles.caption}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.figure}>
          {number(value)}
          <Text style={styles.unit}>
            {NBSP}
            {t("calculator.salaryUnit")}
          </Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill(tone, !reducedMotion), { width: `${share}%` }]} aria-hidden />
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  bars: {
    gap: theme.space.s4,
  },
  title: {
    ...theme.typography.caption,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  bar: {
    gap: theme.space.s2,
  },
  caption: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "baseline",
    columnGap: theme.space.s3,
  },
  label: {
    color: theme.colors.body,
  },
  // Onest 800 at the stat size; the figure never breaks across lines.
  figure: {
    ...theme.typography.stat,
    fontFamily: theme.fonts.body,
    fontWeight: "800",
    color: theme.colors.ink,
    _web: { letterSpacing: "-0.02em", whiteSpace: "nowrap" },
  },
  unit: {
    ...theme.typography.body,
    fontWeight: "600",
    color: theme.colors.muted,
  },
  track: {
    height: 28,
    overflow: "hidden",
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.track,
  },
  fill: (tone: "today" | "blueprint", animate: boolean) => ({
    height: "100%",
    borderRadius: theme.radius.sm,
    backgroundColor: tone === "today" ? theme.colors.faint : theme.tones.good.mark,
    _web: animate ? { transitionProperty: "width", transitionDuration: "350ms" } : {},
  }),
}));
