import type { TextProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { tracking } from "@/theme/responsive";

import Text from "./Text";

type Level = "display" | "h1" | "h2" | "h3";

const ARIA_LEVEL: Record<Level, number> = { display: 1, h1: 1, h2: 2, h3: 3 };

// Letter-spacing in em (spec section 6: -0.02 to -0.025 at display sizes), so it follows the
// responsive size. Below 24 px tight tracking pushes the verticals of Cyrillic letters together, so
// h3 is tracked lightly and set at 700, not 800: 800 is drawn for display sizes, and at 20 px the
// counters of в, з, я and ф fill in.
const TRACKING: Record<Level, number> = { display: -0.025, h1: -0.025, h2: -0.015, h3: -0.01 };
const WEIGHT: Record<Level, "700" | "800"> = { display: "800", h1: "800", h2: "800", h3: "700" };

export default function Heading({ level, style, ...props }: TextProps & { level: Level }) {
  return (
    <Text
      role="heading"
      aria-level={ARIA_LEVEL[level]}
      {...props}
      style={[styles.heading(level), style]}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  heading: (level: Level) => ({
    ...theme.typography[level],
    fontWeight: WEIGHT[level],
    letterSpacing: tracking(theme.typography[level].fontSize, TRACKING[level]),
    color: theme.colors.ink,
  }),
}));
