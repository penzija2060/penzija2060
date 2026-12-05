import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import type { Tone } from "@/theme/theme";

import Text from "./Text";

// The label is required: a tone alone never carries the meaning.
export default function Chip({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  return (
    <View style={styles.chip(tone)}>
      <Text style={styles.label(tone)}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  chip: (tone: Tone) => ({
    alignSelf: "flex-start",
    minHeight: 26,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.tones[tone].surface,
  }),
  // 600: at 13 px a heavier weight fills the counters of the Cyrillic letters in.
  label: (tone: Tone) => ({
    ...theme.typography.small,
    fontWeight: "600",
    color: theme.tones[tone].ink,
  }),
}));
