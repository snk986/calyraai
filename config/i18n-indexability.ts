import { defaultLocale, type Locale } from "@/i18n/routing";

/**
 * 页面索引能力配置（任务 D2）
 *
 * 规则：
 * - en：全部可索引
 * - pt：营销页（首页、pricing、所有工具页）全部可索引
 * - es：目前只放开首页和 pricing；其余（含 4 个整页英文的工具页
 *   christmas/rap/rapLyrics/parody）默认 noindex,follow
 * - ja/ko：默认 noindex,follow
 *
 * pageKey 与 messages 里的翻译 namespace 对应。
 */

export type SeoPageKey =
  | "home"
  | "pricing"
  | "aiSongMaker"
  | "aiTextToSong"
  | "aiLyricsToSong"
  | "aiLyricsGenerator"
  | "aiBirthdaySongGenerator"
  | "aiRapGenerator"
  | "rapLyricsGenerator"
  | "aiParodySongGenerator"
  | "christmasSongGenerator"
  | "royaltyFreeAiMusicGenerator"
  | "worldCupSongGenerator"
  | "freeAiLyricsGenerator"
  | "about";

/**
 * 营销页集合：pt 下这些页面全部可索引。
 * 注意：worldCupSongGenerator 是 en-only 页面（非 en locale notFound），不在此列。
 */
const MARKETING_PAGE_KEYS: ReadonlySet<SeoPageKey> = new Set<SeoPageKey>([
  "home",
  "pricing",
  "aiSongMaker",
  "aiTextToSong",
  "aiLyricsToSong",
  "aiLyricsGenerator",
  "aiBirthdaySongGenerator",
  "aiRapGenerator",
  "rapLyricsGenerator",
  "aiParodySongGenerator",
  "christmasSongGenerator",
  "royaltyFreeAiMusicGenerator",
  "freeAiLyricsGenerator",
  "about",
]);

/**
 * es 下可索引的页面：首页、pricing，以及已完成西语化（无英文残留）的 4 个工具页。
 */
const ES_INDEXABLE_PAGE_KEYS: ReadonlySet<SeoPageKey> = new Set<SeoPageKey>([
  "home",
  "pricing",
  "christmasSongGenerator",
  "aiRapGenerator",
  "rapLyricsGenerator",
  "aiParodySongGenerator",
]);

export function isLocalePageIndexable(
  locale: Locale,
  pageKey: SeoPageKey,
): boolean {
  if (locale === defaultLocale) {
    return true;
  }

  if (locale === "pt") {
    return MARKETING_PAGE_KEYS.has(pageKey);
  }

  if (locale === "es") {
    return ES_INDEXABLE_PAGE_KEYS.has(pageKey);
  }

  // ja / ko（以及 zh-CN）：默认 noindex
  return false;
}

export function robotsForPage(
  locale: Locale,
  pageKey: SeoPageKey,
): { index: boolean; follow: boolean } {
  return {
    index: isLocalePageIndexable(locale, pageKey),
    follow: true,
  };
}

/**
 * 返回需要写 hreflang 的 locale 列表（en 恒包含，pt/es 仅在可索引时包含）。
 * noindex 的页面（ja/ko，以及 es 下未放开的页面）不写 hreflang。
 */
export function hreflangLocalesForPage(pageKey: SeoPageKey): Locale[] {
  const locales: Locale[] = [defaultLocale];

  if (isLocalePageIndexable("pt", pageKey)) {
    locales.push("pt");
  }

  if (isLocalePageIndexable("es", pageKey)) {
    locales.push("es");
  }

  return locales;
}
