import "@/bootstrap";

import { useLoaderData } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";

import DocumentTitle from "@/components/layout/DocumentTitle";
import StepScreen from "@/features/recipe/components/StepScreen";
import { stepByNumber } from "@/features/recipe/data/steps";
import { stepLoader } from "@/features/recipe/loader";
import { stepShareImage } from "@/features/recipe/utils/share";
import { parseStepNumber } from "@/features/recipe/utils/stepPath";
import { useLanguage } from "@/i18n/provider";
import { languageFromRequest } from "@/i18n/route";
import { notFoundMetadata, pageMetadata, siteTitle } from "@/lib/metadata";
import { publicSiteOrigin } from "@/lib/origin.server";

// The step's own card as the link preview. `request` is undefined when the CLI pre-renders a path;
// with no origin to build an absolute address on, the page goes without a card.
export const generateMetadata: GenerateMetadataFunction = (request, params) => {
  const language = languageFromRequest(request);
  const n = parseStepNumber(params.n);
  const step = n === null ? undefined : stepByNumber(n);
  if (n === null || step === undefined) return notFoundMetadata(language);

  return pageMetadata({
    language,
    path: `/recept/${n}`,
    title: step.title[language],
    image: stepShareImage(n, language),
    origin: publicSiteOrigin(request),
  });
};

export const loader = stepLoader;

export default function Step() {
  const { n, inputs, fromUrl, origin } = useLoaderData<typeof loader>();
  const language = useLanguage();
  const step = stepByNumber(n);
  // The loader answers any other number with a 404, so this is not rendered.
  if (step === undefined) return null;

  return (
    <>
      <DocumentTitle title={siteTitle(step.title[language], language)} />
      <StepScreen step={step} inputs={inputs} fromUrl={fromUrl} origin={origin} />
    </>
  );
}
