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
export default function CopyButton({ value, label }: { value: string; label?: string }) {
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
      style={styles.button}
    >
      <Icon
        name={copied ? "check" : "copy"}
        color={theme.colors.primary}
        size={14}
        strokeWidth={2.2}
      />
      <Text style={styles.label}>{copied ? t("common.copied") : (label ?? t("common.copy"))}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  button: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: theme.space.s1,
    paddingHorizontal: 10,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.line,
    backgroundColor: theme.colors.card,
    _web: { cursor: "pointer" },
  },
  label: {
    ...theme.typography.micro,
    fontWeight: "600",
    color: theme.colors.primary,
  },
}));
