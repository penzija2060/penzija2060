import { Pressable, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import Icon from "./Icon";
import { onSpace } from "./keys";
import Text from "./Text";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  // What the box agrees to; pressing the words toggles it as well.
  label: string;
  disabled?: boolean;
};

// A box that is never ticked for the visitor. The whole row is the control, so the target is as
// large as the sentence next to it.
export default function Checkbox({ checked, onChange, label, disabled = false }: Props) {
  const { theme } = useUnistyles();
  const toggle = () => onChange(!checked);

  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onPress={toggle}
      {...onSpace(toggle)}
      style={styles.row}
    >
      <View style={styles.box(checked)}>
        {checked ? (
          <Icon name="check" color={theme.colors.onPrimary} size={16} strokeWidth={3} />
        ) : null}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.space.s3,
    minHeight: 44,
    _web: { cursor: "pointer" },
  },
  // 2:1 is not enough for a control's edge: the muted ink gives it more than 3:1 on white.
  box: (checked: boolean) => ({
    width: 24,
    height: 24,
    // Level with the first line of the sentence.
    marginTop: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderRadius: theme.radius.xs,
    borderColor: checked ? theme.colors.primary : theme.colors.muted,
    backgroundColor: checked ? theme.colors.primary : theme.colors.card,
  }),
  label: {
    flexShrink: 1,
    minWidth: 0,
    color: theme.colors.body,
  },
}));
