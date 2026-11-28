import { Text as NativeText, type TextProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

type Props = TextProps & {
  variant?: "body" | "strong" | "label" | "caption" | "small" | "mono";
};

export default function Text({ variant = "body", style, ...props }: Props) {
  // With Unistyles' Metro integration the styles with the variant applied are the return value.
  const variantStyles = styles.useVariants({ variant });

  return <NativeText {...props} style={[variantStyles.text, style]} />;
}

const styles = StyleSheet.create((theme) => ({
  text: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.body,
    ...theme.typography.body,
    variants: {
      variant: {
        body: {},
        strong: { fontWeight: "700" },
        label: { ...theme.typography.caption, fontWeight: "600" },
        caption: { ...theme.typography.caption, color: theme.colors.muted },
        small: { ...theme.typography.small, color: theme.colors.muted },
        // Mono figures at the small size, on the caption's line so they align with text cells.
        mono: {
          fontFamily: theme.fonts.mono,
          fontSize: theme.typography.small.fontSize,
          lineHeight: theme.typography.caption.lineHeight,
        },
      },
    },
  },
}));
