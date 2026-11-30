import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";

// What the join form turns into after a pledge, whatever happened to it: the same words for a new
// address, a repeated one and one that is already confirmed. No number is shown before the
// confirmation. Its title is a heading one level under whatever holds the form (`level`: 2 under the
// page's h1, 3 under a section's h2), so the page's headings never skip a level; it looks like an
// h3 either way.
export default function CheckEmail({ level }: { level: 2 | 3 }) {
  const { t } = useTranslation();

  return (
    <View role="status" aria-live="polite" style={styles.card}>
      <Heading level="h3" aria-level={level}>
        {t("join.checkEmail")}
      </Heading>
      <Text>{t("join.checkEmailText")}</Text>
      <Text variant="small">{t("join.pending")}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    gap: theme.space.s3,
    padding: theme.layout.pad,
  },
}));
