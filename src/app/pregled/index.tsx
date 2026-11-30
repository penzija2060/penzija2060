import "@/bootstrap";

import { useLoaderData } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";
import { useTranslation } from "react-i18next";

import DocumentTitle from "@/components/layout/DocumentTitle";
import LoginScreen from "@/features/review/components/LoginScreen";
import ReviewScreen from "@/features/review/components/ReviewScreen";
import Unavailable from "@/features/review/components/Unavailable";
import { reviewLoader } from "@/features/review/loader";
import { mk } from "@/i18n/mk";
import { pageMetadata, siteTitle } from "@/lib/metadata";

// The private review tool: Macedonian only, never indexed, never cached (`app.config.ts` sends
// `Cache-Control: no-store` for this address), and with no English twin, so no `alternates` point
// at one.
export const generateMetadata: GenerateMetadataFunction = () => ({
  ...pageMetadata({ language: "mk", path: "/pregled", title: mk.review.title }),
  alternates: undefined,
  robots: { index: false, follow: false },
});

export const loader = reviewLoader;

export default function Pregled() {
  const { t } = useTranslation();
  const data = useLoaderData<typeof loader>();

  return (
    <>
      <DocumentTitle title={siteTitle(t("review.title"), "mk")} />
      {data.state === "review" ? (
        <ReviewScreen data={data} />
      ) : data.state === "login" ? (
        <LoginScreen />
      ) : (
        <Unavailable />
      )}
    </>
  );
}
