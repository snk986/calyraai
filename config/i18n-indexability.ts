import { defaultLocale, type Locale } from "@/i18n/routing";

/**
 * 页面索引能力配置（任务 D2）
 *
 * 规则：
 * - en：全部可索引
 * - pt：营销页（首页、pricing、所有工具页）全部可索引
 * - es/ja/ko：默认 noindex,follow，只有翻译完整度（与英文相同字符串占比）
 *   低于 10% 的页面才放开索引
 *
 * pageKey 与 messages 里的翻译 namespace 对应，翻译完整度来自 D1 审计：
 *  - 首页 home: es/ja/ko 约 41% 未翻译 → noindex
 *  - pricing: 约 12.7% 未翻译 → noindex
 *  - aiRapGenerator / rapLyricsGenerator / aiParodySongGenerator /
 *    christmasSongGenerator: 100% 未翻译 → noindex
 *  - aiSongMaker / aiTextToSong / aiLyricsToSong / aiLyricsGenerator: 0% → 放开
 *  - aiBirthdaySongGenerator: 约 5.3% → 放开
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
 * es/ja/ko 下翻译完整度 < 10% 的页面（D1 审计结果），这些页面才放开索引。
 */
const WELL_TRANSLATED_PAGE_KEYS: ReadonlySet<SeoPageKey> = new Set<SeoPageKey>([
  "aiSongMaker",
  "aiTextToSong",
  "aiLyricsToSong",
  "aiLyricsGenerator",
  "aiBirthdaySongGenerator",
  "about",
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

  // es / ja / ko（以及 zh-CN）：默认 noindex，只有翻译完整的页面放开
  return WELL_TRANSLATED_PAGE_KEYS.has(pageKey);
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
 * 返回需要写 hreflang 的 locale 列表（en 恒包含，pt 仅在可索引时包含）。
 * noindex 的页面（es/ja/ko）不写 hreflang。
 */
export function hreflangLocalesForPage(pageKey: SeoPageKey): Locale[] {
  const locales: Locale[] = [defaultLocale];

  if (isLocalePageIndexable("pt", pageKey)) {
    locales.push("pt");
  }

  return locales;
}
