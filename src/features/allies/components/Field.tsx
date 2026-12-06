import { useTranslation } from "react-i18next";
import { TextInput, View, type TextInputProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";

type Props = Pick<
  TextInputProps,
  "value" | "onChangeText" | "maxLength" | "multiline" | "inputMode" | "autoComplete" | "autoFocus"
> & {
  label: string;
  // Marks a field the signer may leave empty.
  optional?: boolean;
  hint?: string;
  editable: boolean;
};

// A labelled text box with an optional hint under it.
export default function Field({
  label,
  optional = false,
  hint,
  multiline = false,
  ...input
}: Props) {
  const { t } = useTranslation();

  return (
    <View style={styles.field}>
      <Text variant="label">
        {label}
        {optional ? <Text variant="caption">{` (${t("common.optional")})`}</Text> : null}
      </Text>
      <TextInput
        aria-label={label}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        multiline={multiline}
        {...input}
        style={styles.input(multiline)}
      />
      {hint ? <Text variant="small">{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  field: {
    gap: theme.space.s2,
  },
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
