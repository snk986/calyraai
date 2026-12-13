import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  Clapperboard,
  Gamepad2,
  Headphones,
  Megaphone,
  Mic2,
  Music2,
  Podcast,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { SEO_TOOL_PAGE_PATHS } from "@/config/seo-pages";
import { locales, type Locale } from "@/i18n/routing";
import { absoluteLocaleUrl, localizedAlternates } from "@/lib/i18n/urls";
import { buildMarketingMetadata } from "@/lib/seo/metadata";
import { RelatedTools } from "@/components/seo/related-tools";
import { relatedTools } from "@/config/related-tools";

interface RoyaltyFreeAiMusicGeneratorPageProps {
  params: Promise<{ locale: Locale }>;
}

const pageKey = "royaltyFreeAiMusicGenerator";
const pagePath = SEO_TOOL_PAGE_PATHS.royaltyFreeAiMusicGenerator;

const heroUseCaseIcons = {
  youtube: Video,
  tiktok: Clapperboard,
  podcasts: Podcast,
  games: Gamepad2,
  ads: Megaphone,
  social: Sparkles,
} as const;

const useCaseIcons = {
  youtube: Video,
  tiktok: Clapperboard,
  podcasts: Podcast,
  games: Gamepad2,
  ads: Megaphone,
  social: Music2,
} as const;

const toolIcons = {
  songMaker: Sparkles,
  textToSong: Mic2,
  lyricsToSong: Headphones,
} as const;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: RoyaltyFreeAiMusicGeneratorPageProps): Promise<Metadata> {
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

export default async function RoyaltyFreeAiMusicGeneratorPage({
  params,
}: RoyaltyFreeAiMusicGeneratorPageProps) {
  const { locale } = await params;
  const t = await getTranslations(`seoPages.${pageKey}`);
  const songMakerHref = SEO_TOOL_PAGE_PATHS.aiSongMaker;
  const textToSongHref = SEO_TOOL_PAGE_PATHS.aiTextToSong;
  const lyricsToSongHref = SEO_TOOL_PAGE_PATHS.aiLyricsToSong;
  const pricingHref = "/pricing";
  const termsHref = "/terms";

  const heroUseCaseKeys = [
    "youtube",
    "tiktok",
    "podcasts",
    "games",
    "ads",
    "social",
  ] as const;
  const useCaseKeys = [
    "youtube",
    "tiktok",
    "podcasts",
    "games",
    "ads",
    "social",
  ] as const;
  const toolKeys = ["songMaker", "textToSong", "lyricsToSong"] as const;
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

  const toolHrefs = [songMakerHref, textToSongHref, lyricsToSongHref];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="min-h-screen bg-[#07080b] text-white">
        <section className="border-b border-white/10 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px),#07080b] bg-[size:56px_56px]">
          <div className="container px-4 py-12 md:px-6 md:py-16">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)] lg:items-end">
              <div>
                <p className="text-sm font-semibold uppercase tracking-normal text-primary">
                  {t("hero.eyebrow")}
                </p>
                <h1 className="mt-4 max-w-5xl text-4xl font-black leading-none tracking-normal md:text-6xl">
                  {t("hero.title")}
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-7 text-slate-300 md:text-lg">
                  {t("hero.description")}
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Button asChild size="lg" className="gap-2">
                    <Link href={songMakerHref}>
                      {t("hero.ctaPrimary")}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link href={pricingHref}>{t("hero.ctaSecondary")}</Link>
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {heroUseCaseKeys.map((key) => {
                  const Icon = heroUseCaseIcons[key];
                  const title = t(`hero.useCases.${key}`);

                  return (
                    <div
                      key={title}
                      className="rounded-lg border border-white/10 bg-white/[0.045] p-4"
                    >
                      <Icon className="h-5 w-5 text-primary" />
                      <p className="mt-3 text-sm font-semibold">
                        {title}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 py-12 md:py-16">
          <div className="container grid gap-6 px-4 md:px-6 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-normal text-primary">
                {t("creatorContext.eyebrow")}
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-normal md:text-4xl">
                {t("creatorContext.title")}
              </h2>
            </div>
            <div className="space-y-4 text-base leading-8 text-slate-300">
              <p>{t("creatorContext.body1")}</p>
              <p>{t("creatorContext.body2")}</p>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16">
          <div className="container px-4 md:px-6">
            <div className="max-w-3xl">
              <h2 className="text-3xl font-bold tracking-normal md:text-4xl">
                {t("whereToUse.title")}
              </h2>
            </div>
            <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {useCaseKeys.map((key) => {
                const Icon = useCaseIcons[key];
                const itemTitle = t(`whereToUse.items.${key}.title`);
                const itemDescription = t(
                  `whereToUse.items.${key}.description`,
                );

                return (
                  <article
                    key={itemTitle}
                    className="rounded-lg border border-white/10 bg-white/[0.045] p-6"
                  >
                    <Icon className="h-5 w-5 text-primary" />
                    <h3 className="mt-4 text-lg font-semibold tracking-normal">
                      {itemTitle}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-slate-400">
                      {itemDescription}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-white/10 bg-white/[0.025] py-12 md:py-16">
          <div className="container grid gap-6 px-4 md:px-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06]">
              <BadgeCheck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-3xl font-bold tracking-normal md:text-4xl">
                {t("whatRoyaltyFreeMeans.title")}
              </h2>
              <p className="mt-4 text-base leading-8 text-slate-300">
                {t("whatRoyaltyFreeMeans.body1")}
              </p>
              <p className="mt-4 text-base leading-8 text-slate-300">
                {t("whatRoyaltyFreeMeans.body2Prefix")}{" "}
                <Link href={pricingHref} className="text-primary underline">
                  {t("whatRoyaltyFreeMeans.body2Plans")}
                </Link>{" "}
                {t("whatRoyaltyFreeMeans.body2Middle")}{" "}
                <Link href={termsHref} className="text-primary underline">
                  {t("whatRoyaltyFreeMeans.body2Terms")}
                </Link>
                {t("whatRoyaltyFreeMeans.body2Suffix")}
              </p>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16">
          <div className="container px-4 md:px-6">
            <div className="max-w-3xl">
              <h2 className="text-3xl font-bold tracking-normal md:text-4xl">
                {t("howCalyraHelps.title")}
              </h2>
              <p className="mt-4 text-base leading-8 text-slate-300">
                {t("howCalyraHelps.body")}
              </p>
            </div>
            <div className="mt-7 grid gap-4 md:grid-cols-3">
              {toolKeys.map((key, index) => {
                const Icon = toolIcons[key];
                const itemTitle = t(`tools.${key}.title`);

                return (
                  <Link
                    key={itemTitle}
                    href={toolHrefs[index]}
                    className="rounded-lg border border-white/10 bg-white/[0.045] p-6 transition-colors hover:border-primary/50 hover:bg-white/[0.07]"
                  >
                    <Icon className="h-5 w-5 text-primary" />
                    <h3 className="mt-4 text-lg font-semibold tracking-normal">
                      {itemTitle}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-slate-400">
                      {t(`tools.${key}.description`)}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">
                      {t("howCalyraHelps.openTool")}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-white/10 bg-white/[0.025] py-12 md:py-16">
          <div className="container px-4 md:px-6">
            <div className="mx-auto max-w-4xl rounded-lg border border-white/10 bg-[#0f1117] p-6 md:p-8">
              <ShieldCheck className="h-6 w-6 text-primary" />
              <h2 className="mt-4 text-3xl font-bold tracking-normal md:text-4xl">
                {t("commercial.title")}
              </h2>
              <p className="mt-4 text-base leading-8 text-slate-300">
                {t("commercial.body")}
              </p>
              <div className="mt-6 rounded-lg border border-white/10 bg-white/[0.045] p-5">
                <h3 className="text-lg font-semibold tracking-normal">
                  {t("commercial.paidTitle")}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">
                  {t("commercial.paidBody")}
                </p>
                <p className="mt-3 text-sm leading-7 text-slate-400">
                  {t("commercial.freeNote")}
                </p>
              </div>
              <Button asChild className="mt-6">
                <Link href={termsHref}>{t("commercial.readTerms")}</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16">
          <div className="container px-4 md:px-6">
            <div className="mx-auto max-w-4xl">
              <h2 className="text-3xl font-bold tracking-normal md:text-4xl">
                {t("faqTitle")}
              </h2>
              <div className="mt-6 grid gap-3">
                {faqs.map((item, index) => (
                  <details
                    key={item.question}
                    open={index === 0}
                    className="rounded-lg border border-white/10 bg-white/[0.045] p-5"
                  >
                    <summary className="cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden">
                      {item.question}
                    </summary>
                    <p className="mt-3 text-sm leading-6 text-slate-400">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-white/10 py-12 md:py-16">
          <div className="container px-4 text-center md:px-6">
            <h2 className="mx-auto max-w-3xl text-3xl font-bold tracking-normal md:text-4xl">
              {t("closing.title")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-300">
              {t("closing.body")}
            </p>
            <Button asChild size="lg" className="mt-8 gap-2">
              <Link href={songMakerHref}>
                {t("closing.cta")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>

        <RelatedTools
          items={relatedTools.filter(
            (tool) => tool.href !== SEO_TOOL_PAGE_PATHS.royaltyFreeAiMusicGenerator,
          )}
        />
      </div>
    </>
  );
}
