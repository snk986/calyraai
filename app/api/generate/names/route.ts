import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";
import { generateNames } from "@/lib/ai/provider";
import {
  classifyProviderError,
  elapsedMs,
  getClientContext,
  getRequestId,
  logError,
  logInfo,
} from "@/lib/observability/log";
import { invalidJsonRequest, validationError } from "@/lib/api/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  moderateText,
  refusalFor,
  isModerationEnabled,
} from "@/lib/moderation";

const requestSchema = z.object({
  kind: z.enum(["song", "album", "kpop_group", "rap_name"]),
  theme: z.string().trim().min(2).max(200),
  genre: z.string().trim().max(100).optional(),
  mood: z.string().trim().max(100).optional(),
  keywords: z.string().trim().max(100).optional(),
  locale: z.string().trim().optional(),
});

function isPreviewRuntime() {
  return process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production";
}

function errorDetail(error: unknown) {
  if (!isPreviewRuntime()) {
    return undefined;
  }

  return error instanceof Error ? error.message : String(error);
}

export async function POST(request: NextRequest) {
  const requestId = getRequestId(request.headers.get("x-request-id"));
  const requestStart = Date.now();
  const client = getClientContext(request.headers.get("user-agent"));

  try {
    const payload = await request.json().catch(() => null);

    if (!payload) {
      return invalidJsonRequest();
    }

    const body = requestSchema.safeParse(payload);

    if (!body.success) {
      return validationError(body.error);
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rateLimit = await checkRateLimit("names", user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Too many requests",
          code: "rate_limited",
          retryAfterSeconds: rateLimit.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        },
      );
    }

    logInfo("name_generate_start", {
      request_id: requestId,
      user_id: user.id,
      kind: body.data.kind,
      status: "started",
      ...client,
    });

    // Content moderation: scan user text before any model call. Fail closed.
    if (isModerationEnabled()) {
      const userTextForScan = [
        body.data.theme,
        body.data.genre,
        body.data.mood,
        body.data.keywords,
      ]
        .filter(Boolean)
        .join("\n");

      const inputDecision = await moderateText({
        userId: user.id,
        endpoint: "/api/generate/names",
        stage: "input",
        prompt: userTextForScan,
        locale: body.data.locale ?? "en",
      });

      if (!inputDecision.allowed) {
        const refusal = refusalFor(inputDecision);
        logInfo("generation_moderation_blocked", {
          request_id: requestId,
          user_id: user.id,
          kind: body.data.kind,
          moderation_stage: "input",
          moderation_action: inputDecision.action,
          moderation_reason_code: inputDecision.reasonCode,
          ...client,
        });
        return NextResponse.json(
          {
            error: refusal.message,
            code: refusal.code,
            moderation_request_id: inputDecision.requestId,
          },
          { status: refusal.status },
        );
      }
    }

    const names = await generateNames({
      kind: body.data.kind,
      theme: body.data.theme,
      genre: body.data.genre,
      mood: body.data.mood,
      keywords: body.data.keywords,
      locale: body.data.locale ?? "en",
    });

    logInfo("name_generate_success", {
      request_id: requestId,
      user_id: user.id,
      kind: body.data.kind,
      count: names.length,
      status: "succeeded",
      duration_ms: elapsedMs(requestStart),
      ...client,
    });

    return NextResponse.json({
      request_id: requestId,
      names,
    });
  } catch (error) {
    const providerError = classifyProviderError(error);
    logError("name_generate_failed", {
      request_id: requestId,
      status: "failed",
      duration_ms: elapsedMs(requestStart),
      error_code: providerError.error_code,
      provider_error_code: providerError.provider_error_code,
      provider_message: providerError.provider_message,
      ...client,
    });
    return NextResponse.json(
      {
        error: "Generation failed",
        detail: errorDetail(error),
      },
      { status: 500 },
    );
  }
}
