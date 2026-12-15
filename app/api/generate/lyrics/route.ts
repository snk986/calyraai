import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";
import { generateLyricsPreview } from "@/lib/song/lyrics-generation";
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
  userInput: z.string().trim().min(10).max(2000),
  locale: z.string().trim().optional(),
  currentLyrics: z.string().trim().max(8000).optional(),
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

    const rateLimit = await checkRateLimit("lyrics", user.id);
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

    logInfo("song_generate_start", {
      request_id: requestId,
      user_id: user.id,
      stage: "lyrics",
      status: "started",
      ...client,
    });

    // Content moderation: scan user text before any model call. Fail closed.
    if (isModerationEnabled()) {
      const userTextForScan = [body.data.userInput, body.data.currentLyrics]
        .filter(Boolean)
        .join("\n");

      const inputDecision = await moderateText({
        userId: user.id,
        endpoint: "/api/generate/lyrics",
        stage: "input",
        prompt: userTextForScan,
        locale: body.data.locale ?? "en",
      });

      if (!inputDecision.allowed) {
        const refusal = refusalFor(inputDecision);
        logInfo("generation_moderation_blocked", {
          request_id: requestId,
          user_id: user.id,
          stage: "lyrics",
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

    const preview = await generateLyricsPreview({
      userInput: body.data.userInput,
      locale: body.data.locale,
      previousLyrics: body.data.currentLyrics,
    });

    if (preview.flagged) {
      return NextResponse.json(
        { error: "Content flagged", reason: preview.reason },
        { status: 400 },
      );
    }

    // Output moderation: scan generated lyrics before returning them.
    if (isModerationEnabled()) {
      const outputDecision = await moderateText({
        userId: user.id,
        endpoint: "/api/generate/lyrics",
        stage: "output",
        prompt: preview.lyrics,
        locale: body.data.locale ?? "en",
      });

      if (!outputDecision.allowed) {
        const refusal = refusalFor(outputDecision);
        logInfo("generation_moderation_blocked", {
          request_id: requestId,
          user_id: user.id,
          stage: "lyrics",
          moderation_stage: "output",
          moderation_action: outputDecision.action,
          moderation_reason_code: outputDecision.reasonCode,
          ...client,
        });
        return NextResponse.json(
          {
            error: refusal.message,
            code: refusal.code,
            moderation_request_id: outputDecision.requestId,
          },
          { status: refusal.status },
        );
      }
    }

    logInfo("song_generate_success", {
      request_id: requestId,
      user_id: user.id,
      stage: "lyrics",
      status: "succeeded",
      duration_ms: elapsedMs(requestStart),
      ...client,
    });

    return NextResponse.json({
      request_id: requestId,
      title: preview.title,
      lyrics: preview.lyrics,
      style_key: preview.style.key,
      style_params: preview.style.params,
      style_tags: preview.style.tags,
      style_prompt: preview.style.prompt,
      vocal_casting: preview.vocalCasting,
      generation_notes: preview.generationNotes,
      lyrics_regen_count: 1,
    });
  } catch (error) {
    const providerError = classifyProviderError(error);
    const eventName =
      providerError.error_code === "TIMEOUT"
        ? "song_generate_timeout"
        : "song_generate_failed";
    logError(eventName, {
      request_id: requestId,
      stage: "lyrics",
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
