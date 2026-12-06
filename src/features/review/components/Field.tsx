import { TextInput, View, type TextInputProps } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useHydrated } from "@/hooks/useHydrated";

type Props = Pick<
  TextInputProps,
  | "autoComplete"
  | "autoFocus"
  | "inputMode"
  | "maxLength"
  | "multiline"
  | "onSubmitEditing"
  | "placeholder"
  | "returnKeyType"
  | "secureTextEntry"
> & {
  label: string;
  // What to write, shown under the box.
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  // False while a request is in flight; the box is also off until the page's script has run.
  enabled?: boolean;
  // A box this wide, in pixels, instead of the width of the column (a date, a number).
  width?: number;
};

// A labelled text box. Until the page has hydrated (and while something is being saved) it is read
// only and dimmed, and nothing about its size changes: typing into a server-rendered box before
// the script runs would be lost when React takes the page over.
export default function Field({
  label,
  hint,
  value,
  onChange,
  enabled = true,
  width,
  multiline = false,
  ...input
}: Props) {
  const { theme } = useUnistyles();
  const hydrated = useHydrated();
  const on = hydrated && enabled;

  return (
    <View style={styles.field(width)}>
      <Text variant="label">{label}</Text>
      <View aria-disabled={!on} style={styles.box(on)}>
        <TextInput
          aria-label={label}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          placeholderTextColor={theme.colors.muted}
          {...input}
          multiline={multiline}
          value={value}
          onChangeText={onChange}
          editable={on}
          style={styles.input(multiline)}
        />
      </View>
      {hint ? <Text variant="small">{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  field: (width: number | undefined) => ({
    gap: theme.space.s2,
    ...(width === undefined ? {} : { width, maxWidth: "100%" }),
  }),
  box: (on: boolean) => ({
    opacity: on ? 1 : 0.55,
  }),
  input: (multiline: boolean) => ({
    minHeight: multiline ? 96 : 50,
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s3,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.card,
    color: theme.colors.ink,
    fontFamily: theme.fonts.body,
    ...theme.typography.body,
    ...(multiline ? { textAlignVertical: "top" as const } : {}),
  }),
}));
