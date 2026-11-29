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
  // What the server's HTML showed (a shared link's numbers, or the defaults): the figures keep the
  // room these took, whatever the visitor's own numbers turn out to be.
  served: { today: number; blueprint: number };
  // The figures are hidden for now, keeping their room (see `useConcealed`).
  concealed?: boolean;
  // The visitor has changed a number themselves: figures flow as text again (a longer one wraps the
  // caption row instead of running past the card). Their own input is not a layout shift; the slot
  // is only for the swap of stored numbers for the server's, which nobody asked for.
  flowing?: boolean;
};

// Two monthly pensions as labelled bars: today's rules (grey) and Пензија 2060 (teal). The
// blueprint bar is the full width, today's is its share of it.
export default function ResultBars({
  today,
  blueprint,
  served,
  concealed = false,
  flowing = false,
}: Props) {
  const { t } = useTranslation();
  const hasPension = blueprint > 0;
  const todayShare = hasPension ? Math.min(100, Math.max(MIN_SHARE, (100 * today) / blueprint)) : 0;

  return (
    <View style={styles.bars}>
      <Text style={styles.title}>{t("calculator.resultTitle")}</Text>
      <Bar
        label={t("calculator.todayLabel")}
        value={today}
        served={served.today}
        concealed={concealed}
        flowing={flowing}
        share={todayShare}
        tone="today"
      />
      <Bar
        label={t("calculator.blueprintLabel")}
        value={blueprint}
        served={served.blueprint}
        concealed={concealed}
        flowing={flowing}
        share={hasPension ? 100 : 0}
        tone="blueprint"
      />
    </View>
  );
}

// The figure: the number at the stat size and its unit.
function Figure({ value }: { value: number }) {
  const { t } = useTranslation();
  const { number } = useFormat();

  return (
    <Text style={styles.figure}>
      {number(value)}
      <Text style={styles.unit}>
        {NBSP}
        {t("calculator.salaryUnit")}
      </Text>
    </Text>
  );
}

function Bar({
  label,
  value,
  served,
  share,
  tone,
  concealed,
  flowing,
}: {
  label: string;
  value: number;
  served: number;
  concealed: boolean;
  flowing: boolean;
  share: number;
  tone: "today" | "blueprint";
}) {
  const reducedMotion = useReducedMotion();

  return (
    <View style={styles.bar}>
      <View style={styles.caption}>
        <Text style={styles.label}>{label}</Text>
        {flowing ? (
          <Figure value={value} />
        ) : (
          // The slot is as wide as the figure the server rendered (a hidden copy of it); the figure
          // on show starts at the slot's start edge, so a longer or shorter number moves nothing
          // else on the row, not even the figure's own start.
          <View style={styles.slot}>
            <View aria-hidden style={styles.reserved}>
              <Figure value={served} />
            </View>
            <View style={styles.shown(concealed)}>
              <Figure value={value} />
            </View>
          </View>
        )}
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
  // The figure's slot: the reserved copy gives it its size, the shown one is laid over it.
  slot: {
    position: "relative",
  },
  reserved: {
    _web: { visibility: "hidden" },
  },
  shown: (concealed: boolean) => ({
    position: "absolute",
    top: 0,
    left: 0,
    _web: concealed ? { visibility: "hidden" } : {},
  }),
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
