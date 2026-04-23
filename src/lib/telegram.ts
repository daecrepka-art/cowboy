/* =========================================================================
   Telegram Bot API sender
   -------------------------------------------------------------------------
   Required env (put in .env.local):
     VITE_TELEGRAM_BOT_TOKEN=<botfather-token>
     VITE_TELEGRAM_CHAT_ID=<id of recipient or @channel>

   Target operator: https://t.me/Scallymeladze
   To receive DMs, chat_id must be the numeric id of that user (send any
   message to the bot first, then read /getUpdates). For a channel, use
   the @username directly.

   NOTE: Shipping the bot token to the browser is OK only for low-traffic
   personal bots. For production move this call behind a small backend
   (Supabase Edge Function, Cloudflare Worker, etc.).
   ========================================================================= */

export type Lead = {
  name: string;
  contact: string;
  message?: string;
  source?: string;
};

const TOKEN = (import.meta.env.VITE_TELEGRAM_BOT_TOKEN || "").trim();
const CHAT_ID = (import.meta.env.VITE_TELEGRAM_CHAT_ID || "").trim();

export const isTelegramConfigured = (): boolean => Boolean(TOKEN && CHAT_ID);

function esc(s: string): string {
  return s.replace(/[&<>]/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;",
  );
}

export function formatLead(lead: Lead): string {
  const lines = [
    "<b>🤠 Новая заявка — Нейро-Салун</b>",
    "",
    `<b>Стрелок:</b> ${esc(lead.name)}`,
    `<b>Связь:</b> ${esc(lead.contact)}`,
  ];
  if (lead.message) lines.push(`<b>Послание:</b>\n${esc(lead.message)}`);
  if (lead.source) lines.push("", `<i>источник: ${esc(lead.source)}</i>`);
  lines.push(
    "",
    `<i>${new Date().toLocaleString("ru-RU", {
      timeZone: "Europe/Moscow",
    })} MSK</i>`,
  );
  return lines.join("\n");
}

export async function sendLead(lead: Lead): Promise<void> {
  if (!isTelegramConfigured()) {
    throw new Error(
      "Telegram не настроен: добавь VITE_TELEGRAM_BOT_TOKEN и VITE_TELEGRAM_CHAT_ID в .env.local",
    );
  }

  const body = {
    chat_id: CHAT_ID,
    text: formatLead(lead),
    parse_mode: "HTML" as const,
    disable_web_page_preview: true,
  };

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 10_000);

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      },
    );

    const data: { ok: boolean; description?: string } = await res.json().catch(() => ({ ok: false }));
    if (!res.ok || !data.ok) {
      throw new Error(
        data.description || `Telegram API ${res.status} ${res.statusText}`,
      );
    }
  } finally {
    clearTimeout(timeout);
  }
}
