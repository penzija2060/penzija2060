import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import SectionHead from "@/components/layout/SectionHead";
import CopyButton from "@/components/ui/CopyButton";
import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";

import type { Inputs } from "../model";
import { useCalculatorStore } from "../store";
import { shareHref } from "../utils/params";
import AssumptionsList from "./AssumptionsList";
import CalculatorPanel from "./CalculatorPanel";

type Props = {
  initial: Inputs;
  fromUrl: boolean;
};

// The full calculator page: the panel, a link to this exact calculation, and every assumption
// with its sources.
export default function CalculatorScreen({ initial, fromUrl }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const inputs = useCalculatorStore((state) => state.inputs) ?? initial;
  // Only read when the button is pressed, so it never reaches the HTML.
  const origin =
    Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "";

  return (
    <Page>
      <View>
        <SectionHead level="h1" title={t("calculator.title")} />
        <CalculatorPanel initial={initial} fromUrl={fromUrl} />
        <View style={styles.share}>
          <Text variant="caption">{t("calculator.shareLink")}</Text>
          <CopyButton value={`${origin}${shareHref(inputs, language)}`} />
        </View>
        {fromUrl ? (
          <Text variant="small" style={styles.notice}>
            {t("calculator.sharedNotice")}
          </Text>
        ) : null}
      </View>
      <AssumptionsList full />
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  share: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.space.s3,
    marginTop: theme.space.s5,
  },
  notice: {
    marginTop: theme.space.s2,
  },
}));
