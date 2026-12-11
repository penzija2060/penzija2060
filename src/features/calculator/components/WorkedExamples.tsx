import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import SectionHead from "@/components/layout/SectionHead";
import Text from "@/components/ui/Text";
import TextLink from "@/components/ui/TextLink";
import { formatDate, formatNumberIn } from "@/i18n/format";
import { useLocalize } from "@/i18n/localize";
import { useLanguage } from "@/i18n/provider";

import { examplesUpdated, workedExamples } from "../data/examples";

const ANCHOR = "primeri";

// Four cases worked out by the model, rendered on the server with no store and no hydration
// branch. Each row is one `Text` block of nested spans, because React Native Web draws rows and
// cells as plain divs and a reader would put every figure on its own line.
export default function WorkedExamples() {
  const { t } = useTranslation();
  const language = useLanguage();
  const localize = useLocalize();
  const f = (value: number) => formatNumberIn(value, language);

  return (
    <View nativeID={ANCHOR}>
      <SectionHead title={t("calculator.examples.title")} />
      <View role="list" style={styles.card}>
        {workedExamples().map(({ age, preset, comparison }, index) => (
          <View
            key={`${age}:${preset.key}`}
            role="listitem"
            style={[styles.entry, index > 0 && styles.divided]}
          >
            <Text style={styles.text}>
              <Text variant="strong">
                {t("calculator.examples.caseLabel", {
                  age,
                  salary: f(preset.salary),
                  preset: localize(preset.label).split(" ")[0],
                })}
              </Text>
              <Text>: </Text>
              <Text>
                {t("calculator.examples.row", {
                  today: f(comparison.today),
                  blueprint: f(comparison.blueprint),
                  difference: f(comparison.difference),
                })}
              </Text>
            </Text>
          </View>
        ))}
        <View style={[styles.entry, styles.divided]}>
          <Text variant="caption">
            {t("calculator.examples.note", { date: formatDate(examplesUpdated(), language) })}
          </Text>
          <TextLink href="/presmetaj#pretpostavki" label={t("calculator.allAssumptions")} quiet />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    borderRadius: theme.radius.panel,
    overflow: "hidden",
  },
  entry: {
    padding: theme.layout.panelPad,
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  text: {
    maxWidth: theme.layout.measure,
    color: theme.colors.body,
  },
}));
