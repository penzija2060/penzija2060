import { Text as NativeText, type TextProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

type Color = "teal" | "ink" | "oxblood" | "ghost";

type Props = Omit<TextProps, "children"> & {
  children: string | number;
  size: number;
  color?: Color;
};

// The brand number: "2060" in the wordmark, "Не во 2060.", the ghost year, the supporter number
// and the 9/10 score. The only place Unbounded 900 is used.
export default function BrandNumber({ children, size, color = "teal", style, ...props }: Props) {
  return (
    <NativeText {...props} style={[styles.number(size, color), style]}>
      {children}
    </NativeText>
  );
}

const styles = StyleSheet.create((theme) => ({
  number: (size: number, color: Color) => ({
    fontFamily: theme.fonts.display,
    fontWeight: "900",
    fontSize: size,
    lineHeight: size,
    letterSpacing: -0.02 * size,
    color: {
      teal: theme.tones.good.ink,
      ink: theme.colors.ink,
      oxblood: theme.tones.bad.mark,
      ghost: theme.colors.ghost,
    }[color],
  }),
}));
