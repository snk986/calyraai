import { createServiceRoleClient } from "@/utils/supabase/service-role";
import { getTierById } from "@/config/subscriptions";
import type { WaffoWebhookEvent } from "@/types/waffo";
import type { PlanTier } from "@/types/subscriptions";

type WaffoData = WaffoWebhookEvent["data"];

function metadataString(metadata: Record<string, string> | undefined, key: string) {
  return metadata?.[key] ?? null;
}

/**
 * Create or update a customer linked by Waffo order. Reuses the existing
 * customers table but writes the Waffo-specific `waffo_customer_id` column,
 * leaving `creem_customer_id` untouched.
 *
 * The `buyerIdentity` we send at checkout is the Supabase user id, so it comes
 * back as `merchantProvidedBuyerIdentity`. We prefer `orderMetadata.user_id`
 * (which we set explicitly) and fall back to the identity.
 */
export async function createOrUpdateWaffoCustomer(
  data: WaffoData,
  userId: string,
) {
  const supabase = createServiceRoleClient();

  // We don't have a stable Waffo "customer id" in the webhook payload; the
  // order id is the entity that ties a buyer to our user. We key on user_id.
  const { data: existing, error: fetchError } = await supabase
    .from("customers")
    .select()
    .eq("user_id", userId)
    .single();

  if (fetchError && fetchError.code !== "PGRST116") {
    throw fetchError;
  }

  if (existing) {
    return existing.id;
  }

  const { data: newCustomer, error } = await supabase
    .from("customers")
    .insert({
      user_id: userId,
      email: data.buyerEmail.toLowerCase(),
      name: data.buyerEmail,
      // creem_customer_id is NOT NULL, so we keep the auto_ placeholder pattern.
      creem_customer_id: `auto_${userId}`,
      waffo_customer_id: data.orderId,
      country: null,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return newCustomer.id;
}

/**
 * Upsert a subscription from a Waffo subscription event into the subscriptions
 * table, writing `waffo_subscription_id` and `provider = 'waffo'`.
 */
export async function createOrUpdateWaffoSubscription(
  data: WaffoData,
  customerId: string,
  orderStatus: string,
) {
  const supabase = createServiceRoleClient();
  const orderId = data.orderId;

  const { data: existing, error: fetchError } = await supabase
    .from("subscriptions")
    .select()
    .eq("waffo_subscription_id", orderId)
    .single();

  if (fetchError && fetchError.code !== "PGRST116") {
    throw fetchError;
  }

  const status = mapWaffoStatus(orderStatus);
  const subscriptionData = {
    customer_id: customerId,
    provider: "waffo" as const,
    status,
    current_period_start:
      data.currentPeriodStart ??
      new Date().toISOString(),
    current_period_end:
      data.currentPeriodEnd ??
      new Date().toISOString(),
    canceled_at: data.canceledAt ?? null,
    metadata: {
      ...(data.orderMetadata ?? {}),
      waffo_order_id: orderId,
    },
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    const { error } = await supabase
      .from("subscriptions")
      .update(subscriptionData)
      .eq("id", existing.id);

    if (error) throw error;
    await syncCustomerPlan(data, customerId, status);
    return existing.id;
  }

  const { data: newSubscription, error } = await supabase
    .from("subscriptions")
    .insert({
      ...subscriptionData,
      // creem_subscription_id and creem_product_id are NOT NULL; we fill with
      // a Waffo-prefixed placeholder that is still globally unique.
      creem_subscription_id: `waffo_${orderId}`,
      creem_product_id: `waffo_product_${orderId}`,
      waffo_subscription_id: orderId,
    })
    .select()
    .single();

  if (error) throw error;
  await syncCustomerPlan(data, customerId, status);
  return newSubscription.id;
}

function mapWaffoStatus(orderStatus: string): string {
  switch (orderStatus) {
    case "active":
      return "active";
    case "canceling":
      return "canceled";
    case "canceled":
      return "canceled";
    case "past_due":
      return "past_due";
    case "trialing":
      return "trialing";
    default:
      return "active";
  }
}

async function syncCustomerPlan(
  data: WaffoData,
  customerId: string,
  status: string,
) {
  const supabase = createServiceRoleClient();
  const tierId = metadataString(data.orderMetadata, "tier_id");
  const tier = tierId ? getTierById(tierId) : undefined;

  const periodEnd = data.currentPeriodEnd
    ? new Date(data.currentPeriodEnd)
    : null;
  const retainsCurrentPeriod =
    status === "canceled" && periodEnd && periodEnd.getTime() > Date.now();
  const activeLike =
    status === "active" || status === "trialing" || retainsCurrentPeriod;
  const plan: PlanTier = activeLike ? (tier?.plan ?? "free") : "free";

  const { error } = await supabase
    .from("customers")
    .update({ plan, updated_at: new Date().toISOString() })
    .eq("id", customerId);

  if (error) throw error;
}

/**
 * Grant credits for a Waffo order using the provider-aware idempotent RPC.
 */
export async function addWaffoCredits(
  customerId: string,
  creditAmount: number,
  orderId: string,
  description: string,
  metadata: Record<string, unknown>,
) {
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase.rpc("grant_credits_once_provider", {
    p_customer_id: customerId,
    p_amount: creditAmount,
    p_provider: "waffo",
    p_provider_order_id: orderId,
    p_description: description,
    p_metadata: metadata ?? {},
  });

  if (error) throw error;

  const result = data as { applied?: boolean; balance?: number } | null;
  return {
    applied: Boolean(result?.applied),
    balance: Number(result?.balance ?? 0),
  };
}
