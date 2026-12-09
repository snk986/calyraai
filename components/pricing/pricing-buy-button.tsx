"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { trackFunnelEvent } from "@/lib/analytics/funnel-client";

type PaymentProvider = "creem" | "waffo";

// Default payment provider. Switch the whole checkout flow (per-channel) by
// setting NEXT_PUBLIC_PAYMENT_PROVIDER; this only selects which endpoint the
// buy button calls — it does not disable the other provider's webhook.
const DEFAULT_PROVIDER: PaymentProvider =
  process.env.NEXT_PUBLIC_PAYMENT_PROVIDER === "waffo" ? "waffo" : "creem";

interface PricingBuyButtonProps {
  tierId: string;
  locale: Locale;
  featured?: boolean;
  managePlan?: boolean;
  provider?: PaymentProvider;
}

export function PricingBuyButton({
  tierId,
  locale,
  featured,
  managePlan,
  provider = DEFAULT_PROVIDER,
}: PricingBuyButtonProps) {
  const router = useRouter();
  const { user } = useUser();
  const { toast } = useToast();
  const t = useTranslations("pricing");
  const [isProcessing, setIsProcessing] = useState(false);
  const checkoutPath = provider === "waffo"
    ? "/api/waffo/create-checkout"
    : "/api/creem/create-checkout";

  const handlePurchase = async () => {
    if (!user) {
      trackFunnelEvent("checkout_auth_required", {
        tier_id: tierId,
        locale,
        route: window.location.pathname,
      });
      router.push(locale === "en" ? "/sign-in" : `/${locale}/sign-in`);
      return;
    }

    setIsProcessing(true);
    try {
      if (!managePlan) {
        trackFunnelEvent("checkout_start", {
          tier_id: tierId,
          locale,
          route: window.location.pathname,
          provider,
        });
      }

      const response = managePlan
        ? await fetch("/api/creem/customer-portal")
        : await fetch(checkoutPath, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tierId,
              redirectTo:
                new URLSearchParams(window.location.search).get("redirectTo") ??
                undefined,
            }),
          });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || t("checkoutFailed"));
      }

      const data = await response.json();
      const redirectUrl = managePlan
        ? data.customer_portal_link
        : data.checkoutUrl;
      if (redirectUrl) {
        if (!managePlan) {
          trackFunnelEvent("checkout_redirect", {
            tier_id: tierId,
            locale,
            route: window.location.pathname,
            provider,
          });
        }
        window.location.href = redirectUrl;
      }
    } catch (error) {
      if (!managePlan) {
        trackFunnelEvent("checkout_failed", {
          tier_id: tierId,
          locale,
          route: window.location.pathname,
          provider,
        });
      }
      toast({
        title: t("errorTitle"),
        description:
          error instanceof Error ? error.message : t("paymentFailed"),
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Button
      className="w-full"
      variant={featured ? "default" : "outline"}
      onClick={handlePurchase}
      disabled={isProcessing}
    >
      {isProcessing
        ? "..."
        : managePlan && user
          ? t("managePlan")
          : user
            ? t("getStarted")
            : t("signInToBuy")}
    </Button>
  );
}
