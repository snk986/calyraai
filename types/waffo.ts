import type { WebhookEventData } from "@waffo/pancake-ts";

export type WaffoEventType =
  | "order.completed"
  | "subscription.activated"
  | "subscription.payment_succeeded"
  | "subscription.renewed"
  | "subscription.recovered"
  | "subscription.plan_changed"
  | "subscription.plan_change_scheduled"
  | "subscription.plan_change_failed"
  | "subscription.canceling"
  | "subscription.uncanceled"
  | "subscription.canceled"
  | "subscription.past_due"
  | "refund.succeeded"
  | "refund.failed";

export type WaffoBillingPeriod =
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly";

/**
 * Waffo checkout-session metadata. Waffo requires flat string values, so every
 * value here is a string (unlike Creem which accepts nested objects).
 */
export type WaffoCheckoutMetadata = Record<string, string> & {
  user_id: string;
  tier_id: string;
  plan: string;
  billing_period: string;
  credit_amount: string;
  product_type: "subscription" | "credits";
  locale: string;
};

export type WaffoWebhookEvent = {
  id: string;
  timestamp: string;
  eventType: WaffoEventType;
  eventId: string;
  storeId: string;
  storeName: string;
  mode: "test" | "prod";
  data: WebhookEventData;
};
