import { createServiceRoleClient } from "@/utils/supabase/service-role";
import {
  RATE_LIMIT_RULES,
  isRateLimitEnabled,
  type RateLimitEndpoint,
} from "@/config/rate-limit";

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; limitType: "minute" | "day"; retryAfterSeconds: number };

function minuteWindowStart(now: Date): Date {
  return new Date(Math.floor(now.getTime() / 60000) * 60000);
}

function dayWindowStart(now: Date): Date {
  const d = new Date(now);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/**
 * Check and increment per-user rate limit for a generation endpoint.
 *
 * Uses a fixed-window counter stored in Supabase (survives serverless
 * restarts, unlike in-process memory). Atomic-ish via a security-definer
 * RPC; slight over-counting under high concurrency is acceptable for
 * a rate limiter.
 */
export async function checkRateLimit(
  endpoint: RateLimitEndpoint,
  userId: string,
): Promise<RateLimitResult> {
  if (!isRateLimitEnabled()) {
    return { allowed: true };
  }

  const rule = RATE_LIMIT_RULES[endpoint];
  const now = new Date();
  const supabase = createServiceRoleClient();

  const { data, error } = await supabase.rpc(
    "check_and_increment_rate_limit",
    {
      p_user_id: userId,
      p_endpoint: endpoint,
      p_minute_window: minuteWindowStart(now).toISOString(),
      p_day_window: dayWindowStart(now).toISOString(),
      p_minute_limit: rule.perMinute,
      p_day_limit: rule.perDay,
    },
  );

  if (error) {
    // Fail open on limiter errors so normal use is never blocked.
    return { allowed: true };
  }

  const result = data as { allowed?: boolean; limit_type?: string } | null;

  if (result?.allowed === false) {
    const limitType = result.limit_type === "day" ? "day" : "minute";
    return {
      allowed: false,
      limitType,
      retryAfterSeconds: limitType === "day" ? 86400 : 60,
    };
  }

  return { allowed: true };
}
