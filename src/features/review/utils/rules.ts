import { isRejectReason, type Decision, type RejectReason } from "@/features/allies/types";
import { POSITIONS, type Position } from "@/features/mps/types";
import { isDay } from "@/lib/day";

// What `POST /api/review` accepts, and the codes it answers with. This module is shared by the
// server and the page, so it imports nothing that runs only on a server.

export type ReviewAction =
  | { action: "login"; email: string; password: string }
  | { action: "logout" }
  | {
      action: "decideEndorsement";
      id: number;
      decision: Decision;
      // Required to reject, one of `REJECT_REASONS`.
      reason?: RejectReason;
      // Required to approve; the repository says so with `verified_how_required`.
      verifiedHow?: string;
    }
  | {
      action: "setRoadmap";
      key: string;
      status: string;
      // Absent leaves it as it is; null clears it.
      progress?: number | null;
      date?: string | null;
    }
  | {
      action: "setMpPosition";
      mpId: string;
      position: Position;
      // "yyyy-mm-dd"; null only for "no reply".
      date: string | null;
      sourceUrl?: string;
      note?: string;
    }
  | { action: "recordLetter"; mpIds: string[]; date: string };

// The most a reviewer types in a field. Shape only: what is allowed to be empty, a web address or a
// status of the item's kind is the repositories' to say, with a code the page can show.
const MAX = { email: 254, password: 500, text: 500, key: 64, source: 2000, note: 1000 } as const;
const MAX_ID = 2_147_483_647;
const MAX_MEMBERS = 500;

// Trimmed text of at most `max` characters; null when it is not text or is too long.
const text = (value: unknown, max: number): string | null =>
  typeof value === "string" && value.trim().length <= max ? value.trim() : null;

// Optional text: undefined when absent or blank; null when present but not valid text.
const optionalText = (value: unknown, max: number): string | null | undefined => {
  if (value === undefined || value === null) return undefined;
  const trimmed = text(value, max);
  return trimmed === "" ? undefined : trimmed;
};

const isId = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0 && value <= MAX_ID;

const isPosition = (value: unknown): value is Position =>
  typeof value === "string" && (POSITIONS as readonly string[]).includes(value);

/**
 * The action a request body asks for, or null when it is not one: pure shape validation (required
 * fields, enum values, ISO dates, sizes), and nothing that needs the database. A rejection must
 * carry a reason from the list; every other rule (a way it was verified, a source, a status of the
 * item's kind) lives in the repositories and answers with its own code.
 */
export function parseAction(body: unknown): ReviewAction | null {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return null;
  const input = body as Record<string, unknown>;

  switch (input.action) {
    case "login": {
      const email = text(input.email, MAX.email);
      const password = input.password;
      if (!email || typeof password !== "string") return null;
      if (password === "" || password.length > MAX.password) return null;
      return { action: "login", email, password };
    }
    case "logout":
      return { action: "logout" };
    case "decideEndorsement": {
      const { id, decision, reason } = input;
      if (!isId(id)) return null;
      const verifiedHow = optionalText(input.verifiedHow, MAX.text);
      if (verifiedHow === null) return null;
      if (decision === "approved") {
        return {
          action: "decideEndorsement",
          id,
          decision,
          ...(verifiedHow === undefined ? {} : { verifiedHow }),
        };
      }
      if (decision === "rejected" && isRejectReason(reason)) {
        return { action: "decideEndorsement", id, decision, reason };
      }
      return null;
    }
    case "setRoadmap": {
      const key = text(input.key, MAX.key);
      const status = text(input.status, MAX.key);
      if (!key || status === null) return null;
      const { progress, date } = input;
      if (progress !== undefined && progress !== null && !Number.isInteger(progress)) return null;
      if (date !== undefined && date !== null && !isDay(date)) return null;
      return {
        action: "setRoadmap",
        key,
        status,
        ...(progress === undefined ? {} : { progress: progress as number | null }),
        ...(date === undefined ? {} : { date }),
      };
    }
    case "setMpPosition": {
      const mpId = text(input.mpId, MAX.key);
      const { position } = input;
      if (!mpId || !isPosition(position)) return null;
      const date = input.date ?? null;
      if (date !== null && !isDay(date)) return null;
      const sourceUrl = optionalText(input.sourceUrl, MAX.source);
      const note = optionalText(input.note, MAX.note);
      if (sourceUrl === null || note === null) return null;
      return {
        action: "setMpPosition",
        mpId,
        position,
        date,
        ...(sourceUrl === undefined ? {} : { sourceUrl }),
        ...(note === undefined ? {} : { note }),
      };
    }
    case "recordLetter": {
      const { mpIds, date } = input;
      if (!isDay(date) || !Array.isArray(mpIds)) return null;
      if (mpIds.length === 0 || mpIds.length > MAX_MEMBERS) return null;
      const ids: string[] = [];
      for (const id of mpIds as unknown[]) {
        const trimmed = text(id, MAX.key);
        if (!trimmed) return null;
        ids.push(trimmed);
      }
      return { action: "recordLetter", mpIds: ids, date };
    }
    default:
      return null;
  }
}

// What the API answers a reviewer's mistake with, one code per rule (see `RuleError`): the page
// shows `review.errors.<code>`.
export const RULE_CODES = [
  "verified_how_required",
  "reason_required",
  "decision_invalid",
  "not_found",
  "already_decided",
  "party_rejected_only",
  "party_reason",
  "source_required",
  "date_required",
  "date_invalid",
  "member_unknown",
  "item_unknown",
  "status_invalid",
  "progress_invalid",
  "empty_patch",
] as const;

// What the API answers with for everything else: a body that is not an action, no session, a
// failed login, a request from another site, no database (a sample run), a failure of ours.
export const TRANSPORT_CODES = [
  "body",
  "session",
  "login",
  "origin",
  "unavailable",
  "error",
] as const;

export const REVIEW_ERROR_CODES = [...RULE_CODES, ...TRANSPORT_CODES] as const;
export type ReviewErrorCode = (typeof REVIEW_ERROR_CODES)[number];

export const isReviewErrorCode = (value: unknown): value is ReviewErrorCode =>
  typeof value === "string" && (REVIEW_ERROR_CODES as readonly string[]).includes(value);
