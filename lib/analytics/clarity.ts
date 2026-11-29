"use client";

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void;
  }
}

/**
 * Sends a named event to Microsoft Clarity. Silently no-ops when the Clarity
 * script has not loaded (missing project id, non-production, or blocked).
 * Never passes personal information; only the event name is sent.
 */
export function trackClarityEvent(name: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (typeof window.clarity === "function") {
      window.clarity("event", name);
    }
  } catch {
    // Analytics must never break the user flow.
  }
}

/**
 * Sends a Clarity consent-v2 signal. Defaults to denying both storages.
 * Only call with "granted" after the user has explicitly consented.
 */
export function setClarityConsent(
  adStorage: "granted" | "denied",
  analyticsStorage: "granted" | "denied",
): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (typeof window.clarity === "function") {
      window.clarity("consentv2", {
        ad_Storage: adStorage,
        analytics_Storage: analyticsStorage,
      });
    }
  } catch {
    // Consent signalling must never break the user flow.
  }
}
