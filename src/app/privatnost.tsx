import "@/bootstrap";

import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import PrivacyScreen from "@/features/about/components/PrivacyScreen";
import { en } from "@/i18n/en";
import { mk } from "@/i18n/mk";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest } from "@/i18n/route";
import { pageMetadata, shareImage, siteTitle } from "@/lib/metadata";
import { publicSiteOrigin } from "@/lib/origin.server";

const trees = { mk, en };

export const generateMetadata: GenerateMetadataFunction = (request) => {
  const language = languageFromRequest(request);
  return pageMetadata({
    language,
    path: "/privatnost",
    title: trees[language].privacy.title,
    image: shareImage(language),
    origin: publicSiteOrigin(request),
  });
};

export default function Privacy() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <>
      <DocumentTitle title={siteTitle(t("privacy.title"), language)} />
      <PrivacyScreen />
    </>
  );
}
