import { createElement } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import CopyButton from "@/components/ui/CopyButton";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

import type { Step } from "../data/types";
import { stepShareImage } from "../utils/share";

// The browser draws these two itself, so they take plain attributes, not a Unistyles style.
const IMAGE_STYLE = {
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "cover",
} as const;
const LINK_STYLE = { textDecoration: "none" } as const;

// "Подели го овој чекор": the step's card (a pre-rendered PNG), a button that copies the page's
// address and two links that download the card. The card's file may not exist yet (it is rendered
// by `pnpm share:render`); the frame keeps its size and the image falls back to its text.
export default function ShareRow({ step }: { step: Step }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const image = stepShareImage(step.n, language);
  const status = step.done ? t("recipe.done") : t("recipe.notYet");
  const alt = `${t("recipe.shareCard", { n: step.n, status })}. ${step.title[language]}`;
  // Only read when the button is pressed, so it never reaches the HTML.
  const origin =
    Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "";

  return (
    <View style={styles.card}>
      <Heading level="h3">{t("recipe.shareTitle")}</Heading>
      <View style={styles.row}>
        <View style={styles.preview}>
          {Platform.OS === "web"
            ? createElement("img", {
                src: image,
                alt,
                width: 1200,
                height: 630,
                loading: "lazy",
                style: IMAGE_STYLE,
              })
            : null}
        </View>
        <View style={styles.actions}>
          <CopyButton
            label={t("recipe.copyLink")}
            value={`${origin}${localizedHref(`/recept/${step.n}`, language)}`}
          />
          {Platform.OS === "web"
            ? [t("recipe.imageInstagram"), t("recipe.imageFacebook")].map((label) =>
                createElement(
                  "a",
                  { key: label, href: image, download: "", style: LINK_STYLE },
                  <View style={styles.download}>
                    <Text variant="label" style={styles.downloadLabel}>
                      {label}
                    </Text>
                  </View>,
                ),
              )
            : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s4,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.space.s4,
  },
  // The frame of a 1200×630 card, so the page does not jump when the image arrives.
  preview: {
    width: "100%",
    maxWidth: 420,
    aspectRatio: 1200 / 630,
    overflow: "hidden",
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.line,
    backgroundColor: theme.colors.background,
  },
  actions: {
    gap: theme.space.s3,
    alignItems: "flex-start",
  },
  download: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: theme.space.s4,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.line,
    backgroundColor: theme.colors.card,
  },
  downloadLabel: {
    fontWeight: "700",
    color: theme.colors.ink,
  },
}));
