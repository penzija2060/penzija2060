import "@/bootstrap";

import { Link, type Href } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import DocumentTitle from "@/components/layout/DocumentTitle";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest, localizedHref } from "@/i18n/route";
import { notFoundMetadata, siteTitle } from "@/lib/metadata";

// In the language of the URL that was not found (/en/anything is English).
export const generateMetadata: GenerateMetadataFunction = (request) =>
  notFoundMetadata(languageFromRequest(request));

// A plain placeholder until the page gets the shared chrome.
export default function NotFound() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <View style={styles.screen}>
      <DocumentTitle title={siteTitle(t("notFound.title"), language)} />
      <Link href={localizedHref("/", language) as Href}>{t("notFound.home")}</Link>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.space.s5,
    backgroundColor: theme.colors.background,
  },
}));
