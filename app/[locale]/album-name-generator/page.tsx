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
import { Disc3 } from "lucide-react";

interface AlbumNameGeneratorPageProps {
  params: Promise<{ locale: Locale }>;
}

const pageKey = "albumNameGenerator";
const pagePath = SEO_TOOL_PAGE_PATHS[pageKey];

export async function generateMetadata({
  params,
}: AlbumNameGeneratorPageProps): Promise<Metadata> {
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

export default async function AlbumNameGeneratorPage({
  params,
}: AlbumNameGeneratorPageProps) {
  const { locale } = await params;
  const t = await getTranslations(`seoPages.${pageKey}`);
  const songNameHref = SEO_TOOL_PAGE_PATHS.aiSongNameGenerator;
  const benefitKeys = ["one", "two", "three"] as const;
  const stepKeys = ["one", "two", "three"] as const;
  const faqKeys = ["one", "two", "three", "four", "five", "six"] as const;
  const exampleKeys = ["one", "two", "three", "four", "five"] as const;
  const faqs = faqKeys.map((key) => ({
    question: t(`faq.${key}.question`),
    answer: t(`faq.${key}.answer`),
  }));

  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: t("hero.title"),
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web",
    url: absoluteLocaleUrl(locale, pagePath),
    description: t("seo.description"),
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <SeoToolPage
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
        secondaryCta={t("cta.secondary")}
        secondaryHref={songNameHref}
        form={
          <NameGeneratorForm
            kind="album"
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
          { label: "AI Song Name Generator", href: songNameHref },
          {
            label: "AI Text to Song",
            href: SEO_TOOL_PAGE_PATHS.aiTextToSong,
          },
          {
            label: "AI Lyrics to Song",
            href: SEO_TOOL_PAGE_PATHS.aiLyricsToSong,
          },
          { label: "AI Song Maker", href: SEO_TOOL_PAGE_PATHS.aiSongMaker },
          {
            label: "AI Lyrics Generator",
            href: SEO_TOOL_PAGE_PATHS.aiLyricsGenerator,
          },
        ]}
      />

      {/* Example section hidden until real album-name results are provided.
          Restore by removing the `false &&` guard below. */}
      {false && (
        <section className="border-t py-12 md:py-16">
          <div className="container px-4 md:px-6">
            <div className="flex items-center gap-2">
              <Disc3 className="h-5 w-5 text-primary" />
              <h2 className="text-3xl font-bold tracking-normal md:text-4xl">
                {t("examples.title")}
              </h2>
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground md:text-base">
              {t("examples.subtitle")}
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {exampleKeys.map((key) => (
                <div
                  key={key}
                  className="rounded-lg border bg-card p-4 text-center shadow-sm"
                >
                  <span className="text-base font-semibold">
                    {t(`examples.items.${key}`)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <RelatedTools
        variant="light"
        items={relatedTools.filter(
          (tool) => tool.href !== SEO_TOOL_PAGE_PATHS.aiLyricsGenerator,
        )}
        commercialNote="Need a full song, not just a name?"
        commercialHref={SEO_TOOL_PAGE_PATHS.royaltyFreeAiMusicGenerator}
      />
    </>
  );
}
