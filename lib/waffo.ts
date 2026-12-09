import { WaffoPancake, verifyWebhook } from "@waffo/pancake-ts";
import type { WebhookEvent, WebhookEventData } from "@waffo/pancake-ts";
import type { WaffoCheckoutMetadata } from "@/types/waffo";

function getWaffoConfig() {
  const merchantId = process.env.WAFFO_MERCHANT_ID;
  const privateKey = process.env.WAFFO_PRIVATE_KEY;

  if (!merchantId) {
    throw new Error("WAFFO_MERCHANT_ID is not configured");
  }

  if (!privateKey || privateKey === "YOUR_PRIVATE_KEY") {
    throw new Error("WAFFO_PRIVATE_KEY is not configured");
  }

  return { merchantId, privateKey };
}

function getClient() {
  const { merchantId, privateKey } = getWaffoConfig();
  return new WaffoPancake({ merchantId, privateKey });
}

export function isWaffoConfigured() {
  const merchantId = process.env.WAFFO_MERCHANT_ID;
  const privateKey = process.env.WAFFO_PRIVATE_KEY;
  return Boolean(
    merchantId && privateKey && privateKey !== "YOUR_PRIVATE_KEY",
  );
}

export const waffo = {
  checkouts: {
    create(payload: {
      productId: string;
      currency: string;
      buyerIdentity: string;
      buyerEmail?: string;
      successUrl?: string;
      metadata: WaffoCheckoutMetadata;
      orderMerchantExternalId?: string;
    }) {
      const client = getClient();
      return client.checkout.authenticated.create({
        productId: payload.productId,
        currency: payload.currency,
        buyerIdentity: payload.buyerIdentity,
        buyerEmail: payload.buyerEmail,
        successUrl: payload.successUrl,
        metadata: payload.metadata,
        orderMerchantExternalId: payload.orderMerchantExternalId,
      });
    },
  },
  webhooks: {
    verify<T = WebhookEventData>(body: string, signature: string | null) {
      return verifyWebhook<T>(body, signature) as WebhookEvent<T>;
    },
  },
};
