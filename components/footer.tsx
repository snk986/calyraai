"use client";

import { Logo } from "./logo";
import { Link } from "@/i18n/navigation";
import { defaultLocale } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";

type FooterLink = {
  href: string;
  label: string;
  prefetch?: boolean;
  rel?: string;
  target?: string;
  /** 静态文件链接（如 llms.txt），不走 i18n 前缀。 */
  raw?: boolean;
};

type FooterLinkGroup = {
  links: FooterLink[];
  title: string;
};

export function Footer() {
  const t = useTranslations("footer");
  const locale = useLocale();
  const musicToolsLinks: FooterLink[] = [
    { label: t("aiSongMaker"), href: "/ai-song-maker", prefetch: false },
    { label: t("textToSong"), href: "/ai-text-to-song", prefetch: false },
    {
      label: t("lyricsToSong"),
      href: "/ai-lyrics-to-song",
      prefetch: false,
    },
    {
      label: t("royaltyFreeAiMusic"),
      href: "/royalty-free-ai-music-generator",
    },
  ];
  const lyricsAndNamesLinks: FooterLink[] = [
    { label: t("aiLyricsGenerator"), href: "/ai-lyrics-generator" },
    { label: t("rapLyricsGenerator"), href: "/rap-lyrics-generator" },
    { label: t("aiRapGenerator"), href: "/ai-rap-generator" },
    {
      label: t("aiSongNameGenerator"),
      href: "/ai-song-name-generator",
    },
    { label: t("albumNameGenerator"), href: "/album-name-generator" },
    {
      label: t("aiBirthdaySongGenerator"),
      href: "/ai-birthday-song-generator",
    },
    {
      label: t("christmasSongGenerator"),
      href: "/christmas-song-generator",
    },
    {
      label: t("aiParodySongGenerator"),
      href: "/ai-parody-song-generator",
    },
    { label: t("freeLyricsTemplates"), href: "/free-ai-lyrics-generator" },
    ...(locale === defaultLocale
      ? [
          {
            label: t("worldCupSongGenerator"),
            href: "/world-cup-song-generator",
          },
        ]
      : []),
  ];
  const resourcesLinks: FooterLink[] = [
    { label: t("pricing"), href: "/pricing", prefetch: false },
    { label: t("about"), href: "/about" },
    { label: t("blog"), href: "/blog" },
    {
      label: "llms.txt",
      href: "/llms.txt",
      prefetch: false,
      raw: true,
    },
    {
      label: "llms-full.txt",
      href: "/llms-full.txt",
      prefetch: false,
      raw: true,
    },
  ];
  const footerLinks: FooterLinkGroup[] = [
    {
      title: t("musicTools"),
      links: musicToolsLinks,
    },
    {
      title: t("lyricsAndNames"),
      links: lyricsAndNamesLinks,
    },
    {
      title: t("resources"),
      links: resourcesLinks,
    },
    {
      title: t("legal"),
      links: [
        { label: t("privacy"), href: "/privacy" },
        { label: t("terms"), href: "/terms" },
        { label: t("refund"), href: "/refund" },
        { label: t("acceptableUse"), href: "/acceptable-use" },
      ],
    },
    {
      title: t("contact"),
      links: [
        { label: "support@calyraai.com", href: "mailto:support@calyraai.com" },
      ],
    },
    {
      title: "Featured on",
      links: [
        {
          label: "Dang.ai",
          href: "https://dang.ai",
          target: "_blank",
          rel: "dofollow noopener",
        },
      ],
    },
  ];

  return (
    <footer className="border-t">
      <div className="container px-4 py-8 md:py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-6">
          <div className="col-span-full lg:col-span-2">
            <Logo />
            <p className="mt-4 text-sm text-muted-foreground">{t("tagline")}</p>
          </div>
          <div className="col-span-2 grid min-w-0 grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-4">
            {footerLinks.map((group) => (
              <div key={group.title} className="min-w-0 flex flex-col gap-3">
                <h3 className="text-sm font-medium">{group.title}</h3>
                <nav className="flex flex-col gap-2">
                  {group.links.map((link) =>
                    link.raw ? (
                      <a
                        key={link.href}
                        href={link.href}
                        target={link.target}
                        rel={link.rel}
                        className="break-words text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        key={link.href}
                        href={link.href}
                        prefetch={link.prefetch}
                        target={link.target}
                        rel={link.rel}
                        className="break-words text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    ),
                  )}
                </nav>
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
