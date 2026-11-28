import "@/bootstrap";

import { useLoaderData } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import UnsubscribeScreen from "@/features/supporters/components/UnsubscribeScreen";
import { odjaviLoader } from "@/features/supporters/loader";
import { en } from "@/i18n/en";
import { mk } from "@/i18n/mk";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest } from "@/i18n/route";
import { pageMetadata, siteTitle } from "@/lib/metadata";

const trees = { mk, en };

// Deleting a pledge: one button, never indexed, never cached (see app.config.ts).
export const generateMetadata: GenerateMetadataFunction = (request) => {
  const language = languageFromRequest(request);
  return {
    ...pageMetadata({ language, path: "/odjavi", title: trees[language].join.unsubscribe.title }),
    robots: { index: false, follow: false },
  };
};

export const loader = odjaviLoader;

export default function Odjavi() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { state } = useLoaderData<typeof loader>();

  return (
    <>
      <DocumentTitle title={siteTitle(t("join.unsubscribe.title"), language)} />
      <UnsubscribeScreen state={state} />
    </>
  );
}
