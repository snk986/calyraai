"use client";

import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { trackClarityEvent } from "@/lib/analytics/clarity";

type PricingCtaLinkProps = Omit<
  ComponentProps<typeof Link>,
  "href" | "children"
> & {
  href: string;
  children: ReactNode;
};

/**
 * Locale-aware link to the pricing page that fires a Clarity event on click.
 * Wraps next-intl's Link so locale prefixing is preserved. The Clarity call is
 * a silent no-op when the script is not loaded.
 */
export function PricingCtaLink({ children, onClick, ...props }: PricingCtaLinkProps) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        trackClarityEvent("pricing_cta_clicked");
        onClick?.(event);
      }}
    >
      {children}
    </Link>
  );
}
