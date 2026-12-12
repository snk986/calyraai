const CHANNELS = {
  order: { keyword: "订单" },
  signup: { keyword: "注册" },
  error: { keyword: "报错" },
} as const;

export type FeishuChannel = keyof typeof CHANNELS;

type FeishuWebhooks = Partial<Record<FeishuChannel, string>>;

const FEISHU_TIMEOUT_MS = 5000;

function parseWebhooks(): FeishuWebhooks | null {
  try {
    const raw = process.env.FEISHU_WEBHOOKS;
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;

    return {
      order: typeof parsed.order === "string" ? parsed.order : undefined,
      signup: typeof parsed.signup === "string" ? parsed.signup : undefined,
      error: typeof parsed.error === "string" ? parsed.error : undefined,
    };
  } catch {
    return null;
  }
}

function getWebhookUrl(channel: FeishuChannel): string | null {
  const webhooks = parseWebhooks();
  const url = webhooks?.[channel];

  if (url) return url;

  if (channel === "order") {
    const fallback = process.env.FEISHU_WEBHOOK_URL;
    if (fallback) return fallback;
  }

  return null;
}

export function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at <= 0) return email;

  const local = email.slice(0, at);
  const domain = email.slice(at);

  if (local.length <= 2) {
    return `${local[0]}***${domain}`;
  }

  return `${local.slice(0, 2)}***${domain}`;
}

export async function notifyFeishu(
  channel: FeishuChannel,
  text: string,
): Promise<void> {
  const url = getWebhookUrl(channel);
  if (!url) return;

  const keyword = CHANNELS[channel].keyword;
  const finalText = text.includes(keyword)
    ? text
    : `${keyword}｜${text}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FEISHU_TIMEOUT_MS);

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        msg_type: "text",
        content: { text: finalText },
      }),
      signal: controller.signal,
    });
  } catch (error) {
    console.error(`[feishu] failed to notify channel "${channel}"`, error);
  } finally {
    clearTimeout(timeout);
  }
}
