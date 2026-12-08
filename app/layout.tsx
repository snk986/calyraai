import { Analytics } from "@vercel/analytics/next";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { Clarity } from "@/components/analytics/clarity";
import { Toaster } from "@/components/ui/toaster";
import { baseUrl } from "@/lib/i18n/urls";
import { headers } from "next/headers";
import { defaultLocale, locales, type Locale } from "@/i18n/routing";
import "./globals.css";

export const metadata = {
  metadataBase: new URL(baseUrl),
  title: "Calyra AI - Create AI Music from Text",
  description:
    "Create AI songs from prompts, lyrics, and simple ideas with vocals and instruments.",
  openGraph: {
    title: "Calyra AI",
    description:
      "Create AI songs from prompts, lyrics, and simple ideas with vocals and instruments.",
    type: "website",
    url: baseUrl,
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headersList = await headers();
  const localeHeader = headersList.get("x-next-intl-locale");
  const lang: Locale = locales.includes(localeHeader as Locale)
    ? (localeHeader as Locale)
    : defaultLocale;

  return (
    <html lang={lang} className="dark" suppressHydrationWarning>
      <body className="bg-background text-foreground" suppressHydrationWarning>
        <div className="relative min-h-screen flex flex-col">{children}</div>
        <Toaster />
        <Analytics />
        <GoogleAnalytics />
        <Clarity />
      </body>
    </html>
  );
}
