import { StatusError } from "expo-server";
import { Resend } from "resend";

import { serverEnv, type ServerEnv } from "./env.server";

export type OutgoingEmail = { to: string; subject: string; html: string; text: string };

/**
 * Whether the site can send its confirmation emails. In production that needs a Resend key and a
 * sender; the join form is replaced by an "unavailable" notice otherwise. Outside production the
 * email is logged instead, so it is always available.
 */
export const emailConfigured = (
  env: Pick<ServerEnv, "production" | "resendApiKey" | "emailFrom">,
) => !env.production || Boolean(env.resendApiKey && env.emailFrom);

// A link's path with every query value replaced by an ellipsis: `/potvrdi?t=…`. A token is a
// secret and never reaches a log.
function redactedPath(link: string): string {
  try {
    const url = new URL(link);
    const query = Array.from(url.searchParams.keys(), (key) => `${key}=…`).join("&");
    return query ? `${url.pathname}?${query}` : url.pathname;
  } catch {
    return "…";
  }
}

// Development without a key: what would have been sent, minus anything secret and minus the
// recipient.
function logInsteadOfSending({ subject, text }: OutgoingEmail): void {
  console.log(`[email not sent: no RESEND_API_KEY] ${subject}`);
  for (const link of text.match(/https?:\/\/\S+/g) ?? []) {
    console.log(`[email not sent] link: ${redactedPath(link)}`);
  }
}

/**
 * Sends one email through Resend. Fails closed: in production without a key or a sender it throws
 * a 503. Outside production without a key it logs the subject and the link path (no token) and
 * resolves. A rejection from Resend throws an error named after the failure, never the address.
 */
export async function sendEmail(message: OutgoingEmail): Promise<void> {
  const env = serverEnv();
  if (!emailConfigured(env)) throw new StatusError(503);
  if (!env.resendApiKey) {
    logInsteadOfSending(message);
    return;
  }
  const { error } = await new Resend(env.resendApiKey).emails.send({
    from: env.emailFrom,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
  // The failure is named by Resend's error name (`validation_error`, ...), which is all a log needs;
  // its message can quote the address.
  if (error) throw Object.assign(new Error("Resend rejected the email"), { name: error.name });
}
