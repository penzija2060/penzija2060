import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Reserve from "@/components/ui/Reserve";
import Text from "@/components/ui/Text";
import { useHover } from "@/hooks/useHover";
import { useFormat } from "@/i18n/format";
import { useLocalize } from "@/i18n/localize";

import { CONTRIBUTION_RATE } from "../assumptions";
import { PRESETS, type Preset } from "../data/presets";
import { AGE_MAX, AGE_MIN, clampInputs, SALARY_MAX, SALARY_MIN, type Inputs } from "../model";
import NumberField from "./NumberField";

const SALARY_STEP = 500;

type Props = {
  inputs: Inputs;
  // What the server's HTML showed (a shared link's numbers, or the defaults): the note under the
  // fields keeps the room it took, or the longest the visitor's own numbers can make it.
  served: Inputs;
  // The note is hidden for now, keeping its room (see `useConcealed`).
  concealed?: boolean;
  onChange: (inputs: Inputs) => void;
};

// Age and salary side by side from `md`, the three salary presets under them, and the note on how
// much of the salary goes to the second pillar.
export default function CalculatorInputs({ inputs, served, concealed = false, onChange }: Props) {
  const { t } = useTranslation();
  const { denars, yearsWord } = useFormat();

  return (
    <View style={styles.inputs}>
      <View style={styles.fields}>
        <View style={styles.cell}>
          <NumberField
            label={t("calculator.ageLabel")}
            sliderLabel={t("calculator.ageSlider")}
            unit={yearsWord(inputs.age)}
            value={inputs.age}
            min={AGE_MIN}
            max={AGE_MAX}
            onChange={(age) => onChange(clampInputs({ ...inputs, age }))}
          />
        </View>
        <View style={styles.cell}>
          <NumberField
            label={t("calculator.salaryLabel")}
            sliderLabel={t("calculator.salarySlider")}
            unit={t("calculator.salaryUnit")}
            value={inputs.salary}
            min={SALARY_MIN}
            max={SALARY_MAX}
            step={SALARY_STEP}
            onChange={(salary) => onChange(clampInputs({ ...inputs, salary }))}
          />
          <View role="group" aria-label={t("calculator.presetsLabel")} style={styles.presets}>
            {PRESETS.map((preset) => (
              <PresetChip
                key={preset.key}
                preset={preset}
                selected={preset.salary === inputs.salary}
                onPress={() => onChange(clampInputs({ ...inputs, salary: preset.salary }))}
              />
            ))}
          </View>
        </View>
      </View>
      <Reserve
        concealed={concealed}
        candidates={[served.salary, SALARY_MAX].map((salary) => (
          <Text key={salary} variant="caption">
            {t("calculator.contributionNote", { amount: denars(salary * CONTRIBUTION_RATE) })}
          </Text>
        ))}
      >
        <Text variant="caption">
          {t("calculator.contributionNote", { amount: denars(inputs.salary * CONTRIBUTION_RATE) })}
        </Text>
      </Reserve>
    </View>
  );
}

// A salary the visitor can pick in one press. Its label always carries the salary as text.
function PresetChip({
  preset,
  selected,
  onPress,
}: {
  preset: Preset;
  selected: boolean;
  onPress: () => void;
}) {
  const localize = useLocalize();
  const { hovered, hoverProps } = useHover();

  return (
    <Pressable
      role="button"
      aria-pressed={selected}
      onPress={onPress}
      {...hoverProps}
      style={styles.chip(selected, hovered)}
    >
      <Text style={styles.chipLabel(selected)}>{localize(preset.label)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  inputs: {
    gap: theme.space.s4,
  },
  fields: {
    flexDirection: { xs: "column", md: "row" },
    gap: theme.space.s5,
  },
  // Equal columns from `md`. The basis stays `auto` on phones, where the cells stack: a zero
  // basis in a column collapses them.
  cell: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: { xs: "auto", md: 0 },
    minWidth: 0,
    gap: theme.space.s2,
  },
  presets: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.space.s2,
  },
  chip: (selected: boolean, hovered: boolean) => ({
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: theme.space.s3,
    borderRadius: theme.radius.pill,
    backgroundColor: selected
      ? theme.colors.primary
      : hovered
        ? theme.colors.line
        : theme.colors.soft,
    _web: {
      cursor: "pointer",
      transitionProperty: "background-color",
      transitionDuration: "150ms",
    },
  }),
  chipLabel: (selected: boolean) => ({
    ...theme.typography.small,
    fontWeight: "700",
    color: selected ? theme.colors.onPrimary : theme.colors.primary,
  }),
}));
