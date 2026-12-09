import crypto from "crypto";
import { createServiceRoleClient } from "@/utils/supabase/service-role";
import type { ModerationVerdict } from "./scan";

export type ModerationStage = "input" | "output";

export interface ModerationLogEntry {
  userId: string | null;
  stage: ModerationStage;
  endpoint: string;
  songId?: string | null;
  verdict: ModerationVerdict;
  prompt: string;
}

export function hashPrompt(prompt: string) {
  return crypto.createHash("sha256").update(prompt, "utf8").digest("hex");
}

export function normalizeAction(action: ModerationVerdict["action"]) {
  // Map the SDK "allow" | "review" | "block" plus our synthetic
  // "service_degraded" to the moderation_logs.action enum.
  return action;
}

/**
 * Persist a moderation verdict to moderation_logs.
 *
 * Returns true on success, false on failure. It does NOT throw — instead it
 * reports the outcome so the caller can fail closed (refuse generation) when
 * the audit record cannot be written, since every generation MUST leave a
 * moderation record.
 */
export async function logModeration(entry: ModerationLogEntry): Promise<boolean> {
  try {
    const supabase = createServiceRoleClient();
    const { error } = await supabase.from("moderation_logs").insert({
      user_id: entry.userId,
      stage: entry.stage,
      endpoint: entry.endpoint,
      song_id: entry.songId ?? null,
      waffo_request_id: entry.verdict.requestId || null,
      action: entry.verdict.action,
      reason_code: entry.verdict.reasonCode || null,
      matched_categories: entry.verdict.matchedCategories ?? [],
      prompt_hash: hashPrompt(entry.prompt),
      prompt_length: entry.prompt.length,
    });

    if (error) {
      console.error("Failed to write moderation log:", error.message);
      return false;
    }

    return true;
  } catch (error) {
    console.error(
      "Failed to write moderation log:",
      error instanceof Error ? error.message : String(error),
    );
    return false;
  }
}
