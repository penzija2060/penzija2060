import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";

const MARK = 6;

// A list of short statements, each with a small mark. A real list for a screen reader; the marks
// are decoration.
export default function BulletList({ items }: { items: string[] }) {
  return (
    <View role="list" style={styles.list}>
      {items.map((item) => (
        <View key={item} role="listitem" style={styles.item}>
          <View aria-hidden style={styles.mark} />
          <Text style={styles.text}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  list: {
    gap: theme.space.s2,
  },
  item: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.space.s3,
  },
  // Centred on the first line of text.
  mark: {
    width: MARK,
    height: MARK,
    marginTop: Math.round((theme.typography.body.lineHeight - MARK) / 2),
    borderRadius: theme.radius.xs,
    backgroundColor: theme.colors.faint,
  },
  text: {
    flexShrink: 1,
    minWidth: 0,
    color: theme.colors.body,
  },
}));
