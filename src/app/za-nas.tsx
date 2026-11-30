import "@/bootstrap";

import { useLoaderData } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import AboutScreen from "@/features/about/components/AboutScreen";
import { aboutLoader } from "@/features/about/loader";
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
    path: "/za-nas",
    title: trees[language].about.title,
    image: shareImage(language),
    origin: publicSiteOrigin(request),
  });
};

export const loader = aboutLoader;

export default function About() {
  const { t } = useTranslation();
  const language = useLanguage();
  const data = useLoaderData<typeof loader>();

  return (
    <>
      <DocumentTitle title={siteTitle(t("about.title"), language)} />
      <AboutScreen data={data} />
    </>
  );
}
