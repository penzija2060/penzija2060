import { createServerLoader, StatusError } from "expo-server";

import { inputsFromSearchParams } from "@/features/calculator/utils/params";
import { languageFromRequest } from "@/i18n/route";
import { publicSiteOrigin } from "@/lib/origin.server";

import { stepByNumber } from "./data/steps";
import { parseStepNumber } from "./utils/stepPath";

// Both language routes of each page use these loaders, because Expo only registers a route's loader
// when the route file itself declares `export const loader` (a re-export is not seen).
export const recipeLoader = createServerLoader((request) => ({
  language: languageFromRequest(request),
}));

// A step page: the step number from the address, and the calculation a shared link carries
// (`/recept/3?vozrast=45&plata=90000`), which the personal cost shows until the visitor's own
// numbers are loaded. The middleware answers an address that is not one of the ten steps with a
// 404 first; this is the second line of defence, and the only one for client-side navigation
// (`/_expo/loaders/recept/11`).
export const stepLoader = createServerLoader((request, params) => {
  const n = parseStepNumber(params.n);
  if (n === null || stepByNumber(n) === undefined) throw new StatusError(404);
  const inputs = inputsFromSearchParams(new URL(request.url).searchParams);
  return {
    language: languageFromRequest(request),
    origin: publicSiteOrigin(request),
    n,
    inputs,
    fromUrl: inputs !== null,
  };
});
