import {
  ScanAction,
  ScanSemanticMode,
  WaffoPancake,
  type ScanResult,
} from "@waffo/pancake-ts";

type ScanLocale = "ja" | "en" | "zh";

function getWaffoConfig() {
  const merchantId = process.env.WAFFO_MERCHANT_ID;
  const privateKey = process.env.WAFFO_PRIVATE_KEY;

  if (!merchantId) {
    throw new Error("WAFFO_MERCHANT_ID is not configured");
  }

  if (!privateKey || privateKey === "YOUR_PRIVATE_KEY") {
    throw new Error("WAFFO_PRIVATE_KEY is not configured");
  }

  return { merchantId, privateKey };
}

export function isWaffoConfigured() {
  const merchantId = process.env.WAFFO_MERCHANT_ID;
  const privateKey = process.env.WAFFO_PRIVATE_KEY;
  return Boolean(
    merchantId && privateKey && privateKey !== "YOUR_PRIVATE_KEY",
  );
}

/**
 * Whether moderation is enabled. Defaults to ON (fail closed).
 *
 * `MODERATION_ENABLED=false` is a local-development escape hatch ONLY. In
 * production (NODE_ENV === "production") the switch is ignored and moderation
 * is always on, so a misconfigured env var can never silently disable safety
 * checks in production.
 */
export function isModerationEnabled() {
  if (process.env.NODE_ENV === "production") {
    return true;
  }
  return process.env.MODERATION_ENABLED !== "false";
}

/**
 * Map an app locale (en/es/pt/ja/ko/...) to a Waffo scan locale (ja/en/zh).
 * Waffo only supports ja/en/zh; everything else falls back to "en".
 */
export function toScanLocale(locale?: string | null): ScanLocale {
  if (locale === "ja") return "ja";
  if (locale === "zh" || locale === "zh-CN" || locale === "zh-TW") return "zh";
  return "en";
}

export interface ModerationVerdict {
  action: ScanAction | "service_degraded" | "failed";
  reasonCode: string;
  matchedCategories: string[];
  requestId: string;
  semanticStatus: string;
}

const SCAN_TIMEOUT_MS = 4_000;
const TOTAL_BUDGET_MS = 8_000;
const MAX_RETRY_AFTER_MS = 3_000;
const MAX_ATTEMPTS = 3;

/**
 * Call Waffo Prompt Sift scanPrompt with retries and fail-closed semantics.
 *
 * - allow -> pass
 * - block / review -> return the verdict (caller refuses generation)
 * - service_degraded -> fail closed (refuse generation)
 * - 429 -> retry honoring Retry-After (clamped)
 * - 5xx -> exponential backoff
 * - transport error / timeout / non-JSON -> fail closed (throw)
 *
 * The whole operation (all attempts + backoff) is bounded by TOTAL_BUDGET_MS,
 * well under the platform function timeout, so a slow or retry-heavy scan can
 * never hang a request. Each individual fetch is bounded by SCAN_TIMEOUT_MS.
 *
 * The SDK does not expose the Retry-After header, so we use a custom fetch
 * wrapper that captures it per-call.
 */
export async function scanPrompt(
  prompt: string,
  locale: string,
): Promise<ModerationVerdict> {
  if (!isWaffoConfigured()) {
    // Fail closed: no credentials means we cannot verify content, so we must
    // not generate.
    throw new Error(
      "Waffo content-safety scan unavailable: WAFFO_MERCHANT_ID / WAFFO_PRIVATE_KEY not configured",
    );
  }

  const { merchantId, privateKey } = getWaffoConfig();
  const scanLocale = toScanLocale(locale);

  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastRetryAfterMs: number | null = null;

  const fetchWithRetryAfter: typeof fetch = async (input, init) => {
    const res = await fetch(input, init);
    const retryAfter = res.headers.get("retry-after");
    if (retryAfter) {
      const seconds = Number.parseInt(retryAfter, 10);
      if (Number.isFinite(seconds) && seconds >= 0) {
        lastRetryAfterMs = Math.min(seconds * 1000, MAX_RETRY_AFTER_MS);
      }
    }
    return res;
  };

  const client = new WaffoPancake({
    merchantId,
    privateKey,
    fetch: fetchWithRetryAfter,
  });

  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const remainingBudgetMs = deadline - Date.now();
    if (remainingBudgetMs <= 0) {
      break;
    }

    lastRetryAfterMs = null;

    try {
      const result = (await Promise.race([
        client.contentSafety.scanPrompt({
          prompt,
          locale: scanLocale,
          semantic: ScanSemanticMode.Enforce,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("scan timeout")),
            Math.min(SCAN_TIMEOUT_MS, remainingBudgetMs),
          ),
        ),
      ])) as ScanResult;

      return normalizeVerdict(result);
    } catch (error) {
      lastError = error;
      const status = extractStatus(error);

      // 429 -> honor Retry-After (clamped to MAX_RETRY_AFTER_MS)
      if (status === 429) {
        const delay = Math.min(
          lastRetryAfterMs ?? 1000,
          deadline - Date.now(),
        );
        if (attempt < MAX_ATTEMPTS - 1 && delay > 0) {
          await sleep(delay);
          continue;
        }
      }

      // 5xx -> exponential backoff (bounded by remaining budget)
      if (status !== null && status >= 500 && status < 600) {
        if (attempt < MAX_ATTEMPTS - 1) {
          const delay = Math.min(
            exponentialBackoffMs(attempt),
            deadline - Date.now(),
          );
          if (delay > 0) {
            await sleep(delay);
            continue;
          }
        }
      }

      // transport error / timeout / non-retryable / budget exhausted -> fail closed
      break;
    }
  }

  throw new Error(
    `Waffo content-safety scan failed: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  );
}

function normalizeVerdict(result: ScanResult): ModerationVerdict {
  // Waffo reports "service degraded" as a reasonCode (action stays review/block
  // in that case). Surface it as a distinct action so callers can give a
  // "try again later" message and refuse generation.
  const action =
    result.reasonCode === "service_degraded"
      ? "service_degraded"
      : result.action;

  return {
    action,
    reasonCode: result.reasonCode,
    matchedCategories: result.matchedCategories ?? [],
    requestId: result.requestId,
    semanticStatus: result.semanticStatus,
  };
}

function extractStatus(error: unknown): number | null {
  const status = (error as { status?: unknown })?.status;
  return typeof status === "number" ? status : null;
}

function exponentialBackoffMs(attempt: number) {
  return Math.min(1000 * 2 ** attempt, 8000);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
