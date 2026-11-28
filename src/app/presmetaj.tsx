import "@/bootstrap";

import { useLoaderData } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import CalculatorScreen from "@/features/calculator/components/CalculatorScreen";
import { calculatorLoader } from "@/features/calculator/loader";
import { DEFAULT_INPUTS } from "@/features/calculator/model";
import { en } from "@/i18n/en";
import { mk } from "@/i18n/mk";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest } from "@/i18n/route";
import { pageMetadata, siteTitle } from "@/lib/metadata";

const trees = { mk, en };

export const generateMetadata: GenerateMetadataFunction = (request) => {
  const language = languageFromRequest(request);
  return pageMetadata({
    language,
    path: "/presmetaj",
    title: trees[language].calculator.title,
  });
};

export const loader = calculatorLoader;

export default function Calculator() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { inputs, fromUrl } = useLoaderData<typeof loader>();

  return (
    <>
      <DocumentTitle title={siteTitle(t("calculator.title"), language)} />
      <CalculatorScreen initial={inputs ?? DEFAULT_INPUTS} fromUrl={fromUrl} />
    </>
  );
}
