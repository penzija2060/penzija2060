import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { useHover } from "@/hooks/useHover";
import type { Step } from "@/features/recipe/data/types";
import { sourceById } from "@/features/sources/data/sources";
import { shortCitation } from "@/features/sources/utils/citation";
import { useFormat } from "@/i18n/format";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";
import { scaleSizes, tracking } from "@/theme/responsive";

const TITLE_SIZE = { xs: 20, md: 20, lg: 20 } as const;

// One of the ten steps: its number, what it is, whether Macedonia has taken it, the one line that
// shows it and where that line comes from. The whole card leads to the step's page. Taken steps are
// oxblood; step 10, which has not been taken, is teal and its badge dashed: not taken is the good
// outcome (the one documented exception to "oxblood = taken").
export default function StepCard({ step }: { step: Step }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { hovered, hoverProps } = useHover();
  const { date } = useFormat();
  // The card has room for a citation, not a title: one sentence naming each source by its short
  // form, with the day they were checked (once when they share it, after each when they differ).
  const sources = step.summarySourceIds
    .map((id) => sourceById(id))
    .filter((source) => source !== undefined);
  const dates = new Set(sources.map((source) => source.checkedOn));
  const line =
    sources.length === 0
      ? null
      : dates.size === 1
        ? t("recipe.sourcesLine", {
            sources: sources.map((source) => shortCitation(source, language)).join("; "),
            date: date(sources[0]?.checkedOn ?? ""),
          })
        : t("recipe.sourcesLineDated", {
            sources: sources
              .map((source) => `${shortCitation(source, language)} (${date(source.checkedOn)})`)
              .join("; "),
          });

  return (
    <Link href={localizedHref(`/recept/${step.n}`, language) as Href} asChild>
      <Pressable role="link" {...hoverProps} style={styles.card(hovered)}>
        <View aria-hidden style={styles.badge(step.done)}>
          <Text style={styles.number(step.done)}>{step.n}</Text>
        </View>
        <View style={styles.body}>
          <Heading level="h3" style={styles.title}>
            {step.title[language]}
          </Heading>
          <Chip
            tone={step.done ? "bad" : "good"}
            label={step.done ? t("home.stepDone") : t("home.stepNotYet")}
          />
          <Text style={styles.summary}>{step.summary[language]}</Text>
          {line ? <Text variant="caption">{line}</Text> : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: (hovered: boolean) => ({
    ...theme.surfaces.card,
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: { xs: theme.space.s3, md: theme.space.s4 },
    padding: theme.layout.pad,
    borderColor: hovered ? theme.colors.faint : theme.colors.line,
    _web: { cursor: "pointer", transitionProperty: "border-color", transitionDuration: "150ms" },
  }),
  badge: (done: boolean) => ({
    width: { xs: 32, md: 36 },
    height: { xs: 32, md: 36 },
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.pill,
    backgroundColor: done ? theme.tones.bad.mark : theme.colors.card,
    borderWidth: done ? 0 : 2,
    borderStyle: "dashed",
    borderColor: theme.tones.good.mark,
  }),
  number: (done: boolean) => ({
    ...theme.typography.caption,
    fontWeight: "800",
    color: done ? theme.colors.onPrimary : theme.tones.good.ink,
  }),
  body: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    gap: theme.space.s2,
  },
  // 20 px at every width, as in the mock (the h3 token grows to 24 on desktop, too big for a card),
  // with no tracking: an item title, not a display line. Unistyles merges breakpoint objects key
  // by key, so every breakpoint the heading sets (xs and lg for its size, line height and
  // letter-spacing) is set here too.
  title: {
    fontSize: TITLE_SIZE,
    lineHeight: scaleSizes(TITLE_SIZE, 1.25),
    letterSpacing: tracking(TITLE_SIZE, 0),
  },
  summary: {
    color: theme.colors.body,
  },
}));
