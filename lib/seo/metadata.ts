import type { Metadata } from "next";
import { baseUrl } from "@/lib/i18n/urls";
import {
  robotsForPage,
  type SeoPageKey,
} from "@/config/i18n-indexability";
import { type Locale, locales } from "@/i18n/routing";

const defaultOgImageUrl = `${baseUrl}/og/calyra-ai-cover.jpg`;

type BuildMarketingMetadataInput = {
  title: string;
  description: string;
  url: string;
  alternates?: Metadata["alternates"];
  robots?: Metadata["robots"];
  locale?: string;
  pageKey?: SeoPageKey;
  openGraph?: Partial<NonNullable<Metadata["openGraph"]>>;
  twitter?: Partial<NonNullable<Metadata["twitter"]>>;
};

export function buildMarketingMetadata({
  title,
  description,
  url,
  alternates,
  robots,
  locale,
  pageKey,
  openGraph,
  twitter,
}: BuildMarketingMetadataInput): Metadata {
  const defaultImage = {
    url: defaultOgImageUrl,
    width: 1200,
    height: 630,
    alt: "Calyra AI - AI Song Maker",
  };

  // 显式传入 robots 时优先；否则按 pageKey + locale 规则推导
  const resolvedRobots =
    robots ??
    (pageKey && locale && locales.includes(locale as Locale)
      ? robotsForPage(locale as Locale, pageKey)
      : undefined);

  return {
    title,
    description,
    alternates,
    robots: resolvedRobots,
    openGraph: {
      title,
      description,
      type: "website",
      url,
      siteName: "Calyra AI",
      locale,
      images: [defaultImage],
      ...openGraph,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultOgImageUrl],
      ...twitter,
    },
  };
}
