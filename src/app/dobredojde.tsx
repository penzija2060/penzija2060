import "@/bootstrap";

import { useLoaderData } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import WelcomeScreen from "@/features/supporters/components/WelcomeScreen";
import { dobredojdeLoader } from "@/features/supporters/loader";
import { en } from "@/i18n/en";
import { mk } from "@/i18n/mk";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest } from "@/i18n/route";
import { pageMetadata, siteTitle } from "@/lib/metadata";

const trees = { mk, en };

// A supporter's own page (it holds their number): never indexed, never cached (see app.config.ts).
export const generateMetadata: GenerateMetadataFunction = (request) => {
  const language = languageFromRequest(request);
  return {
    ...pageMetadata({ language, path: "/dobredojde", title: trees[language].join.welcome.title }),
    robots: { index: false, follow: false },
  };
};

export const loader = dobredojdeLoader;

export default function Dobredojde() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { number, viberUrl } = useLoaderData<typeof loader>();

  return (
    <>
      <DocumentTitle
        title={siteTitle(number === null ? undefined : t("join.welcome.title"), language)}
      />
      <WelcomeScreen number={number} viberUrl={viberUrl} />
    </>
  );
}
