import { NextResponse } from "next/server";
import {
  WebhookEventType,
  type WebhookEvent,
  type WebhookEventData,
} from "@waffo/pancake-ts";
import { waffo } from "@/lib/waffo";
import { getTierById } from "@/config/subscriptions";
import { getTierCreditAmount } from "@/utils/supabase/subscriptions";
import {
  addWaffoCredits,
  createOrUpdateWaffoCustomer,
  createOrUpdateWaffoSubscription,
} from "@/lib/payments/waffo-sync";
import {
  getClientContext,
  getRequestId,
  logError,
  logInfo,
} from "@/lib/observability/log";
import { trackServerFunnelEvent } from "@/lib/analytics/funnel-server";
import { trackServerUserEvent } from "@/lib/analytics/user-events-server";
import { maskEmail, notifyFeishu } from "@/lib/feishu";

function metadataString(metadata: Record<string, string> | undefined, key: string) {
  return metadata?.[key] ?? null;
}

function getUserId(data: WebhookEventData) {
  return (
    metadataString(data.orderMetadata, "user_id") ??
    data.merchantProvidedBuyerIdentity ??
    null
  );
}

function getTier(data: WebhookEventData) {
  const tierId = metadataString(data.orderMetadata, "tier_id");
  return tierId ? getTierById(tierId) : undefined;
}

async function trackSubscriptionActivated(
  userId: string | null,
  data: WebhookEventData,
  eventType: string,
) {
  await trackServerUserEvent({
    userId,
    eventName: "subscription_activated",
    properties: {
      billing_period: data.billingPeriod ?? metadataString(data.orderMetadata, "billing_period"),
      event_type: eventType,
      locale: metadataString(data.orderMetadata, "locale"),
      plan: metadataString(data.orderMetadata, "plan"),
      product_type: "subscription",
      tier_id: metadataString(data.orderMetadata, "tier_id"),
    },
    pathname: "/api/webhooks/waffo",
  });
}

async function handleOrderCompleted(event: WebhookEvent<WebhookEventData>) {
  const data = event.data;
  const metadata = data.orderMetadata ?? {};
  const userId = getUserId(data);

  if (!userId) {
    throw new Error("Missing user_id in Waffo order metadata");
  }

  const customerId = await createOrUpdateWaffoCustomer(data, userId);
  const tier = getTier(data);

  const productType = metadataString(metadata, "product_type");

  if (productType === "credits") {
    const creditAmount = getTierCreditAmount(
      tier,
      metadata.credit_amount ?? metadata.credits,
    );

    if (creditAmount <= 0) {
      throw new Error("Credit amount is missing from Waffo order metadata");
    }

    const { applied } = await addWaffoCredits(
      customerId,
      creditAmount,
      data.orderId,
      `${tier?.name ?? "Credit pack"} purchase`,
      {
        event_id: event.eventId,
        order_id: data.orderId,
        tier_id: tier?.id ?? metadata.tier_id,
        product_id: metadata.product_id,
        product_type: "credits",
        provider: "waffo",
      },
    );

    if (applied) {
      const parts = [
        "💰 新付款",
        "渠道：Waffo",
        `套餐：${tier?.name ?? "Credit pack"}`,
        data.chargedAmount
          ? `金额：${data.chargedAmount} ${data.currency}`
          : null,
        data.buyerEmail ? `用户：${maskEmail(data.buyerEmail)}` : null,
        `订单号：${data.orderId}`,
      ].filter(Boolean);

      await notifyFeishu("order", parts.join("｜"));
    }
  }
}

async function handleSubscriptionEvent(
  event: WebhookEvent<WebhookEventData>,
  grantCredits: boolean,
) {
  const data = event.data;
  const metadata = data.orderMetadata ?? {};
  const userId = getUserId(data);

  if (!userId) {
    throw new Error("Missing user_id in Waffo subscription metadata");
  }

  const customerId = await createOrUpdateWaffoCustomer(data, userId);
  const orderStatus = data.orderStatus ?? "active";

  await createOrUpdateWaffoSubscription(data, customerId, orderStatus);

  if (grantCredits) {
    const tier = getTier(data);
    const creditAmount = getTierCreditAmount(
      tier,
      metadata.credit_amount,
    );

    if (creditAmount > 0) {
      const { applied } = await addWaffoCredits(
        customerId,
        creditAmount,
        `sub_${data.orderId}_${event.eventId}`,
        `${tier?.name ?? "Subscription"} credits`,
        {
          event_id: event.eventId,
          order_id: data.orderId,
          tier_id: tier?.id ?? metadata.tier_id,
          product_type: "subscription",
          provider: "waffo",
        },
      );

      if (applied) {
        const parts = [
          "💰 新付款",
          "渠道：Waffo",
          `套餐：${tier?.name ?? "Subscription"}`,
          data.chargedAmount
            ? `金额：${data.chargedAmount} ${data.currency}`
            : null,
          data.buyerEmail ? `用户：${maskEmail(data.buyerEmail)}` : null,
          `订单号：${data.orderId}`,
        ].filter(Boolean);

        await notifyFeishu("order", parts.join("｜"));
      }
    }
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers.get("x-request-id"));
  const client = getClientContext(request.headers.get("user-agent"));
  try {
    const body = await request.text();
    const signature = request.headers.get("x-waffo-signature");

    let event: WebhookEvent<WebhookEventData>;
    try {
      event = waffo.webhooks.verify<WebhookEventData>(body, signature);
    } catch {
      logError("payment_webhook_failed", {
        request_id: requestId,
        stage: "payment_webhook",
        provider: "waffo",
        status: "failed",
        failure_reason: "invalid_signature",
        ...client,
      });
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const eventRequestId = event.eventId || requestId;
    logInfo("payment_webhook_received", {
      request_id: eventRequestId,
      stage: "payment_webhook",
      provider: "waffo",
      status: "received",
      event_type: event.eventType,
      event_id: event.eventId,
      order_id: event.data.orderId,
      ...client,
    });

    const data = event.data;
    const metadata = data.orderMetadata ?? {};
    const userId = getUserId(data);

    switch (event.eventType) {
      case WebhookEventType.OrderCompleted: {
        await handleOrderCompleted(event);
        await trackServerFunnelEvent(
          "payment_success",
          {
            event_type: event.eventType,
            provider: "waffo",
            tier_id: metadataString(metadata, "tier_id"),
            plan: metadataString(metadata, "plan"),
            billing_period: metadataString(metadata, "billing_period"),
            product_type: metadataString(metadata, "product_type"),
            locale: metadataString(metadata, "locale"),
          },
          { request: { headers: request.headers } },
        );
        logInfo("payment_success", {
          request_id: eventRequestId,
          stage: "payment_webhook",
          provider: "waffo",
          status: "succeeded",
          event_type: event.eventType,
          event_id: event.eventId,
          payment_order_id: data.orderId,
          ...client,
        });
        break;
      }

      case WebhookEventType.SubscriptionActivated: {
        await handleSubscriptionEvent(event, true);
        await trackSubscriptionActivated(userId, data, event.eventType);
        break;
      }

      case WebhookEventType.SubscriptionRenewed: {
        await handleSubscriptionEvent(event, true);
        break;
      }

      case WebhookEventType.SubscriptionRecovered:
      case WebhookEventType.SubscriptionUncanceled: {
        await handleSubscriptionEvent(event, false);
        break;
      }

      case WebhookEventType.SubscriptionPlanChanged:
      case WebhookEventType.SubscriptionPlanChangeScheduled:
      case WebhookEventType.SubscriptionCanceling:
      case WebhookEventType.SubscriptionPastDue: {
        await handleSubscriptionEvent(event, false);
        break;
      }

      case WebhookEventType.SubscriptionCanceled: {
        await handleSubscriptionEvent(event, false);
        break;
      }

      case WebhookEventType.SubscriptionPaymentSucceeded: {
        // Pure payment event: no period/status fields. Just record the receipt.
        logInfo("payment_webhook_ignored", {
          request_id: eventRequestId,
          stage: "payment_webhook",
          provider: "waffo",
          status: "ignored",
          event_type: event.eventType,
          event_id: event.eventId,
          ...client,
        });
        break;
      }

      default: {
        logInfo("payment_webhook_ignored", {
          request_id: eventRequestId,
          stage: "payment_webhook",
          provider: "waffo",
          status: "ignored",
          event_type: event.eventType,
          event_id: event.eventId,
          ...client,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    logError("payment_webhook_failed", {
      request_id: requestId,
      stage: "payment_webhook",
      provider: "waffo",
      status: "failed",
      failure_reason: error instanceof Error ? error.message : "Unknown error",
      ...client,
    });
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}
