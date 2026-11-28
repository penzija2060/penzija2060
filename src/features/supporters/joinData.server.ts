import { sampleData } from "@/features/sample/sample.server";
import { emailConfigured } from "@/lib/email.server";
import { requireDb, serverEnv } from "@/lib/env.server";

import { lastAssignedNumber } from "./repository.server";
import type { JoinFormData } from "./types";
import { nextNumber } from "./utils/counts";

/**
 * The next number is one more than the last number ever assigned, never the count plus one. In
 * production a missing database variable is a 503, like everywhere else; sample data stands in
 * only outside production.
 */
export async function joinFormData(): Promise<JoinFormData> {
  const env = serverEnv();
  const last = env.sampleMode
    ? sampleData.counts.lastNumber
    : await lastAssignedNumber(requireDb());
  return {
    nextNumber: nextNumber(last),
    // Sample mode has no database to store a pledge in, so the form is replaced, never faked.
    emailAvailable: !env.sampleMode && emailConfigured(env),
    emailSenderIsTest: env.emailSenderIsTest,
    ...(env.viberUrl ? { viberUrl: env.viberUrl } : {}),
  };
}
