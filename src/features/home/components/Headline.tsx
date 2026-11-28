import { useTranslation } from "react-i18next";
import { Text as NativeText, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import BrandNumber from "@/components/ui/BrandNumber";
import Text from "@/components/ui/Text";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { DRAW_ANIMATION } from "@/theme/keyframes";
import { scaleSizes, tracking } from "@/theme/responsive";
import { lightTheme } from "@/theme/theme";

// The sizes of the big "2060." (the BrandNumber takes them whole) and, beside it, the prefix at
// 0.55 of them, as in the mock.
const YEAR_SIZE = lightTheme.typography.heroDisplay.fontSize;

// The page's h1, in two voices: the sentence, with the highlighter drawing itself under the phrase
// that names the moment, and the big "Не во 2060." under it. One heading, so it reads as one
// thought. The phrase is found inside the sentence by its text, so each language keeps its own.
export default function Headline() {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const sentence = t("home.headlineSentence");
  const mark = t("home.headlineMark");
  const prefix = t("home.headlineDisplayPrefix");
  const display = t("home.headlineDisplay");
  const markAt = sentence.indexOf(mark);
  // "Не во 2060." minus its prefix: the number the display line is about.
  const year = display.startsWith(prefix) ? display.slice(prefix.length).trim() : display;

  return (
    <View role="heading" aria-level={1} style={styles.headline}>
      <Text style={styles.sentence}>
        {markAt < 0 ? sentence : sentence.slice(0, markAt)}
        {markAt < 0 ? null : (
          <NativeText style={[styles.mark, !reducedMotion && styles.draw]}>{mark}</NativeText>
        )}
        {markAt < 0 ? null : sentence.slice(markAt + mark.length)}
      </Text>
      <Text style={styles.display}>
        <NativeText style={styles.prefix}>{`${prefix} `}</NativeText>
        <BrandNumber size={YEAR_SIZE} leading={0.95} spacing={-0.04}>
          {year}
        </BrandNumber>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  headline: {
    gap: 10,
  },
  sentence: {
    ...theme.typography.heroSentence,
    fontWeight: "800",
    letterSpacing: tracking(theme.typography.heroSentence.fontSize, -0.025),
    color: theme.colors.ink,
  },
  // A bare Text, so it takes the sentence's font. The highlight is a gradient under the lower
  // 42% of the line; it rests at full width and the animation (in the base CSS, since `_web`
  // cannot carry keyframes) draws it from nothing, so reduced motion shows it finished.
  mark: {
    paddingHorizontal: theme.space.s1,
    _web: {
      backgroundImage: `linear-gradient(transparent 58%, ${theme.colors.highlight} 58%)`,
      backgroundRepeat: "no-repeat",
      backgroundSize: "100% 100%",
    },
  },
  draw: {
    _web: {
      animationName: DRAW_ANIMATION,
      animationDuration: "700ms",
      animationDelay: "500ms",
      animationFillMode: "both",
      animationTimingFunction: "ease-out",
    },
  },
  // The line itself is set in the number's font and size, so its strut is the number's and the line
  // is as tall as the number says (the smaller prefix sits inside it).
  display: {
    fontFamily: theme.fonts.display,
    fontWeight: "900",
    fontSize: theme.typography.heroDisplay.fontSize,
    lineHeight: scaleSizes(theme.typography.heroDisplay.fontSize, 0.95),
  },
  // The prefix sits a little above the number's baseline, as in the mock.
  prefix: {
    fontFamily: theme.fonts.body,
    fontWeight: "800",
    fontSize: scaleSizes(theme.typography.heroDisplay.fontSize, 0.55),
    lineHeight: scaleSizes(theme.typography.heroDisplay.fontSize, 0.55),
    letterSpacing: tracking(scaleSizes(theme.typography.heroDisplay.fontSize, 0.55), -0.02),
    color: theme.colors.ink,
    _web: { verticalAlign: "0.18em" },
  },
}));
