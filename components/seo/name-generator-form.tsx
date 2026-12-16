"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import { useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { defaultLocale, type Locale } from "@/i18n/routing";

interface NameGeneratorFormProps {
  kind: "song" | "album" | "kpop_group" | "rap_name";
  labels: {
    theme: string;
    themePlaceholder: string;
    genre: string;
    genrePlaceholder: string;
    mood: string;
    moodPlaceholder: string;
    keywords: string;
    keywordsPlaceholder: string;
    submit: string;
    submitting: string;
    signInTitle: string;
    signInDescription: string;
    signInCta: string;
    errorFallback: string;
    rateLimited: string;
    resultEyebrow: string;
    maxLengthHint: string;
  };
}

interface NamesResponse {
  names?: string[];
  error?: string;
}

function localePrefix(locale: string) {
  return locale === defaultLocale ? "" : `/${locale}`;
}

export function NameGeneratorForm({ kind, labels }: NameGeneratorFormProps) {
  const locale = useLocale() as Locale;
  const prefix = localePrefix(locale);
  const [theme, setTheme] = useState("");
  const [genre, setGenre] = useState("");
  const [mood, setMood] = useState("");
  const [keywords, setKeywords] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [names, setNames] = useState<string[]>([]);

  const totalLength =
    theme.trim().length +
    genre.trim().length +
    mood.trim().length +
    keywords.trim().length;

  const generate = async () => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setNeedsSignIn(false);
    setError(null);

    try {
      const response = await fetch("/api/generate/names", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, theme, genre, mood, keywords, locale }),
      });
      const data = (await response.json()) as NamesResponse;

      if (response.status === 401) {
        setNeedsSignIn(true);
        return;
      }

      if (response.status === 429) {
        setError(labels.rateLimited);
        return;
      }

      if (!response.ok) {
        throw new Error(data.error ?? labels.errorFallback);
      }

      setNames(data.names ?? []);
    } catch {
      setError(labels.errorFallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void generate();
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.96fr)_40px_minmax(0,1.04fr)] lg:items-stretch">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-5"
        >
          <div>
            <label className="text-sm font-medium text-foreground">
              {labels.theme}
              <textarea
                className="mt-2 min-h-24 w-full resize-y rounded-xl border border-input bg-background px-3 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                placeholder={labels.themePlaceholder}
                value={theme}
                onChange={(event) => setTheme(event.target.value)}
                maxLength={200}
                required
                data-clarity-mask="True"
              />
            </label>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="block text-sm font-medium text-foreground">
              {labels.genre}
              <input
                className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                placeholder={labels.genrePlaceholder}
                value={genre}
                onChange={(event) => setGenre(event.target.value)}
                maxLength={100}
                data-clarity-mask="True"
              />
            </label>
            <label className="block text-sm font-medium text-foreground">
              {labels.mood}
              <input
                className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                placeholder={labels.moodPlaceholder}
                value={mood}
                onChange={(event) => setMood(event.target.value)}
                maxLength={100}
                data-clarity-mask="True"
              />
            </label>
            <label className="block text-sm font-medium text-foreground">
              {labels.keywords}
              <input
                className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                placeholder={labels.keywordsPlaceholder}
                value={keywords}
                onChange={(event) => setKeywords(event.target.value)}
                maxLength={100}
                data-clarity-mask="True"
              />
            </label>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            {labels.maxLengthHint}
          </p>

          {needsSignIn ? (
            <div className="mt-4 rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm">
              <p className="font-medium">{labels.signInTitle}</p>
              <p className="mt-1 text-muted-foreground">
                {labels.signInDescription}
              </p>
              <Button asChild size="sm" className="mt-3">
                <Link href={`${prefix}/sign-in`}>{labels.signInCta}</Link>
              </Button>
            </div>
          ) : null}

          {error ? (
            <p className="mt-3 text-sm text-destructive">{error}</p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            disabled={
              isSubmitting ||
              theme.trim().length < 2 ||
              totalLength > 200
            }
            className="mt-5 w-full gap-2"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {isSubmitting ? labels.submitting : labels.submit}
          </Button>
        </form>

        <div className="hidden items-center justify-center lg:flex">
          <span className="grid h-10 w-10 place-items-center rounded-full border bg-background text-muted-foreground shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
        </div>

        <section className="flex min-h-[320px] flex-col rounded-2xl border border-border bg-card p-4 shadow-sm md:p-5">
          <p className="flex items-center gap-2 border-b pb-4 text-sm font-medium text-primary">
            <Sparkles className="h-4 w-4" />
            {labels.resultEyebrow}
          </p>
          {names.length > 0 ? (
            <ol className="mt-4 flex flex-1 flex-col gap-2">
              {names.map((name, index) => (
                <li
                  key={`${name}-${index}`}
                  className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <span className="font-medium">{name}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 flex flex-1 items-center justify-center text-sm text-muted-foreground">
              {labels.themePlaceholder}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
