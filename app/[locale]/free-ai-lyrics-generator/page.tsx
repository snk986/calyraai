import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { songTemplates } from "@/config/song-templates";
import { defaultLocale, locales, type Locale } from "@/i18n/routing";
import { absoluteLocaleUrl, localizedAlternates } from "@/lib/i18n/urls";
import { buildMarketingMetadata } from "@/lib/seo/metadata";
import { SongTemplateLibrary } from "@/components/song-templates/song-template-library";
import { RelatedTools } from "@/components/seo/related-tools";
import { relatedTools } from "@/config/related-tools";
import { SEO_TOOL_PAGE_PATHS } from "@/config/seo-pages";

interface FreeAiLyricsGeneratorPageProps {
  params: Promise<{ locale: Locale }>;
}

const pagePath = "/free-ai-lyrics-generator";
const pageTitle = "Free Lyrics to Song AI Generator | Turn Lyrics Into Music";
const pageDescription =
  "Choose ready-made lyrics and matched music styles, then turn lyrics into a complete AI song with Calyra AI.";

function localePrefix(locale: Locale) {
  return locale === defaultLocale ? "" : `/${locale}`;
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: FreeAiLyricsGeneratorPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!locales.includes(locale)) {
    return {
      title: pageTitle,
      robots: { index: false, follow: false },
    };
  }

  return buildMarketingMetadata({
    title: pageTitle,
    description: pageDescription,
    url: absoluteLocaleUrl(locale, pagePath),
    locale,
    pageKey: "freeAiLyricsGenerator",
    alternates: {
      canonical: absoluteLocaleUrl(locale, pagePath),
      languages: localizedAlternates(pagePath, "freeAiLyricsGenerator", locale),
    },
  });
}

export default async function FreeAiLyricsGeneratorPage({
  params,
}: FreeAiLyricsGeneratorPageProps) {
  const { locale } = await params;

  if (!locales.includes(locale)) {
    notFound();
  }

  const lyricsToSongPath = `${localePrefix(locale)}/ai-lyrics-to-song`;
  const aiLyricsGeneratorHref = SEO_TOOL_PAGE_PATHS.aiLyricsGenerator;

  const faqs = [
    {
      question: "What is a lyrics template?",
      answer:
        "A lyrics template is a ready-written song lyric with a matched music style. Each template already has verses, a chorus, and a direction, so you can start from a finished idea instead of a blank page.",
    },
    {
      question: "How do I choose a template?",
      answer:
        "Browse by category or search by title, lyric, style, or mood. Pick the one closest to the song you want, then adjust the lyrics and style to match your own message.",
    },
    {
      question: "How do I turn a template into a full song?",
      answer:
        "Open a template and use its generate button to continue into the Lyrics to Song workflow. Calyra AI turns the lyrics into a complete song with vocals and instruments.",
    },
    {
      question: "Can I write my own lyrics instead?",
      answer:
        "Yes. If you already have words or want to write from an idea, use the AI Lyrics Generator to create original lyrics, then turn them into a song.",
    },
  ];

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
    <div className="min-h-screen bg-[#07080b] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <section className="border-b border-white/10 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px),#07080b] bg-[size:56px_56px]">
        <div className="container px-4 py-10 md:px-6 md:py-12">
          <h1 className="max-w-4xl text-4xl font-black leading-none tracking-normal md:text-6xl">
            Free Lyrics to Song AI Generator
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-400 md:text-lg">
            {pageDescription}
          </p>
        </div>
      </section>

      <section className="container px-4 py-8 md:px-6 md:py-10">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-normal text-white md:text-3xl">
            Start from a finished lyric, not a blank page
          </h2>
          <p className="mt-4 text-base leading-8 text-slate-300">
            A lyrics template is a complete song lyric that already has a verse,
            a chorus, and a clear direction, paired with a music style that fits
            it. Instead of trying to invent a full song from nothing, you start
            with words that work and shape them into something yours.
          </p>
          <p className="mt-4 text-base leading-8 text-slate-300">
            Each template in the library below comes with its lyrics and a
            matched style. Browse by category, or search by title, lyric, style,
            or mood to find the one closest to what you want to make.
          </p>
        </div>
      </section>

      <section className="container px-4 pb-8 md:px-6 md:pb-10">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-normal text-white md:text-3xl">
            How to turn a template into a song
          </h2>
          <div className="mt-5 space-y-4 text-base leading-8 text-slate-300">
            <p>
              <strong className="text-white">Pick the right fit.</strong> Choose
              a template whose mood and structure match your idea. The closer
              the starting lyric is to your message, the less you need to
              change.
            </p>
            <p>
              <strong className="text-white">Make the lyrics yours.</strong>{" "}
              Copy the lyrics and edit the lines, names, or details so the song
              says what you want it to say.
            </p>
            <p>
              <strong className="text-white">Turn it into music.</strong> Use
              the template&apos;s generate button to continue into the Lyrics to
              Song workflow, where Calyra AI adds vocals and instruments to
              create a complete track.
            </p>
          </div>
        </div>
      </section>

      <section className="container px-4 py-8 md:px-6 md:py-10">
        <SongTemplateLibrary
          templates={songTemplates}
          lyricsToSongPath={lyricsToSongPath}
        />
      </section>

      <section className="border-t border-white/10 py-12 md:py-16">
        <div className="container px-4 md:px-6">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-3xl font-bold tracking-normal text-white md:text-4xl">
              Free Lyrics to Song FAQ
            </h2>
            <div className="mt-6 grid gap-3">
              {faqs.map((item, index) => (
                <details
                  key={item.question}
                  open={index === 0}
                  className="rounded-lg border border-white/10 bg-white/[0.045] p-5"
                >
                  <summary className="cursor-pointer list-none font-semibold text-white [&::-webkit-details-marker]:hidden">
                    {item.question}
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-slate-400">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
            <p className="mt-6 text-base leading-7 text-slate-300">
              Want to write your own words instead?{" "}
              <Link
                href={aiLyricsGeneratorHref}
                className="font-semibold text-primary underline hover:no-underline"
              >
                Use the AI Lyrics Generator
              </Link>{" "}
              to create original lyrics from a topic, mood, or title.
            </p>
          </div>
        </div>
      </section>

      <RelatedTools
        items={relatedTools.filter((tool) => tool.href !== pagePath)}
        commercialNote="Need to use your songs in commercial projects?"
        commercialHref={SEO_TOOL_PAGE_PATHS.royaltyFreeAiMusicGenerator}
      />
    </div>
  );
}
