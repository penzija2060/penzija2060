import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

// Dims its button while the action cannot be taken (before the page's JavaScript runs, and while a
// request is in flight). The button itself also gets `disabled`, which is what stops the press.
export default function Enabled({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <View style={styles.wrap(enabled)}>{children}</View>;
}

const styles = StyleSheet.create(() => ({
  wrap: (enabled: boolean) => ({
    alignSelf: "flex-start",
    opacity: enabled ? 1 : 0.55,
  }),
}));
