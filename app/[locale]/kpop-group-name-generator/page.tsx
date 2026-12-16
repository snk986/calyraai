import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NameGeneratorForm } from "@/components/seo/name-generator-form";
import { SeoToolPage } from "@/components/seo/seo-tool-page";
import { SEO_TOOL_PAGE_PATHS } from "@/config/seo-pages";
import { absoluteLocaleUrl, localizedAlternates } from "@/lib/i18n/urls";
import { buildMarketingMetadata } from "@/lib/seo/metadata";
import { locales, type Locale } from "@/i18n/routing";
import { RelatedTools } from "@/components/seo/related-tools";
import { relatedTools } from "@/config/related-tools";

interface KpopGroupNameGeneratorPageProps {
  params: Promise<{ locale: Locale }>;
}

const pageKey = "kpopGroupNameGenerator";
const pagePath = SEO_TOOL_PAGE_PATHS[pageKey];

export async function generateMetadata({
  params,
}: KpopGroupNameGeneratorPageProps): Promise<Metadata> {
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

export default async function KpopGroupNameGeneratorPage({
  params,
}: KpopGroupNameGeneratorPageProps) {
  const { locale } = await params;
  const t = await getTranslations(`seoPages.${pageKey}`);
  const benefitKeys = ["one", "two", "three"] as const;
  const stepKeys = ["one", "two", "three"] as const;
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
      <SeoToolPage
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
        secondaryCta={t("cta.secondary")}
        secondaryHref={SEO_TOOL_PAGE_PATHS.rapNameGenerator}
        form={
          <NameGeneratorForm
            kind="kpop_group"
            labels={{
              theme: t("form.theme"),
              themePlaceholder: t("form.themePlaceholder"),
              genre: t("form.genre"),
              genrePlaceholder: t("form.genrePlaceholder"),
              mood: t("form.mood"),
              moodPlaceholder: t("form.moodPlaceholder"),
              keywords: t("form.keywords"),
              keywordsPlaceholder: t("form.keywordsPlaceholder"),
              submit: t("form.submit"),
              submitting: t("form.submitting"),
              signInTitle: t("form.signInTitle"),
              signInDescription: t("form.signInDescription"),
              signInCta: t("form.signInCta"),
              errorFallback: t("form.errorFallback"),
              rateLimited: t("form.rateLimited"),
              resultEyebrow: t("form.resultEyebrow"),
              maxLengthHint: t("form.maxLengthHint"),
            }}
          />
        }
        benefitsTitle={t("benefits.title")}
        benefitsDescription={t("benefits.description")}
        benefits={benefitKeys.map((key) => ({
          title: t(`benefits.items.${key}.title`),
          description: t(`benefits.items.${key}.description`),
        }))}
        stepsTitle={t("steps.title")}
        stepsDescription={t("steps.description")}
        steps={stepKeys.map((key) => ({
          title: t(`steps.items.${key}.title`),
          description: t(`steps.items.${key}.description`),
        }))}
        faqTitle={t("faq.title")}
        faqs={faqs}
        relatedTitle={t("related.title")}
        relatedLinks={[
          {
            label: "Rap Name Generator",
            href: SEO_TOOL_PAGE_PATHS.rapNameGenerator,
          },
          {
            label: "AI Song Name Generator",
            href: SEO_TOOL_PAGE_PATHS.aiSongNameGenerator,
          },
          { label: "AI Song Maker", href: SEO_TOOL_PAGE_PATHS.aiSongMaker },
          {
            label: "AI Lyrics Generator",
            href: SEO_TOOL_PAGE_PATHS.aiLyricsGenerator,
          },
        ]}
      />

      <RelatedTools
        variant="light"
        items={relatedTools.filter(
          (tool) =>
            tool.href !== SEO_TOOL_PAGE_PATHS.kpopGroupNameGenerator,
        )}
        commercialNote="Need a full song, not just a name?"
        commercialHref={SEO_TOOL_PAGE_PATHS.royaltyFreeAiMusicGenerator}
      />
    </>
  );
}
