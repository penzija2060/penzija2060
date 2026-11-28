import { createServerLoader } from "expo-server";

import { sampleData } from "@/features/sample/sample.server";
import type { Language } from "@/i18n/languages";
import { languageFromRequest } from "@/i18n/route";
import { requireDb, serverEnv } from "@/lib/env.server";
import { TOKEN_PATTERN } from "@/lib/token.server";

import { joinFormData } from "./joinData.server";
import { supporterByManageToken } from "./repository.server";
import type { JoinFormData } from "./types";

// Loaders for the three private pages. Both language routes of a page declare the loader from
// their own file, because Expo only registers a loader written in the route file itself. They
// return plain data (a Response from a loader loses its headers), and none of them holds a token:
// a page reads `t` or `m` from its own address.

// In development without a database, `?m=sample` shows the welcome and deletion pages with sample
// data. A real manage token never matches in sample mode, and production never gets here.
const SAMPLE_MANAGE_TOKEN = "sample";

const param = (request: { url: string }, name: string) =>
  new URL(request.url).searchParams.get(name) ?? "";

/** The confirmation page only renders a button; it reads nothing from the database about `t`. */
export type PotvrdiData = { language: Language; tokenPresent: boolean; form: JoinFormData };

export const potvrdiLoader = createServerLoader(async (request): Promise<PotvrdiData> => ({
  language: languageFromRequest(request),
  tokenPresent: TOKEN_PATTERN.test(param(request, "t")),
  // For the join form shown when the link turns out to be expired or invalid.
  form: await joinFormData(),
}));

/** `number` is null when the manage token is unknown or the pledge was deleted. */
export type DobredojdeData = { language: Language; number: number | null; viberUrl?: string };

export const dobredojdeLoader = createServerLoader(async (request): Promise<DobredojdeData> => {
  const language = languageFromRequest(request);
  const env = serverEnv();
  const m = param(request, "m");
  const viber = env.viberUrl ? { viberUrl: env.viberUrl } : {};
  if (env.sampleMode) {
    return m === SAMPLE_MANAGE_TOKEN
      ? { language, number: sampleData.counts.lastNumber, ...viber }
      : { language, number: null };
  }
  if (!TOKEN_PATTERN.test(m)) return { language, number: null };
  const supporter = await supporterByManageToken(requireDb(), m);
  return supporter ? { language, number: supporter.number, ...viber } : { language, number: null };
});

/** `none`: no `m` in the address; `invalid`: an unknown or already used one; `ready`: it works. */
export type OdjaviData = { language: Language; state: "none" | "invalid" | "ready" };

export const odjaviLoader = createServerLoader(async (request): Promise<OdjaviData> => {
  const language = languageFromRequest(request);
  const env = serverEnv();
  const m = param(request, "m");
  if (m === "") return { language, state: "none" };
  if (env.sampleMode) {
    return { language, state: m === SAMPLE_MANAGE_TOKEN ? "ready" : "invalid" };
  }
  if (!TOKEN_PATTERN.test(m)) return { language, state: "invalid" };
  const supporter = await supporterByManageToken(requireDb(), m);
  return { language, state: supporter ? "ready" : "invalid" };
});
