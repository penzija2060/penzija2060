import "@/bootstrap";

import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import NotFoundScreen from "@/components/layout/NotFoundScreen";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest } from "@/i18n/route";
import { notFoundMetadata, siteTitle } from "@/lib/metadata";

// In the language of the URL that was not found (/en/anything is English).
export const generateMetadata: GenerateMetadataFunction = (request) =>
  notFoundMetadata(languageFromRequest(request));

export default function NotFound() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <>
      <DocumentTitle title={siteTitle(t("notFound.title"), language)} />
      <NotFoundScreen />
    </>
  );
}
