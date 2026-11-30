import type { AnyDb } from "@/db/atomic.server";
import { decideEndorsement } from "@/features/allies/repository.server";
import { recordLetter, setPosition } from "@/features/mps/repository.server";
import { setStatus, type StatusPatch } from "@/features/roadmap/repository.server";

import type { Reviewer } from "./session.server";
import type { ReviewAction } from "./utils/rules";

// What a signed-in reviewer can do. Every write goes through the repository that owns its rules
// (a rule broken is a `RuleError`) and is recorded under the reviewer's name, taken from the
// session and never from the request.
export type ReviewerAction = Exclude<ReviewAction, { action: "login" } | { action: "logout" }>;

/** What the action added to the plain `{ ok: true }` answer: the letter rows it appended. */
export type ActionResult = { recorded?: number };

export async function runAction(
  db: AnyDb,
  reviewer: Reviewer,
  action: ReviewerAction,
): Promise<ActionResult> {
  switch (action.action) {
    case "decideEndorsement":
      await decideEndorsement(db, {
        id: action.id,
        decision: action.decision,
        reviewer: reviewer.name,
        reason: action.reason,
        verifiedHow: action.verifiedHow,
      });
      return {};
    case "setRoadmap": {
      const patch: StatusPatch = { status: action.status };
      if (action.progress !== undefined) patch.progress = action.progress;
      if (action.date !== undefined) patch.date = action.date;
      await setStatus(db, action.key, patch, reviewer.name);
      return {};
    }
    case "setMpPosition":
      await setPosition(db, {
        mpId: action.mpId,
        position: action.position,
        date: action.date,
        sourceUrl: action.sourceUrl,
        note: action.note,
        recordedBy: reviewer.name,
      });
      return {};
    case "recordLetter":
      return {
        recorded: await recordLetter(db, action.mpIds, action.date, reviewer.name),
      };
  }
}
