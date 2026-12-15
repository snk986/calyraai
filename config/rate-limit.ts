export type RateLimitEndpoint = "names" | "lyrics";

export interface RateLimitRule {
  perMinute: number;
  perDay: number;
}

/**
 * Per-user rate limits for generation endpoints.
 * Defaults are intentionally lenient so normal use is unaffected.
 * Adjust these values here to tune limits without touching route code.
 */
export const RATE_LIMIT_RULES: Record<RateLimitEndpoint, RateLimitRule> = {
  names: {
    perMinute: 5,
    perDay: 100,
  },
  lyrics: {
    perMinute: 5,
    perDay: 50,
  },
};

/** Whether server-side rate limiting is enabled. */
export function isRateLimitEnabled(): boolean {
  return process.env.SKIP_RATE_LIMIT !== "true";
}
