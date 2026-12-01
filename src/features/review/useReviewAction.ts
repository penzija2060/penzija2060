import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ownRequestHeaders } from "@/lib/ownRequest";

import { useHydrated } from "@/hooks/useHydrated";

import { reloadPage } from "./utils/reload";
import { isReviewErrorCode, type ReviewAction, type ReviewErrorCode } from "./utils/rules";

// What a section shows under its title after a press: the answer in words (never the server's, and
// never what was sent), as an error or as "saved".
export type ActionMessage = { text: string; tone: "ok" | "error" };

// What a successful call adds to `{ ok: true }` (the letter rows appended).
export type ActionAnswer = { recorded?: number };

type Options = {
  // The id of the card to land on after the page loads again.
  anchor?: string;
  // False for an answer that changes nothing on the page but the message under the title.
  reload?: boolean;
};

// Posts a reviewer's action to /api/review and keeps the busy state and the message of the section
// that sent it.
//
// When it succeeded the page is loaded again (`reloadPage`), which is how the page's data is read
// again and also what leaves no sign-in or sign-out state behind. The loader's data comes with the
// page, so there is nothing else to fetch.
export function useReviewAction() {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<ActionMessage | null>(null);

  const fail = (code: ReviewErrorCode | "network") =>
    setMessage({ text: t(`review.errors.${code}`), tone: "error" });

  // The server's answer when it said yes, or null (the message says why).
  async function run(
    action: ReviewAction,
    { anchor, reload = true }: Options = {},
  ): Promise<ActionAnswer | null> {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: ownRequestHeaders(),
        credentials: "same-origin",
        body: JSON.stringify(action),
      });
      const body = (await response.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        recorded?: unknown;
      } | null;

      if (body?.ok === true) {
        setMessage({ text: t("review.saved"), tone: "ok" });
        if (reload) reloadPage(anchor);
        return typeof body.recorded === "number" ? { recorded: body.recorded } : {};
      }
      const code = isReviewErrorCode(body?.error) ? body.error : "error";
      fail(code);
      // The session ended while the page was open: the page shows the sign-in again.
      if (code === "session") reloadPage();
      return null;
    } catch {
      fail("network");
      return null;
    } finally {
      setBusy(false);
    }
  }

  return {
    run,
    // Say something under the section's title without asking the server (a date that is not one).
    fail,
    say: setMessage,
    message,
    // False until the page's script has run, and while a request is in flight.
    enabled: hydrated && !busy,
    busy,
  };
}
