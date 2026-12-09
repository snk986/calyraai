import { scanPrompt, isModerationEnabled } from "./scan";
import type { ModerationVerdict } from "./scan";
import { logModeration, type ModerationStage } from "./log";

export type ModerationDecision =
  | { allowed: true; requestId: string }
  | {
      allowed: false;
      action: string;
      reasonCode: string;
      requestId: string;
    };

// Error codes and user-facing messages for moderation refusals. Frontends
// surface `error` directly; `code` lets them branch on the reason.
export const MODERATION_ERROR_CODES = {
  blocked: "MODERATION_BLOCKED",
  review: "MODERATION_REVIEW",
  degraded: "MODERATION_DEGRADED",
  failed: "MODERATION_FAILED",
} as const;

export const MODERATION_MESSAGES = {
  blocked: "Your request was not created because it may violate our content guidelines.",
  review: "Your request needs a quick safety review. Please try again in a moment.",
  degraded: "Our safety service is temporarily unavailable. Please try again later.",
  failed: "We couldn't verify your request right now. Please try again later.",
} as const;

export function refusalFor(
  decision: Extract<ModerationDecision, { allowed: false }>,
) {
  if (decision.action === "block") {
    return {
      code: MODERATION_ERROR_CODES.blocked,
      message: MODERATION_MESSAGES.blocked,
      status: 400,
    };
  }
  if (decision.action === "review") {
    return {
      code: MODERATION_ERROR_CODES.review,
      message: MODERATION_MESSAGES.review,
      status: 400,
    };
  }
  if (decision.action === "failed") {
    return {
      code: MODERATION_ERROR_CODES.failed,
      message: MODERATION_MESSAGES.failed,
      status: 503,
    };
  }
  // service_degraded
  return {
    code: MODERATION_ERROR_CODES.degraded,
    message: MODERATION_MESSAGES.degraded,
    status: 503,
  };
}

export interface ScanInput {
  userId: string | null;
  endpoint: string;
  stage: ModerationStage;
  songId?: string | null;
  prompt: string;
  locale: string;
}

/**
 * Scan user text before generation (or generated text after) and persist the
 * verdict. Always returns a fail-closed decision — it never throws:
 *
 * - allow -> { allowed: true }
 * - block / review -> { allowed: false, action, ... }
 * - service_degraded (Waffo degraded) -> { allowed: false, action: "service_degraded" }
 * - scan error (transport/5xx/429 exhausted/timeout/unconfigured) ->
 *   { allowed: false, action: "failed" }
 *
 * Callers MUST refuse generation whenever `allowed` is false.
 */
export async function moderateText(input: ScanInput): Promise<ModerationDecision> {
  let verdict: ModerationVerdict;

  try {
    verdict = await scanPrompt(input.prompt, input.locale);
  } catch (error) {
    // Fail closed: a scan that cannot complete is treated as a refusal.
    console.error(
      `[moderation] scan failed for ${input.stage} (${input.endpoint}):`,
      error instanceof Error ? error.message : String(error),
    );

    // Persist the failure too, so every generation attempt leaves a record.
    const logged = await logModeration({
      userId: input.userId,
      stage: input.stage,
      endpoint: input.endpoint,
      songId: input.songId,
      verdict: {
        action: "failed",
        reasonCode: "scan_failed",
        matchedCategories: [],
        requestId: "",
        semanticStatus: "",
      },
      prompt: input.prompt,
    });

    if (!logged) {
      console.error(
        `[moderation] audit record also failed to write for ${input.stage} (${input.endpoint}); refusing generation`,
      );
    }

    return {
      allowed: false,
      action: "failed",
      reasonCode: "scan_failed",
      requestId: "",
    };
  }

  const logged = await logModeration({
    userId: input.userId,
    stage: input.stage,
    endpoint: input.endpoint,
    songId: input.songId,
    verdict,
    prompt: input.prompt,
  });

  if (!logged) {
    // Fail closed: without an audit record we must not generate.
    console.error(
      `[moderation] audit record failed to write for ${input.stage} (${input.endpoint}); refusing generation`,
    );
    return {
      allowed: false,
      action: "failed",
      reasonCode: "log_write_failed",
      requestId: verdict.requestId,
    };
  }

  if (verdict.action === "allow") {
    return { allowed: true, requestId: verdict.requestId };
  }

  return {
    allowed: false,
    action: verdict.action,
    reasonCode: verdict.reasonCode,
    requestId: verdict.requestId,
  };
}

export { isModerationEnabled };
export { toScanLocale } from "./scan";
