import "@/bootstrap";

import { useLoaderData } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";

import DocumentTitle from "@/components/layout/DocumentTitle";
import HomeScreen from "@/features/home/components/HomeScreen";
import { homeLoader } from "@/features/home/loader";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest } from "@/i18n/route";
import { pageMetadata, shareImage, siteTitle } from "@/lib/metadata";
import { publicSiteOrigin } from "@/lib/origin.server";

export const generateMetadata: GenerateMetadataFunction = (request) => {
  const language = languageFromRequest(request);
  return pageMetadata({
    language,
    path: "/",
    image: shareImage(language),
    origin: publicSiteOrigin(request),
  });
};

export const loader = homeLoader;

export default function Home() {
  const language = useLanguage();
  const data = useLoaderData<typeof loader>();

  return (
    <>
      <DocumentTitle title={siteTitle(undefined, language)} />
      <HomeScreen data={data} />
    </>
  );
}
