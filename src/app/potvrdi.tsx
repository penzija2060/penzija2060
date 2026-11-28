import "@/bootstrap";

import { useLoaderData } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import ConfirmScreen from "@/features/supporters/components/ConfirmScreen";
import { potvrdiLoader } from "@/features/supporters/loader";
import { en } from "@/i18n/en";
import { mk } from "@/i18n/mk";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest } from "@/i18n/route";
import { pageMetadata, siteTitle } from "@/lib/metadata";

const trees = { mk, en };

// The page behind the emailed link: one button, never indexed, never cached (see app.config.ts).
export const generateMetadata: GenerateMetadataFunction = (request) => {
  const language = languageFromRequest(request);
  return {
    ...pageMetadata({ language, path: "/potvrdi", title: trees[language].join.confirmTitle }),
    robots: { index: false, follow: false },
  };
};

export const loader = potvrdiLoader;

export default function Potvrdi() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { tokenPresent, form } = useLoaderData<typeof loader>();

  return (
    <>
      <DocumentTitle title={siteTitle(t("join.confirmTitle"), language)} />
      <ConfirmScreen tokenPresent={tokenPresent} form={form} />
    </>
  );
}
