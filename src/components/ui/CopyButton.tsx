import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import Icon from "./Icon";
import Text from "./Text";

const CONFIRM_MS = 2_000;

// Copies `value`. The label is "Копирај" / "Copy" (or the `label` given, "Копирај линк") and reads
// "Копирано" / "Copied" for two seconds after a copy; the button's accessible name is its visible
// text.
// `size="md"` is the 40 px secondary button of the step pages; the default stays the small one.
export default function CopyButton({
  value,
  label,
  size = "sm",
}: {
  value: string;
  label?: string;
  size?: "sm" | "md";
}) {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Pressable
      role="button"
      onPress={() => void Clipboard.setStringAsync(value).then(() => setCopied(true))}
      style={styles.button(size)}
    >
      <Icon
        name={copied ? "check" : "copy"}
        color={size === "md" ? theme.colors.ink : theme.colors.primary}
        size={size === "md" ? 16 : 14}
        strokeWidth={2.2}
      />
      <Text style={styles.label(size)}>
        {copied ? t("common.copied") : (label ?? t("common.copy"))}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  button: (size: "sm" | "md") => ({
    minHeight: size === "md" ? 40 : 32,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: size === "md" ? theme.space.s2 : theme.space.s1,
    paddingHorizontal: size === "md" ? theme.space.s4 : 10,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.line,
    backgroundColor: theme.colors.card,
    _web: { cursor: "pointer" },
  }),
  label: (size: "sm" | "md") => ({
    ...(size === "md" ? theme.typography.caption : theme.typography.micro),
    fontWeight: size === "md" ? "700" : "600",
    color: size === "md" ? theme.colors.ink : theme.colors.primary,
  }),
}));
