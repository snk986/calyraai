import { CREDIT_PACKS, SUBSCRIPTION_TIERS } from "@/config/subscriptions";

export type PricingPreviewPlan = {
  tierId: string;
  name: string;
  price: number;
  songs: number;
  perSong: number;
  features: string[];
  bestValue: boolean;
  /** 划线原价（仅当能从月付价×12 与年付价算出折扣时才有值）。 */
  originalPrice: number | null;
};

export type PricingPreviewCreditPack = {
  name: string;
  price: string;
  songs: number;
  tierId: string;
};

export type PricingPreviewData = {
  monthly: {
    free: { name: string; songs: number; features: string[] };
    basic: PricingPreviewPlan;
    pro: PricingPreviewPlan;
  };
  yearly: {
    basic: PricingPreviewPlan;
    pro: PricingPreviewPlan;
  };
  creditPacks: PricingPreviewCreditPack[];
  discountPercent: number;
};

function tierSongs(tier: { creditAmount: number }): number {
  return Math.floor(tier.creditAmount / 100);
}

function perSong(price: number, songs: number): number {
  if (songs <= 0) return 0;
  return Math.round((price / songs) * 100) / 100;
}

/**
 * Computes the yearly discount as an integer percentage from real prices:
 * (12 * monthly - yearly) / (12 * monthly), rounded to the nearest whole percent.
 */
export function computeYearlyDiscountPercent(
  monthlyPrice: number,
  yearlyPrice: number,
): number {
  const monthlyTotal = monthlyPrice * 12;
  if (monthlyTotal <= 0) return 0;
  return Math.round((1 - yearlyPrice / monthlyTotal) * 100);
}

export function buildPricingPreviewData(
  features: {
    basic: string[];
    pro: string[];
    free: string[];
  },
  names: {
    free: string;
    basic: string;
    pro: string;
  },
): PricingPreviewData {
  const basicMonthly = SUBSCRIPTION_TIERS.find(
    (tier) => tier.plan === "basic" && tier.billingPeriod === "monthly",
  );
  const basicYearly = SUBSCRIPTION_TIERS.find(
    (tier) => tier.plan === "basic" && tier.billingPeriod === "yearly",
  );
  const proMonthly = SUBSCRIPTION_TIERS.find(
    (tier) => tier.plan === "pro" && tier.billingPeriod === "monthly",
  );
  const proYearly = SUBSCRIPTION_TIERS.find(
    (tier) => tier.plan === "pro" && tier.billingPeriod === "yearly",
  );

  const basicMonthlySongs = basicMonthly ? tierSongs(basicMonthly) : 0;
  const proMonthlySongs = proMonthly ? tierSongs(proMonthly) : 0;

  const basicMonthlyPlan: PricingPreviewPlan = {
    tierId: basicMonthly?.id ?? "basic_monthly",
    name: names.basic,
    price: basicMonthly?.priceValue ?? 0,
    songs: basicMonthlySongs,
    perSong: perSong(basicMonthly?.priceValue ?? 0, basicMonthlySongs),
    features: features.basic,
    bestValue: false,
    originalPrice: null,
  };
  const proMonthlyPlan: PricingPreviewPlan = {
    tierId: proMonthly?.id ?? "pro_monthly",
    name: names.pro,
    price: proMonthly?.priceValue ?? 0,
    songs: proMonthlySongs,
    perSong: perSong(proMonthly?.priceValue ?? 0, proMonthlySongs),
    features: features.pro,
    bestValue: true,
    originalPrice: null,
  };

  // Yearly tiers store creditAmount for the full year. To keep the card's
  // "songs" figure comparable across billing periods, we show the
  // equivalent monthly song count, while per-song cost uses the full year.
  const basicYearlyTotalSongs = basicYearly ? tierSongs(basicYearly) : 0;
  const proYearlyTotalSongs = proYearly ? tierSongs(proYearly) : 0;
  const basicYearlySongs = Math.round(basicYearlyTotalSongs / 12);
  const proYearlySongs = Math.round(proYearlyTotalSongs / 12);

  // 划线原价 = 月付价 × 12。只有月付价、年付价都存在且月付价 > 0 时，
  // 才能算出有意义的折扣，才显示划线原价；否则显示 null（不显示）。
  function yearlyOriginalPrice(
    monthlyPrice: number | undefined,
    yearlyPrice: number | undefined,
  ): number | null {
    if (!monthlyPrice || monthlyPrice <= 0 || !yearlyPrice || yearlyPrice <= 0) {
      return null;
    }
    const yearlyEquivalent = monthlyPrice * 12;
    if (yearlyEquivalent <= yearlyPrice) {
      return null;
    }
    return yearlyEquivalent;
  }

  const basicYearlyPlan: PricingPreviewPlan = {
    tierId: basicYearly?.id ?? "basic_yearly",
    name: names.basic,
    price: basicYearly?.priceValue ?? 0,
    songs: basicYearlySongs,
    perSong: perSong(basicYearly?.priceValue ?? 0, basicYearlyTotalSongs),
    features: features.basic,
    bestValue: false,
    originalPrice: yearlyOriginalPrice(
      basicMonthly?.priceValue,
      basicYearly?.priceValue,
    ),
  };
  const proYearlyPlan: PricingPreviewPlan = {
    tierId: proYearly?.id ?? "pro_yearly",
    name: names.pro,
    price: proYearly?.priceValue ?? 0,
    songs: proYearlySongs,
    perSong: perSong(proYearly?.priceValue ?? 0, proYearlyTotalSongs),
    features: features.pro,
    bestValue: true,
    originalPrice: yearlyOriginalPrice(
      proMonthly?.priceValue,
      proYearly?.priceValue,
    ),
  };

  const discountPercent = computeYearlyDiscountPercent(
    basicMonthly?.priceValue ?? 0,
    basicYearly?.priceValue ?? 0,
  );

  return {
    monthly: {
      free: { name: names.free, songs: 3, features: features.free },
      basic: basicMonthlyPlan,
      pro: proMonthlyPlan,
    },
    yearly: {
      basic: basicYearlyPlan,
      pro: proYearlyPlan,
    },
    creditPacks: CREDIT_PACKS.map((pack) => ({
      name: pack.name,
      price: pack.price,
      songs: tierSongs(pack),
      tierId: pack.id,
    })),
    discountPercent,
  };
}
