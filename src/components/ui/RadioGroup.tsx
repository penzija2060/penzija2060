import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { onSpace } from "./keys";
import Text from "./Text";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  // Names the group for a screen reader ("Signing as").
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
};

// A group of choices of which one is always on, side by side while they fit. Each option is a tab
// stop and takes Enter or the space bar; the arrow keys are not wired.
export default function RadioGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: Props<T>) {
  return (
    <View role="radiogroup" aria-label={label} style={styles.group}>
      {options.map((option) => {
        const checked = option.value === value;
        const choose = () => onChange(option.value);
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={checked}
            onPress={choose}
            {...onSpace(choose)}
            style={styles.option}
          >
            <View style={styles.ring(checked)}>{checked ? <View style={styles.dot} /> : null}</View>
            <Text>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: theme.space.s5,
    rowGap: theme.space.s1,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.s2,
    minHeight: 44,
    _web: { cursor: "pointer" },
  },
  ring: (checked: boolean) => ({
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderRadius: theme.radius.pill,
    borderColor: checked ? theme.colors.primary : theme.colors.muted,
    backgroundColor: theme.colors.card,
  }),
  dot: {
    width: 12,
    height: 12,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primary,
  },
}));
