import { createElement, useState, type ChangeEvent } from "react";
import { Platform, TextInput, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";

type Props = {
  // Visible label, also the text field's accessible name.
  label: string;
  // The slider's accessible name.
  sliderLabel: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
};

// A number typed into a text field with a slider under it (the slider is a DOM range input, so web
// only). The field shows the grouped number ("90.000") at rest and the bare digits while it has
// focus, so typing never moves the caret. The parent clamps what `onChange` hands it.
export default function NumberField({
  label,
  sliderLabel,
  unit,
  value,
  min,
  max,
  step = 1,
  onChange,
}: Props) {
  const { number } = useFormat();
  // The text being typed; `null` while the field is not being edited.
  const [draft, setDraft] = useState<string | null>(null);
  const maxDigits = String(max).length;

  const change = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, maxDigits);
    setDraft(digits);
    // An empty field is a pause between two numbers, not a zero.
    if (digits !== "") onChange(Number(digits));
  };

  return (
    <View style={styles.field}>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
      <View style={styles.row}>
        <TextInput
          aria-label={label}
          inputMode="numeric"
          autoComplete="off"
          autoCorrect={false}
          spellCheck={false}
          value={draft ?? number(value)}
          onChangeText={change}
          onFocus={() => setDraft(String(value))}
          onBlur={() => setDraft(null)}
          style={styles.input(draft !== null)}
        />
        <Text style={styles.unit}>{unit}</Text>
      </View>
      {Platform.OS === "web" ? (
        <View style={styles.slider}>
          {createElement("input", {
            type: "range",
            "aria-label": sliderLabel,
            min,
            max,
            step,
            value,
            onChange: (event: ChangeEvent<HTMLInputElement>) =>
              onChange(Number(event.target.value)),
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  field: {
    gap: theme.space.s2,
  },
  label: {
    color: theme.colors.muted,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.s3,
  },
  input: (editing: boolean) => ({
    width: 140,
    minHeight: 50,
    paddingHorizontal: theme.space.s3,
    paddingVertical: theme.space.s2,
    borderWidth: 1,
    borderColor: editing ? theme.colors.primary : theme.colors.lineStrong,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.card,
    color: theme.colors.ink,
    fontFamily: theme.fonts.body,
    ...theme.typography.h3,
    fontWeight: "800",
  }),
  unit: {
    color: theme.colors.muted,
  },
  // The range input is not a React Native component, so this View carries its layout, and the
  // accent colour reaches it by inheritance.
  slider: {
    minHeight: 24,
    justifyContent: "center",
    _web: { accentColor: theme.colors.primary },
  },
}));
