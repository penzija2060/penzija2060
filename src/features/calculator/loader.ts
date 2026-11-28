import { createServerLoader } from "expo-server";

import { languageFromRequest } from "@/i18n/route";

import { inputsFromSearchParams } from "./utils/params";

// The address carries the calculation: `?vozrast=45&plata=90000` is a link someone can share. Both
// language routes use this one loader, because Expo only registers a route's loader when the route
// file itself declares `export const loader` (a re-export is not seen).
export const calculatorLoader = createServerLoader((request) => {
  const inputs = inputsFromSearchParams(new URL(request.url).searchParams);
  return { language: languageFromRequest(request), inputs, fromUrl: inputs !== null };
});
