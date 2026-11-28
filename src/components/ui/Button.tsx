import { Pressable, type PressableProps } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import { useHover } from "@/hooks/useHover";
import type { AppTheme } from "@/theme/theme";

import Icon, { type IconName } from "./Icon";
import Text from "./Text";

type Variant = "primary" | "secondary" | "onDark";
type Size = "md" | "sm";

type Props = Omit<PressableProps, "children" | "style"> & {
  label: string;
  icon?: IconName;
  variant?: Variant;
  size?: Size;
};

const palette = (theme: AppTheme, variant: Variant, hovered: boolean) =>
  ({
    primary: {
      background: hovered ? theme.colors.primaryHover : theme.colors.primary,
      border: "transparent",
      label: theme.colors.onPrimary,
    },
    secondary: {
      background: hovered ? theme.colors.soft : theme.colors.card,
      border: theme.colors.line,
      label: theme.colors.ink,
    },
    onDark: {
      background: hovered ? theme.colors.onPrimaryMuted : theme.colors.card,
      border: "transparent",
      label: theme.colors.primary,
    },
  })[variant];

export default function Button({ label, icon, variant = "primary", size = "md", ...props }: Props) {
  const { hovered, hoverProps } = useHover();
  const { theme } = useUnistyles();
  const colors = palette(theme, variant, hovered);

  return (
    <Pressable
      role="button"
      {...hoverProps}
      {...props}
      style={styles.button(variant, hovered, size)}
    >
      <Text style={styles.label(variant, hovered, size)}>{label}</Text>
      {icon && (
        <Icon name={icon} color={colors.label} size={size === "sm" ? 16 : 18} strokeWidth={2.2} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  button: (variant: Variant, hovered: boolean, size: Size) => ({
    minHeight: size === "sm" ? 40 : 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
    gap: theme.space.s2,
    paddingHorizontal: size === "sm" ? theme.space.s4 : 22,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: palette(theme, variant, hovered).border,
    backgroundColor: palette(theme, variant, hovered).background,
    _web: {
      cursor: "pointer",
      transitionProperty: "background-color",
      transitionDuration: "150ms",
    },
  }),
  label: (variant: Variant, hovered: boolean, size: Size) => ({
    color: palette(theme, variant, hovered).label,
    fontWeight: "700",
    fontSize: size === "sm" ? 14 : 15,
    lineHeight: 20,
  }),
}));
