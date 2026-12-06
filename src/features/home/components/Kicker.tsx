import { useTranslation } from "react-i18next";
import { Text as NativeText, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";

import { ENER_COMMENT_DEADLINE, ENER_DRAFT_DATE } from "../data/home";

// Characters no translation contains, standing where the dates go so the sentence can be split
// around them and the dates set at the regular weight inside the bold phrase.
const DATE_MARKER = "\uE000";
const DEADLINE_MARKER = "\uE001";

// The copper chip above the headline: a dot and "Draft law on ENER, 10.11.2026 — comments until
// 10.12.2026", one sentence in one face. The dot is decoration; the chip carries its meaning in
// words.
export default function Kicker() {
  const { t } = useTranslation();
  const { date } = useFormat();
  const [before = "", rest = ""] = t("home.kicker", {
    date: DATE_MARKER,
    deadline: DEADLINE_MARKER,
  }).split(DATE_MARKER);
  const [between = "", after = ""] = rest.split(DEADLINE_MARKER);

  return (
    <View style={styles.chip}>
      <View aria-hidden style={styles.dot} />
      <Text style={styles.label}>
        {before}
        <NativeText style={styles.date}>{date(ENER_DRAFT_DATE)}</NativeText>
        {between}
        <NativeText style={styles.date}>{date(ENER_COMMENT_DEADLINE)}</NativeText>
        {after}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  chip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 30,
    paddingLeft: theme.space.s2,
    paddingRight: theme.space.s3,
    paddingVertical: theme.space.s1,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.tones.mid.surface,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: theme.radius.xs,
    backgroundColor: theme.tones.mid.mark,
  },
  label: {
    flexShrink: 1,
    ...theme.typography.small,
    fontWeight: "600",
    color: theme.tones.mid.ink,
  },
  date: {
    fontWeight: "400",
  },
}));
