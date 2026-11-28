import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import CopyButton from "@/components/ui/CopyButton";
import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";

import type { Inputs } from "../model";
import { shareHref } from "../utils/params";

type Props = {
  inputs: Inputs;
  // The page is showing a shared link's inputs and has not touched the visitor's own.
  sharedLink: boolean;
};

// A link to this exact calculation, and, while a shared link is on show, the note that it does not
// replace the visitor's stored numbers.
export default function ShareRow({ inputs, sharedLink }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  // Only read when the button is pressed, so it never reaches the HTML.
  const origin =
    Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "";

  return (
    <View style={styles.share}>
      <View style={styles.row}>
        <Text variant="caption">{t("calculator.shareLink")}</Text>
        <CopyButton value={`${origin}${shareHref(inputs, language)}`} />
      </View>
      {sharedLink ? <Text variant="small">{t("calculator.sharedNotice")}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  share: {
    gap: theme.space.s2,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.space.s3,
  },
}));
