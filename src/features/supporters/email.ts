import { en } from "@/i18n/en";
import type { Language } from "@/i18n/languages";
import { mk } from "@/i18n/mk";
import { lightTheme } from "@/theme/theme";

const trees = { mk, en };

export type EmailContent = { subject: string; html: string; text: string };

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const { colors, radius } = lightTheme;

// Email clients ignore stylesheets and web fonts: inline styles, the theme's colours, system fonts.
const FONT = "-apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const PARAGRAPH = `margin:0 0 16px;font-size:16px;line-height:25px;color:${colors.ink};`;
const SMALL = `margin:0;font-size:13px;line-height:18px;color:${colors.muted};`;
const BUTTON = `display:inline-block;padding:14px 22px;border-radius:${radius.pill}px;background:${colors.primary};color:${colors.onPrimary};font-weight:700;font-size:15px;text-decoration:none;`;

type Layout = {
  language: Language;
  heading: string;
  // Shown before the action; the rest follow it.
  intro: string;
  rest?: string[];
  action?: { label: string; url: string };
  footer: string;
};

function renderHtml({ language, heading, intro, rest = [], action, footer }: Layout): string {
  const paragraph = (text: string) => `<p style="${PARAGRAPH}">${escapeHtml(text)}</p>`;
  // The button, and the address spelled out under it for clients that block styled links.
  const actionHtml = action
    ? `<p style="margin:0 0 8px;"><a href="${escapeHtml(action.url)}" style="${BUTTON}">${escapeHtml(action.label)}</a></p>` +
      `<p style="${SMALL}margin-bottom:24px;word-break:break-all;">${escapeHtml(action.url)}</p>`
    : "";
  return [
    "<!doctype html>",
    `<html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(heading)}</title></head>`,
    `<body style="margin:0;padding:24px 16px;background:${colors.background};font-family:${FONT};">`,
    `<div style="max-width:560px;margin:0 auto;padding:32px;background:${colors.card};border:1px solid ${colors.line};border-radius:${radius.lg}px;">`,
    `<h1 style="margin:0 0 16px;font-size:24px;line-height:29px;color:${colors.ink};">${escapeHtml(heading)}</h1>`,
    paragraph(intro),
    actionHtml,
    ...rest.map(paragraph),
    `<p style="${SMALL}margin-top:24px;">${escapeHtml(footer)}</p>`,
    "</div></body></html>",
  ].join("");
}

/**
 * The one email a pledge sends: a link to the confirmation page (which only shows a button), and
 * the note to keep it, because the same link is how the reader sees their number and deletes the
 * pledge later.
 */
export function confirmationEmail(language: Language, confirmUrl: string): EmailContent {
  const { join, app, footer } = trees[language];
  const rest = [join.confirmText, join.email.confirmIgnore];
  return {
    subject: `${join.confirmTitle} — ${app.brand}`,
    html: renderHtml({
      language,
      heading: join.confirmTitle,
      intro: join.email.confirmIntro,
      rest,
      action: { label: join.email.confirmLink, url: confirmUrl },
      footer: footer.about,
    }),
    text: [
      join.email.confirmIntro,
      `${join.email.confirmLink}:\n${confirmUrl}`,
      ...rest,
      footer.about,
    ].join("\n\n"),
  };
}

/** Sent once, to the address that was just deleted: the confirmation that it is gone. */
export function deletedEmail(language: Language): EmailContent {
  const { join, app, footer } = trees[language];
  return {
    subject: `${join.email.deletedSubject} — ${app.brand}`,
    html: renderHtml({
      language,
      heading: join.email.deletedSubject,
      intro: join.deleted,
      footer: footer.about,
    }),
    text: [join.deleted, footer.about].join("\n\n"),
  };
}
