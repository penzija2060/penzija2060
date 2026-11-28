import type { TextProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { tracking } from "@/theme/responsive";

import Text from "./Text";

type Level = "display" | "h1" | "h2" | "h3";

const ARIA_LEVEL: Record<Level, number> = { display: 1, h1: 1, h2: 2, h3: 3 };

// Letter-spacing in em (spec section 6: -0.02 to -0.025), so it follows the responsive size.
const TRACKING: Record<Level, number> = { display: -0.025, h1: -0.025, h2: -0.02, h3: -0.02 };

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
    fontWeight: "800",
    letterSpacing: tracking(theme.typography[level].fontSize, TRACKING[level]),
    color: theme.colors.ink,
  }),
}));
