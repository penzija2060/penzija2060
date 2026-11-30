import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import SectionHead from "@/components/layout/SectionHead";
import Text from "@/components/ui/Text";

// Development without a database: there are no accounts, and none are made up.
export default function Unavailable() {
  const { t } = useTranslation();

  return (
    <Page>
      <View>
        <SectionHead level="h1" title={t("review.title")} />
        <Text style={styles.text}>{t("review.unavailable")}</Text>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  text: {
    maxWidth: 640,
  },
});
