import { defaultLocale, type Locale } from "@/i18n/routing";
import {
  hreflangLocalesForPage,
  isLocalePageIndexable,
  type SeoPageKey,
} from "@/config/i18n-indexability";

export const baseUrl = process.env.BASE_URL ?? "https://calyraai.com";
export const seoLocales = [defaultLocale] as const satisfies readonly Locale[];

export function localePath(locale: Locale, path = "") {
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  const normalizedPath = path === "/" ? "" : path;

  return prefix ? `${prefix}${normalizedPath}` : normalizedPath || "/";
}

export function absoluteLocaleUrl(locale: Locale, path = "") {
  return `${baseUrl}${localePath(locale, path)}`;
}

/**
 * 生成 hreflang alternates。
 * - 传入 pageKey + locale 时：当前 locale 不可索引（noindex）的页面不写 hreflang；
 *   可索引的页面写 en（+ pt，若 pt 可索引）+ x-default。
 */
export function localizedAlternates(
  path = "",
  pageKey?: SeoPageKey,
  locale?: Locale,
) {
  if (pageKey && locale && !isLocalePageIndexable(locale, pageKey)) {
    return {};
  }

  const locales = pageKey ? hreflangLocalesForPage(pageKey) : seoLocales;

  return {
    ...Object.fromEntries(
      locales.map((l) => [l, absoluteLocaleUrl(l, path)]),
    ),
    "x-default": absoluteLocaleUrl(defaultLocale, path),
  };
}
