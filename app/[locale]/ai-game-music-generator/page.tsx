import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Gamepad2 } from "lucide-react";
import { StoryInput } from "@/components/create/story-input";
import { RelatedTools } from "@/components/seo/related-tools";
import { relatedTools } from "@/config/related-tools";
import { SEO_TOOL_PAGE_PATHS } from "@/config/seo-pages";
import { locales, type Locale } from "@/i18n/routing";
import { absoluteLocaleUrl, localizedAlternates } from "@/lib/i18n/urls";
import { buildMarketingMetadata } from "@/lib/seo/metadata";
import { getUserEntitlements } from "@/lib/subscription/entitlements";
import { createClient } from "@/utils/supabase/server";

interface AiGameMusicGeneratorPageProps {
  params: Promise<{ locale: Locale }>;
}

const pageKey = "aiGameMusicGenerator";
const pagePath = SEO_TOOL_PAGE_PATHS[pageKey];

export async function generateMetadata({
  params,
}: AiGameMusicGeneratorPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: `seoPages.${pageKey}.seo`,
  });
  const url = absoluteLocaleUrl(locale, pagePath);

  return buildMarketingMetadata({
    title: t("title"),
    description: t("description"),
    url,
    locale,
    pageKey,
    alternates: {
      canonical: url,
      languages: localizedAlternates(pagePath, pageKey, locale),
    },
  });
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function AiGameMusicGeneratorPage({
  params,
}: AiGameMusicGeneratorPageProps) {
  const { locale } = await params;
  const t = await getTranslations(`seoPages.${pageKey}`);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const entitlements = user ? await getUserEntitlements(user.id) : null;
  const canDownload = entitlements ? entitlements.plan !== "free" : false;

  let initialWorkspaceSongs: Array<{
    id: string;
    title: string;
    user_input: string;
    style_tags: string[] | null;
    status: "generating" | "ready" | "failed" | "expired";
    is_public: boolean;
    cover_url: string | null;
    audio_url: string | null;
    created_at: string;
  }> = [];

  if (user) {
    const { data: songs } = await supabase
      .from("songs")
      .select(
        "id,title,user_input,style_tags,status,is_public,cover_url,audio_url,created_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    initialWorkspaceSongs = (songs ?? []) as typeof initialWorkspaceSongs;
  }

  const stepKeys = ["one", "two", "three"] as const;
  const benefitKeys = ["one", "two", "three"] as const;
  const useCaseKeys = ["one", "two", "three", "four"] as const;
  const faqKeys = ["one", "two", "three", "four", "five", "six"] as const;
  const faqs = faqKeys.map((key) => ({
    question: t(`faq.${key}.question`),
    answer: t(`faq.${key}.answer`),
  }));

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="container px-4 py-8 md:px-6 md:py-12">
        <section className="mx-auto mb-8 max-w-4xl text-center">
          <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-normal text-primary">
            <Gamepad2 className="h-4 w-4" />
            {t("hero.eyebrow")}
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-normal md:text-5xl">
            {t("hero.title")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
            {t("hero.description")}
          </p>
        </section>

        <StoryInput
          canDownload={canDownload}
          initialMode="text"
          initialStyle={t("form.defaultStyle")}
          initialWorkspaceSongs={initialWorkspaceSongs}
        />

        <section className="mx-auto mt-12 max-w-4xl">
          <h2 className="text-3xl font-bold tracking-normal">
            {t("steps.title")}
          </h2>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {stepKeys.map((key, index) => (
              <div key={key} className="rounded-lg border bg-card p-5">
                <div className="text-sm font-bold text-primary">
                  {index + 1}
                </div>
                <h3 className="mt-2 font-semibold">
                  {t(`steps.items.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t(`steps.items.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-12 max-w-4xl">
          <h2 className="text-3xl font-bold tracking-normal">
            {t("useCases.title")}
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {useCaseKeys.map((key) => (
              <div key={key} className="rounded-lg border bg-card p-5">
                <h3 className="font-semibold">
                  {t(`useCases.items.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t(`useCases.items.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-12 max-w-4xl">
          <h2 className="text-3xl font-bold tracking-normal">
            {t("benefits.title")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("benefits.description")}
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {benefitKeys.map((key) => (
              <div key={key} className="rounded-lg border bg-card p-5">
                <h3 className="font-semibold">
                  {t(`benefits.items.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t(`benefits.items.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-12 max-w-4xl">
          <h2 className="text-3xl font-bold tracking-normal">
            {t("faq.title")}
          </h2>
          <div className="mt-6 grid gap-3">
            {faqs.map((item, index) => (
              <details
                key={item.question}
                open={index === 0}
                className="rounded-lg border bg-card p-5"
              >
                <summary className="cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden">
                  {item.question}
                </summary>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <RelatedTools
          variant="light"
          items={relatedTools.filter(
            (tool) => tool.href !== SEO_TOOL_PAGE_PATHS.aiGameMusicGenerator,
          )}
        />
      </div>
    </>
  );
}
