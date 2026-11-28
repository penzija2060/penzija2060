import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";

// What the join form turns into after a pledge, whatever happened to it: the same words for a new
// address, a repeated one and one that is already confirmed. No number is shown before the
// confirmation.
export default function CheckEmail() {
  const { t } = useTranslation();

  return (
    <View role="status" aria-live="polite" style={styles.card}>
      <Heading level="h3">{t("join.checkEmail")}</Heading>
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
