import { fal } from "@fal-ai/client";
import {
  buildAnalyzeInputPrompt,
  buildJudgeReportPrompt,
  buildLyricsPrompt,
  buildNamesPrompt,
  type InputAnalysis,
  type JudgeReportPromptInput,
  type LyricsDraft,
} from "./prompts";
import {
  AiProviderError,
  extractJson,
  normalizeJudgeReport,
  normalizeNames,
} from "./shared";
import type { AiProvider, LyricsPromptInput, NamesPromptInput } from "./types";
import type { JudgeReport } from "@/types/judge";

const ENDPOINT_ID = "openrouter/router";
const DEFAULT_MODEL = "openai/gpt-4o-mini";
// Keep well under Vercel function timeout. The fal sync `run` call blocks until
// completion; a hard abort guarantees we never hang a request.
const REQUEST_TIMEOUT_MS = 50_000;

interface FalRouterOutput {
  output?: string;
  error?: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    cost?: number;
  };
}

function getFalConfig() {
  const apiKey = process.env.FAL_API_KEY ?? process.env.FAL_KEY;
  if (!apiKey) {
    throw new AiProviderError("FAL_API_KEY (or FAL_KEY) is not configured");
  }

  const model = process.env.FAL_LLM_MODEL?.trim() || DEFAULT_MODEL;

  return { apiKey, model };
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

/**
 * Run a single synchronous fal openrouter/router request with a hard timeout.
 * Returns the raw output object, or throws AiProviderError on failure.
 */
async function requestFalLlm(
  prompt: string,
  options: { temperature?: number; maxTokens?: number } = {},
): Promise<FalRouterOutput> {
  const { apiKey, model } = getFalConfig();
  fal.config({ credentials: apiKey });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const result = await fal.run(ENDPOINT_ID, {
      input: {
        prompt,
        model,
        temperature: options.temperature ?? 0.8,
        max_tokens: options.maxTokens,
      },
      abortSignal: controller.signal,
    });

    const data = (result.data ?? {}) as FalRouterOutput;

    if (data.error) {
      throw new AiProviderError(`FAL returned error: ${data.error}`);
    }

    return data;
  } catch (error) {
    // `fal.run` failures (network/timeout) hide the cause; surface it alongside
    // any FAL-side error for diagnosability.
    const cause = (error as { cause?: unknown })?.cause;
    const causeDetail =
      cause instanceof Error
        ? `${cause.message}${(cause as { code?: string }).code ? ` (${(cause as { code?: string }).code})` : ""}`
        : cause
          ? String(cause)
          : null;

    const baseMessage = toErrorMessage(error);
    throw new AiProviderError(
      causeDetail
        ? `${baseMessage} [cause: ${causeDetail}]`
        : baseMessage,
    );
  } finally {
    clearTimeout(timer);
  }
}

function extractText(data: FalRouterOutput): string {
  const text = data.output?.trim();
  if (!text) {
    throw new AiProviderError("FAL returned an empty response");
  }
  return text;
}

export const falLlmProvider: AiProvider = {
  async analyzeInput(userInput: string, locale: string): Promise<InputAnalysis> {
    const data = await requestFalLlm(buildAnalyzeInputPrompt(userInput, locale), {
      temperature: 0.2,
    });
    return extractJson<InputAnalysis>(extractText(data), "FAL");
  },

  async generateLyrics(input: LyricsPromptInput): Promise<LyricsDraft> {
    const data = await requestFalLlm(buildLyricsPrompt(input));
    const draft = extractJson<LyricsDraft>(extractText(data), "FAL");

    return {
      title: draft.title.trim(),
      lyrics: draft.lyrics.trim(),
      suno_style_prompt: draft.suno_style_prompt?.trim(),
      style_params: draft.style_params,
      style_tags: draft.style_tags,
      vocal_casting: draft.vocal_casting?.trim(),
      generation_notes: draft.generation_notes?.trim(),
    };
  },

  async generateJudgeReport(
    input: JudgeReportPromptInput,
  ): Promise<JudgeReport> {
    const data = await requestFalLlm(buildJudgeReportPrompt(input), {
      maxTokens: 2600,
      temperature: 0.4,
    });
    const report = extractJson<JudgeReport>(extractText(data), "FAL");

    return normalizeJudgeReport(report);
  },

  async generateNames(input: NamesPromptInput): Promise<string[]> {
    const data = await requestFalLlm(buildNamesPrompt(input), {
      maxTokens: 600,
      temperature: 0.9,
    });
    const parsed = extractJson<{ names?: unknown }>(extractText(data), "FAL");

    return normalizeNames(parsed.names);
  },
};
