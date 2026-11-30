import "@/bootstrap";

import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import RecipeScreen from "@/features/recipe/components/RecipeScreen";
import { recipeLoader } from "@/features/recipe/loader";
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
    path: "/recept",
    title: trees[language].recipe.title,
    image: shareImage(language),
    origin: publicSiteOrigin(request),
  });
};

export const loader = recipeLoader;

export default function Recipe() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <>
      <DocumentTitle title={siteTitle(t("recipe.title"), language)} />
      <RecipeScreen />
    </>
  );
}
