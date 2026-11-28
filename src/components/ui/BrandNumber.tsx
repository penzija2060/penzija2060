import { Text as NativeText, type TextProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { scaleSizes, tracking } from "@/theme/responsive";
import type { Responsive } from "@/theme/theme";

type Color = "teal" | "ink" | "oxblood" | "ghost";

type Props = Omit<TextProps, "children"> & {
  children: string | number;
  // One size, or one per breakpoint (the hero's "2060." and the ghost year shrink on phones).
  size: number | Responsive;
  color?: Color;
  // Line height as a multiple of the size.
  leading?: number;
  // Letter-spacing in em.
  spacing?: number;
};

// The brand number: "2060" in the wordmark, "Не во 2060.", the ghost year, the supporter number
// and the 9/10 score. The only place Unbounded 900 is used.
export default function BrandNumber({
  children,
  size,
  color = "teal",
  leading = 1,
  spacing = -0.02,
  style,
  ...props
}: Props) {
  const sizes: Responsive = typeof size === "number" ? { xs: size } : size;

  return (
    <NativeText {...props} style={[styles.number(sizes, color, leading, spacing), style]}>
      {children}
    </NativeText>
  );
}

const styles = StyleSheet.create((theme) => ({
  number: (sizes: Responsive, color: Color, leading: number, spacing: number) => ({
    fontFamily: theme.fonts.display,
    fontWeight: "900",
    fontSize: sizes,
    lineHeight: scaleSizes(sizes, leading),
    letterSpacing: tracking(sizes, spacing),
    color: {
      teal: theme.tones.good.ink,
      ink: theme.colors.ink,
      oxblood: theme.tones.bad.mark,
      ghost: theme.colors.ghost,
    }[color],
  }),
}));
