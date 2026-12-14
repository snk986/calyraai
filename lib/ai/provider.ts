import { claudeProvider } from "./claude";
import { githubModelsProvider } from "./github-models";
import { falLlmProvider } from "./fal-llm";
import type { AiProvider } from "./types";

type AiProviderName = "claude" | "github" | "fal";

function getProviderName(): AiProviderName {
  const provider = (process.env.AI_PROVIDER ?? "").toLowerCase();

  if (provider === "github" || provider === "claude" || provider === "fal") {
    return provider;
  }

  throw new Error(
    `AI_PROVIDER is not set or unsupported: ${provider || "(empty)"}`,
  );
}

export function getAiProvider(): AiProvider {
  const provider = getProviderName();

  if (provider === "github") {
    return githubModelsProvider;
  }

  if (provider === "fal") {
    return falLlmProvider;
  }

  return claudeProvider;
}

export const analyzeInput: AiProvider["analyzeInput"] = (...args) =>
  getAiProvider().analyzeInput(...args);

export const generateLyrics: AiProvider["generateLyrics"] = (...args) =>
  getAiProvider().generateLyrics(...args);

export const generateJudgeReport: AiProvider["generateJudgeReport"] = (...args) =>
  getAiProvider().generateJudgeReport(...args);

export const generateNames: AiProvider["generateNames"] = (...args) =>
  getAiProvider().generateNames(...args);

export type { AiProvider, LyricsPromptInput } from "./types";
