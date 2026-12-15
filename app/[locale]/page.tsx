import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Link as LocaleLink } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { HeroGeneratorForm } from "@/components/home/hero-generator-form";
import { OneClickSongTemplates } from "@/components/home/one-click-song-templates";
import {
  MusicGallery,
  type FeaturedGallerySong,
} from "@/components/home/music-gallery";
import { songTemplates } from "@/config/song-templates";
import { HomePricingPreview } from "@/components/home/home-pricing-preview";
import { PricingCtaLink } from "@/components/analytics/pricing-cta-link";
import {
  buildPricingPreviewData,
  type PricingPreviewData,
} from "@/lib/pricing/preview";
import {
  ArrowRight,
  Car,
  Coffee,
  FileText,
  Gamepad2,
  Headphones,
  HelpCircle,
  Mic2,
  Music2,
  PenLine,
  Play,
  Radio,
  Snowflake,
  Sparkles,
  Star,
  Youtube,
  Zap,
} from "lucide-react";
import { absoluteLocaleUrl, localizedAlternates } from "@/lib/i18n/urls";
import { defaultLocale, locales, type Locale } from "@/i18n/routing";
import { buildMarketingMetadata } from "@/lib/seo/metadata";
import { createServiceRoleClient } from "@/utils/supabase/service-role";
import { RelatedTools } from "@/components/seo/related-tools";
import { relatedTools } from "@/config/related-tools";
import { TOOL_DIRECTORY_GROUPS } from "@/config/tools-directory";
import { baseUrl } from "@/lib/i18n/urls";

interface HomePageProps {
  params: Promise<{ locale: Locale }>;
}

type FeaturedSongRow = {
  id: string;
  title: string;
  audio_url: string | null;
  cover_url: string | null;
  play_count: number | null;
  like_count: number | null;
  style_tags: string[] | null;
  is_featured: boolean | null;
  featured_active: boolean | null;
  featured_badge: string | null;
  total_score: number | null;
};

async function getFeaturedGallerySongs(): Promise<FeaturedGallerySong[]> {
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("songs")
    .select(
      "id,title,audio_url,cover_url,play_count,like_count,style_tags,is_featured,featured_active,featured_badge,total_score",
    )
    .eq("is_public", true)
    .eq("status", "ready")
    .not("audio_url", "is", null)
    .not("cover_url", "is", null)
    .or("is_featured.eq.true,total_score.gte.80")
    .order("featured_rank", { ascending: true })
    .order("featured_at", { ascending: false })
    .order("total_score", { ascending: false })
    .limit(20);

  if (error) {
    console.error("Featured gallery query error:", error);
    return [];
  }

  return ((data ?? []) as FeaturedSongRow[])
    .filter(
      (song) =>
        song.audio_url &&
        song.cover_url &&
        ((song.is_featured && song.featured_active !== false) ||
          (song.total_score ?? 0) >= 80),
    )
    .slice(0, 10)
    .map((song) => ({
      id: song.id,
      title: song.title,
      badge: song.featured_badge ?? song.style_tags?.[0] ?? null,
      audioUrl: song.audio_url!,
      coverUrl: song.cover_url!,
      playCount: song.play_count ?? 0,
      likeCount: song.like_count ?? 0,
    }));
}

type PricingTranslate = (key: string) => string;

function buildHomePricingData(t: PricingTranslate): PricingPreviewData {
  return buildPricingPreviewData(
    {
      basic: [
        t("pricingPreview.features.download"),
        t("pricingPreview.features.commercial"),
        t("pricingPreview.features.storage"),
      ],
      pro: [
        t("pricingPreview.features.download"),
        t("pricingPreview.features.commercial"),
        t("pricingPreview.features.storage"),
        t("pricingPreview.features.priority"),
      ],
      free: [
        t("pricingPreview.features.freeSongs"),
        t("pricingPreview.features.freeLyrics"),
        t("pricingPreview.features.freeStorage"),
      ],
    },
    {
      free: t("pricingPreview.plans.free.title"),
      basic: t("pricingPreview.plans.basic.title"),
      pro: t("pricingPreview.plans.pro.title"),
    },
  );
}

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home.seo" });
  const url = absoluteLocaleUrl(locale);

  return buildMarketingMetadata({
    title: t("title"),
    description: t("description"),
    url,
    locale,
    pageKey: "home",
    alternates: {
      canonical: url,
      languages: localizedAlternates("", "home", locale),
    },
  });
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function Home({ params }: HomePageProps) {
  const { locale } = await params;
  const t = await getTranslations("home");
  const gallerySongs = await getFeaturedGallerySongs();
  const textToSongPath =
    locale === defaultLocale
      ? "/ai-text-to-song"
      : `/${locale}/ai-text-to-song`;
  const lyricsToSongPath =
    locale === defaultLocale
      ? "/ai-lyrics-to-song"
      : `/${locale}/ai-lyrics-to-song`;
  const signInPath =
    locale === defaultLocale ? "/sign-in" : `/${locale}/sign-in`;
  const pricingPath =
    locale === defaultLocale ? "/pricing" : `/${locale}/pricing`;
  const songMakerPath =
    locale === defaultLocale ? "/ai-song-maker" : `/${locale}/ai-song-maker`;
  const aboutPath = locale === defaultLocale ? "/about" : `/${locale}/about`;
  const termsPath = locale === defaultLocale ? "/terms" : `/${locale}/terms`;
  const freeLyricsGeneratorPath = "/free-ai-lyrics-generator";
  const heroText = (key: string, fallback: string) =>
    t.has(`hero.${key}`) ? t(`hero.${key}`) : fallback;

  const styleCards = [
    {
      icon: Mic2,
      title: t("styles.rap.title"),
      description: t("styles.rap.description"),
      href: "/ai-song-maker",
    },
    {
      icon: Sparkles,
      title: t("styles.songMaker.title"),
      description: t("styles.songMaker.description"),
      href: "/ai-song-maker",
    },
    {
      icon: PenLine,
      title: t("styles.lyrics.title"),
      description: t("styles.lyrics.description"),
      href: "/ai-lyrics-to-song",
    },
    {
      icon: FileText,
      title: t("styles.text.title"),
      description: t("styles.text.description"),
      href: "/ai-text-to-song",
    },
    {
      icon: Car,
      title: t("styles.phonk.title"),
      description: t("styles.phonk.description"),
      href: "/ai-song-maker",
    },
    {
      icon: Coffee,
      title: t("styles.lofi.title"),
      description: t("styles.lofi.description"),
      href: "/ai-song-maker",
    },
    {
      icon: Zap,
      title: t("styles.edm.title"),
      description: t("styles.edm.description"),
      href: "/ai-song-maker",
    },
    {
      icon: Star,
      title: t("styles.anime.title"),
      description: t("styles.anime.description"),
      href: "/ai-song-maker",
    },
    {
      icon: Snowflake,
      title: t("styles.christmas.title"),
      description: t("styles.christmas.description"),
      href: "/christmas-song-generator",
    },
  ];

  const useCases = [
    { icon: Youtube, label: t("commercial.uses.youtube") },
    { icon: Play, label: t("commercial.uses.tiktok") },
    { icon: Headphones, label: t("commercial.uses.podcast") },
    { icon: Gamepad2, label: t("commercial.uses.games") },
    { icon: Radio, label: t("commercial.uses.ads") },
    { icon: Music2, label: t("commercial.uses.social") },
  ];

  const steps = ["idea", "generate", "download"].map((key, index) => ({
    number: index + 1,
    title: t(`steps.${key}.title`),
    description: t(`steps.${key}.description`),
  }));

  const whyChooseCards = ["start", "direct", "keep"].map((key) => ({
    title: t(`whyChoose.cards.${key}.title`),
    description: t(`whyChoose.cards.${key}.description`),
  }));

  const scenarioCards = ["youtube", "tiktok", "podcast", "games", "ads"].map(
    (key) => ({
      title: t(`scenarios.cards.${key}.title`),
      description: t(`scenarios.cards.${key}.description`),
    }),
  );

  const commercialBullets = ["download", "free", "record", "responsible"].map(
    (key) => t(`commercial.bullets.${key}`),
  );

  const pricingData = buildHomePricingData(t);

  const faqItems = [
    "q1",
    "q2",
    "q3",
    "q4",
    "q5",
    "q6",
    "q7",
    "q8",
    "q9",
    "q10",
    "q11",
    "q12",
    "q13",
    "q14",
    "q15",
    "q16",
    "q17",
  ].map((key) => ({
    question: t(`faq.${key}`),
    answer: t(`faq.${key.replace("q", "a")}`),
  }));

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Calyra AI",
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web",
    url: absoluteLocaleUrl(locale),
    description: t("seo.description"),
    offers: {
      "@type": "Offer",
      category: "AI music creation",
      price: "0",
      priceCurrency: "USD",
    },
  };
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
  const howToJsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to Create AI Music with Calyra AI",
    description:
      "Complete step-by-step guide to generating original AI music from text prompts or lyrics. Create professional-quality songs in under 2 minutes with no music production experience required.",
    totalTime: "PT2M",
    estimatedCost: {
      "@type": "MonetaryAmount",
      currency: "USD",
      value: "0",
    },
    supply: [
      {
        "@type": "HowToSupply",
        name: "Free Calyra AI account",
      },
    ],
    tool: [
      {
        "@type": "HowToTool",
        name: "Web browser",
      },
    ],
    step: [
      {
        "@type": "HowToStep",
        name: "Choose your input mode",
        text: "Start by selecting your preferred creation method. Choose 'Text to Song' if you want AI to generate both lyrics and music from a simple description or story. Select 'Lyrics to Song' if you already have written lyrics and want to turn them into a complete song with vocals and instruments. Both modes are free to try and require no music theory knowledge.",
        url: absoluteLocaleUrl(locale, "/"),
      },
      {
        "@type": "HowToStep",
        name: "Write your prompt or paste lyrics",
        text: "For Text to Song mode, describe the mood, theme, and context of your music. Include details like the emotional tone (happy, melancholic, energetic), the story or message, and where you plan to use the song (YouTube video, podcast intro, personal gift). For Lyrics to Song mode, paste your complete lyrics in the text box. The more specific your input, the better the AI can match your creative vision.",
        url: absoluteLocaleUrl(locale, "/"),
      },
      {
        "@type": "HowToStep",
        name: "Add style direction",
        text: "Customize the musical style by specifying genre (pop, rock, lo-fi, EDM), instrumentation (acoustic guitar, electronic synth, orchestral), tempo (upbeat, slow, medium), and vocal characteristics (male, female, energetic, soft). You can also add tags for specific moods or reference artists. These style inputs help the AI generate music that perfectly matches your creative direction.",
        url: absoluteLocaleUrl(locale, "/"),
      },
      {
        "@type": "HowToStep",
        name: "Generate and download",
        text: "Click the generate button and wait for AI to create your complete song with vocals, instruments, and cover art. Listen to the preview directly in your browser. If you have a paid plan, download the song as an MP3 file for use in your projects. Every new account starts with 300 free credits, enough for 3 complete songs.",
        url: absoluteLocaleUrl(locale, "/"),
      },
    ],
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#050509] text-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
      />

      <section
        id="generate"
        className="relative border-b border-white/10 bg-[radial-gradient(circle_at_18%_-4%,rgba(139,92,246,0.26),transparent_34%),radial-gradient(circle_at_82%_4%,rgba(34,211,238,0.12),transparent_30%),radial-gradient(circle_at_50%_42%,rgba(219,39,119,0.09),transparent_31%),linear-gradient(180deg,#07070b_0%,#050509_46%,#030306_100%)] py-12 md:py-20"
      >
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.65),transparent_70%)]" />
        <div className="container relative px-4 md:px-6">
          <div className="mx-auto max-w-5xl text-center">
            <h1 className="mx-auto max-w-4xl text-5xl font-black leading-none tracking-normal text-white md:text-7xl">
              {t("hero.title")}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
              {t("hero.subtitle")}
            </p>

            <OneClickSongTemplates
              templates={songTemplates.slice(0, 6)}
              lyricsToSongPath={lyricsToSongPath}
              allTemplatesPath={freeLyricsGeneratorPath}
            />

            <HeroGeneratorForm
              textToSongPath={textToSongPath}
              lyricsToSongPath={lyricsToSongPath}
              signInPath={signInPath}
              pricingPath={pricingPath}
              locale={locale}
              modeTextLabel={heroText("modeText", "Text to Song")}
              modeLyricsLabel={heroText("modeLyrics", "Lyrics to Song")}
              promptLabel={t("hero.promptLabel")}
              textPlaceholder={heroText(
                "textPlaceholder",
                "Describe the song you want to create, such as mood, genre, story, vocal, and instruments...",
              )}
              lyricsPlaceholder={heroText(
                "lyricsPlaceholder",
                "Paste your lyrics here and choose a style to turn them into a complete song...",
              )}
              styleLabel={heroText("styleLabel", "Style")}
              stylePlaceholder={heroText(
                "stylePlaceholder",
                "Pop, emotional female vocal, cinematic drums",
              )}
              styleDefault={heroText(
                "styleDefault",
                "Pop, emotional female vocal, cinematic drums",
              )}
              titleLabel={heroText("titleLabel", "Title")}
              titlePlaceholder={heroText("titlePlaceholder", "My AI Song")}
              titleDefault={heroText("titleDefault", "My AI Song")}
              submitLabel={t("hero.primaryCta")}
              styleTags={[
                "Pop",
                "Rap",
                "Rock",
                "EDM",
                "Anime",
                "Lo-fi",
                "Country",
                "Cinematic",
                "Sad",
                "Happy",
                "Female Vocal",
                "Male Vocal",
              ]}
            />

            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              {["vocals", "prompt", "lyrics", "free"].map((key) => (
                <span
                  key={key}
                  className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-2 text-sm text-slate-300"
                >
                  {t(`proof.${key}`)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="gallery" className="bg-[#050509] py-16">
        <div className="container px-4 text-center md:px-6">
          <p className="text-sm font-black uppercase text-violet-300">
            {t("gallery.eyebrow")}
          </p>
          <h2 className="mx-auto mt-3 max-w-4xl text-4xl font-black leading-none tracking-normal md:text-6xl">
            {t("gallery.title")}
          </h2>
          <p className="mx-auto mt-5 max-w-4xl text-base leading-7 text-slate-400 md:text-xl">
            {t("gallery.subtitle")}
          </p>
        </div>
        <MusicGallery songs={gallerySongs} />
      </section>

      <section className="bg-[#050509] py-16">
        <div className="container px-4 md:px-6">
          <div className="grid gap-8 rounded-[36px] border border-white/20 bg-[radial-gradient(circle_at_15%_0%,rgba(139,92,246,0.16),transparent_30%),rgba(255,255,255,0.052)] px-6 py-10 md:px-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-black uppercase text-violet-300">
                {t("publicSong.eyebrow")}
              </p>
              <h2 className="mt-3 text-4xl font-black leading-tight tracking-normal md:text-5xl">
                {t("publicSong.title")}
              </h2>
              <p className="mt-4 max-w-xl leading-8 text-slate-400">
                {t("publicSong.subtitle")}
              </p>
              <ul className="mt-5 max-w-xl space-y-2.5">
                {["lyrics", "cover", "play", "report"].map((key) => (
                  <li
                    key={key}
                    className="flex items-start gap-2.5 text-sm leading-6 text-slate-300"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                    {t(`publicSong.points.${key}`)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col items-start gap-4 lg:items-end">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <span className="text-2xl font-black text-white">
                  {t("publicSong.exampleTitle")}
                </span>
              </div>
              <Button
                asChild
                className="h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-600 px-5 font-black"
              >
                <Link
                  href="/song/a865f561-4821-4029-ac17-403dbbe11484"
                  prefetch={false}
                >
                  {t("publicSong.exampleCta")}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <MarketingSection
        id="styles"
        eyebrow={t("styles.eyebrow")}
        title={t("styles.title")}
        description={t("styles.subtitle")}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {styleCards.map((item) => {
            const Icon = item.icon;
            return (
              <LocaleLink
                key={item.title}
                href={item.href}
                className="group min-h-40 rounded-[26px] border border-white/10 bg-white/[0.055] p-5 transition hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.085]"
              >
                <div className="mb-5 grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-pink-600 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-black tracking-normal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {item.description}
                </p>
              </LocaleLink>
            );
          })}
        </div>
      </MarketingSection>

      <section className="bg-[#050509] py-14">
        <div className="container px-4 md:px-6">
          <div className="mb-8 max-w-3xl">
            <p className="text-sm font-black uppercase text-violet-300">
              {t("whyChoose.eyebrow")}
            </p>
            <h2 className="mt-3 text-4xl font-black leading-tight tracking-normal md:text-5xl">
              {t("whyChoose.title")}
            </h2>
            <p className="mt-4 leading-8 text-slate-400">
              {t("whyChoose.intro")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {whyChooseCards.map((item) => (
              <article
                key={item.title}
                className="rounded-[26px] border border-white/10 bg-white/[0.055] p-6"
              >
                <h3 className="text-xl font-black tracking-normal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-6">
            <Link href={aboutPath} className="text-primary hover:underline">
              {t("whyChoose.linkLabel")}
            </Link>
          </div>
        </div>
      </section>

      <MarketingSection
        eyebrow={t("howItWorks.eyebrow")}
        title={t("howItWorks.title")}
      >
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((step) => (
            <article
              key={step.number}
              className="rounded-[26px] border border-white/10 bg-white/[0.055] p-6"
            >
              <div className="mb-5 grid h-10 w-10 place-items-center rounded-xl bg-white text-base font-black text-black">
                {step.number}
              </div>
              <h3 className="text-xl font-black tracking-normal">
                {step.title}
              </h3>
              <p className="mt-2 leading-7 text-slate-400">
                {step.description}
              </p>
            </article>
          ))}
        </div>
        <div className="mt-6">
          <Link href={songMakerPath} className="text-primary hover:underline">
            Try the AI song maker
          </Link>
        </div>
      </MarketingSection>

      <section className="bg-[#050509] py-14">
        <div className="container px-4 md:px-6">
          <div className="mb-8 max-w-3xl">
            <p className="text-sm font-black uppercase text-violet-300">
              {t("scenarios.eyebrow")}
            </p>
            <h2 className="mt-3 text-4xl font-black leading-tight tracking-normal md:text-5xl">
              {t("scenarios.title")}
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scenarioCards.map((item) => (
              <article
                key={item.title}
                className="rounded-[26px] border border-white/10 bg-white/[0.055] p-6"
              >
                <h3 className="text-xl font-black tracking-normal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-6">
            <Link href={pricingPath} className="text-primary hover:underline">
              {t("scenarios.linkLabel")}
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#050509] py-14">
        <div className="container grid gap-8 rounded-[36px] border border-white/20 bg-[radial-gradient(circle_at_85%_0%,rgba(34,211,238,0.16),transparent_32%),radial-gradient(circle_at_20%_20%,rgba(139,92,246,0.18),transparent_28%),rgba(255,255,255,0.052)] px-6 py-10 shadow-2xl shadow-black/30 md:px-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-black uppercase text-violet-300">
              {t("commercial.eyebrow")}
            </p>
            <h2 className="mt-3 text-4xl font-black leading-tight tracking-normal md:text-5xl">
              {t("commercial.title")}
            </h2>
            <p className="mt-4 max-w-xl leading-8 text-slate-400">
              {t("commercial.subtitle")}
            </p>
            <ul className="mt-5 max-w-xl space-y-2.5">
              {commercialBullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 text-sm leading-6 text-slate-300"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                  {bullet}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                className="h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-600 px-5 font-black"
              >
                <PricingCtaLink href="/pricing">
                  {t("commercial.pricingCta")}
                </PricingCtaLink>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-2xl border-white/15 bg-white/[0.06] px-5 font-bold text-white hover:bg-white/10 hover:text-white"
              >
                <LocaleLink href={termsPath}>
                  {t("commercial.termsCta")}
                </LocaleLink>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-2xl border-white/15 bg-white/[0.06] px-5 font-bold text-white hover:bg-white/10 hover:text-white"
              >
                <LocaleLink href="#faq">{t("commercial.faqCta")}</LocaleLink>
              </Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {useCases.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4 font-bold text-slate-200"
                >
                  <Icon className="h-5 w-5 text-cyan-300" />
                  {item.label}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#050509] py-16">
        <div className="container px-4 md:px-6">
          <div className="rounded-[38px] border border-white/20 bg-[radial-gradient(circle_at_20%_18%,rgba(219,39,119,0.18),transparent_26%),radial-gradient(circle_at_80%_0%,rgba(139,92,246,0.24),transparent_30%),rgba(255,255,255,0.058)] px-6 py-14 text-center shadow-[0_34px_120px_rgba(0,0,0,0.52)]">
            <p className="text-sm font-black uppercase text-violet-300">
              {t("pricingPreview.eyebrow")}
            </p>
            <h2 className="mx-auto mt-3 max-w-3xl text-4xl font-black leading-tight tracking-normal md:text-5xl">
              {t("pricingPreview.title")}
            </h2>
            <p className="mx-auto mt-4 max-w-3xl leading-8 text-slate-300">
              {t("pricingPreview.subtitle")}
            </p>
            <HomePricingPreview
              monthly={pricingData.monthly}
              yearly={pricingData.yearly}
              creditPacks={pricingData.creditPacks}
              discountPercent={pricingData.discountPercent}
              locale={locale}
              labels={{
                monthly: t("pricingPreview.monthly"),
                yearly: t("pricingPreview.yearly"),
                savePrefix: t("pricingPreview.savePrefix"),
                perSong: t("pricingPreview.perSong"),
                perMonth: t("pricingPreview.perMonth"),
                perYear: t("pricingPreview.perYear"),
                songsUnit: t("pricingPreview.songsUnit"),
                bestValue: t("pricingPreview.bestValue"),
                creditPacksLabel: t("pricingPreview.creditPacksLabel"),
                creditPacksLink: t("pricingPreview.creditPacksLink"),
                trustLine: t("pricingPreview.trustLine"),
                refundLink: t("pricingPreview.refundLink"),
                termsLink: t("pricingPreview.termsLink"),
                freeFeaturesLabel: t("pricingPreview.freeFeaturesLabel"),
              }}
              pricingHref={
                locale === defaultLocale ? "/pricing" : `/${locale}/pricing`
              }
              refundHref={
                locale === defaultLocale ? "/refund" : `/${locale}/refund`
              }
              termsHref={locale === defaultLocale ? "/terms" : `/${locale}/terms`}
            />
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                asChild
                className="h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-600 px-5 font-black"
              >
                <LocaleLink href="/ai-song-maker">
                  {t("pricingPreview.primaryCta")}
                </LocaleLink>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-2xl border-white/15 bg-white/[0.06] px-5 font-bold text-white hover:bg-white/10 hover:text-white"
              >
                <PricingCtaLink href="/pricing">
                  {t("pricingPreview.secondaryCta")}
                </PricingCtaLink>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="bg-[#050509] py-16">
        <div className="container px-4 md:px-6">
          <div className="mb-8 flex items-center gap-3">
            <HelpCircle className="h-6 w-6 text-violet-300" />
            <div>
              <p className="text-sm font-black uppercase text-violet-300">
                {t("faq.eyebrow")}
              </p>
              <h2 className="mt-2 text-4xl font-black tracking-normal md:text-5xl">
                {t("faq.title")}
              </h2>
            </div>
          </div>
          <div className="grid gap-3">
            {faqItems.map((item, index) => (
              <details
                key={item.question}
                open={index === 0}
                className="group rounded-[26px] border border-white/10 bg-white/[0.055]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 p-5 text-lg font-black [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span className="text-violet-300 group-open:hidden">+</span>
                  <span className="hidden text-violet-300 group-open:inline">
                    -
                  </span>
                </summary>
                <div className="px-5 pb-5 leading-7 text-slate-400">
                  {item.answer}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#0a0c10] py-16">
        <div className="container px-4 md:px-6">
          <div className="mb-8 max-w-3xl">
            <p className="text-sm font-black uppercase text-violet-300">
              {t("toolsDirectory.eyebrow")}
            </p>
            <h2 className="mt-3 text-4xl font-black leading-tight tracking-normal md:text-5xl">
              {t("toolsDirectory.title")}
            </h2>
            <p className="mt-4 leading-8 text-slate-400">
              {t("toolsDirectory.subtitle")}
            </p>
          </div>
          {TOOL_DIRECTORY_GROUPS.map((group) => (
            <div key={group.key} className="mt-8">
              <h3 className="text-lg font-bold tracking-normal text-slate-200">
                {t(`toolsDirectory.groups.${group.key}`)}
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.055] p-5 transition hover:border-white/20 hover:bg-white/[0.085]"
                  >
                    <h4 className="text-base font-bold text-white">
                      <Link
                        href={item.href}
                        prefetch={false}
                        className="hover:underline"
                      >
                        {t(`toolsDirectory.items.${item.id}.name`)}
                      </Link>
                    </h4>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      {t(`toolsDirectory.items.${item.id}.blurb`)}
                    </p>
                    <ul className="mt-3 flex-1 space-y-1.5">
                      {[0, 1, 2].map((i) => {
                        const point = t.has(
                          `toolsDirectory.items.${item.id}.points.${i}`,
                        )
                          ? t(`toolsDirectory.items.${item.id}.points.${i}`)
                          : null;
                        if (!point) return null;
                        return (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-sm leading-6 text-slate-400"
                          >
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                            {point}
                          </li>
                        );
                      })}
                    </ul>
                    <div className="mt-4">
                      <Link
                        href={item.href}
                        prefetch={false}
                        className="text-sm font-semibold text-violet-300 hover:underline"
                      >
                        {t(`toolsDirectory.items.${item.id}.name`)}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <RelatedTools items={relatedTools} />
    </div>
  );
}

function MarketingSection({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="bg-[#050509] py-14">
      <div className="container px-4 md:px-6">
        <div className="mb-8 max-w-3xl">
          <p className="text-sm font-black uppercase text-violet-300">
            {eyebrow}
          </p>
          <h2 className="mt-3 text-4xl font-black leading-tight tracking-normal md:text-5xl">
            {title}
          </h2>
          {description ? (
            <p className="mt-4 leading-8 text-slate-400">{description}</p>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}
