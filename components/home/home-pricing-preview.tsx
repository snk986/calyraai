"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { trackClarityEvent } from "@/lib/analytics/clarity";

export type HomePlanData = {
  tierId: string;
  name: string;
  price: number;
  songs: number;
  perSong: number;
  features: string[];
  bestValue: boolean;
};

export type HomePricingPreviewProps = {
  monthly: {
    free: { name: string; songs: number; features: string[] };
    basic: HomePlanData;
    pro: HomePlanData;
  };
  yearly: {
    basic: HomePlanData;
    pro: HomePlanData;
  };
  creditPacks: { name: string; price: string; songs: number }[];
  discountPercent: number;
  labels: {
    monthly: string;
    yearly: string;
    savePrefix: string;
    perSong: string;
    perMonth: string;
    perYear: string;
    songsUnit: string;
    bestValue: string;
    creditPacksLabel: string;
    creditPacksLink: string;
    trustLine: string;
    refundLink: string;
    termsLink: string;
    freeFeaturesLabel: string;
  };
  pricingHref: string;
  refundHref: string;
  termsHref: string;
};

export function HomePricingPreview({
  monthly,
  yearly,
  creditPacks,
  discountPercent,
  labels,
  pricingHref,
  refundHref,
  termsHref,
}: HomePricingPreviewProps) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const basic = billing === "monthly" ? monthly.basic : yearly.basic;
  const pro = billing === "monthly" ? monthly.pro : yearly.pro;

  const perPeriod = billing === "monthly" ? labels.perMonth : labels.perYear;

  return (
    <div className="mx-auto mt-7 max-w-4xl">
      <div className="flex items-center justify-center">
        <div className="inline-flex rounded-full border border-white/10 bg-white/[0.06] p-1">
          <button
            type="button"
            onClick={() => setBilling("monthly")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              billing === "monthly"
                ? "bg-white text-black"
                : "text-slate-300 hover:text-white"
            }`}
          >
            {labels.monthly}
          </button>
          <button
            type="button"
            onClick={() => setBilling("yearly")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              billing === "yearly"
                ? "bg-white text-black"
                : "text-slate-300 hover:text-white"
            }`}
          >
            {labels.yearly}
          </button>
        </div>
        {billing === "yearly" && (
          <span className="ml-3 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200">
            {labels.savePrefix} {discountPercent}%
          </span>
        )}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <article className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.055] p-5 text-left">
          <h3 className="text-lg font-bold">{monthly.free.name}</h3>
          <p className="mt-3 text-3xl font-black">$0</p>
          <p className="mt-1 text-sm text-slate-400">
            {monthly.free.songs} {labels.songsUnit}
          </p>
          <ul className="mt-4 flex-1 space-y-2">
            {monthly.free.features.map((feature) => (
              <li key={feature} className="flex gap-2 text-sm text-slate-400">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                {feature}
              </li>
            ))}
          </ul>
        </article>

        <article className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.055] p-5 text-left">
          <h3 className="text-lg font-bold">{basic.name}</h3>
          <p className="mt-3 text-3xl font-black">
            {`$${basic.price}`}
            <span className="ml-1 text-base font-normal text-slate-400">
              {perPeriod}
            </span>
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {basic.songs} {labels.perMonth}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {labels.perSong} {`$${basic.perSong.toFixed(2)}`}
          </p>
          <ul className="mt-4 flex-1 space-y-2">
            {basic.features.map((feature) => (
              <li key={feature} className="flex gap-2 text-sm text-slate-400">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                {feature}
              </li>
            ))}
          </ul>
        </article>

        <article className="relative flex flex-col rounded-2xl border border-emerald-300/40 bg-emerald-400/[0.07] p-5 text-left">
          {pro.bestValue && (
            <span className="absolute -top-3 right-4 rounded-full bg-emerald-400 px-3 py-0.5 text-xs font-bold text-black">
              {labels.bestValue}
            </span>
          )}
          <h3 className="text-lg font-bold">{pro.name}</h3>
          <p className="mt-3 text-3xl font-black">
            {`$${pro.price}`}
            <span className="ml-1 text-base font-normal text-slate-400">
              {perPeriod}
            </span>
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {pro.songs} {labels.perMonth}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {labels.perSong} {`$${pro.perSong.toFixed(2)}`}
          </p>
          <ul className="mt-4 flex-1 space-y-2">
            {pro.features.map((feature) => (
              <li key={feature} className="flex gap-2 text-sm text-slate-300">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                {feature}
              </li>
            ))}
          </ul>
        </article>
      </div>

      {creditPacks.length > 0 && (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 sm:flex-row sm:justify-between">
          <p className="text-sm text-slate-300">{labels.creditPacksLabel}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {creditPacks.map((pack) => (
              <span
                key={pack.name}
                className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-sm text-slate-200"
              >
                {pack.name} — {pack.price} ({`${pack.songs} ${labels.songsUnit}`})
              </span>
            ))}
            <a
              href={pricingHref}
              onClick={() => trackClarityEvent("pricing_cta_clicked")}
              className="text-sm font-semibold text-emerald-300 hover:underline"
            >
              {labels.creditPacksLink}
            </a>
          </div>
        </div>
      )}

      <p className="mt-5 text-sm text-slate-400">
        {labels.trustLine}{" "}
        <a href={refundHref} className="text-slate-200 underline hover:text-white">
          {labels.refundLink}
        </a>{" "}
        ·{" "}
        <a href={termsHref} className="text-slate-200 underline hover:text-white">
          {labels.termsLink}
        </a>
      </p>
    </div>
  );
}
