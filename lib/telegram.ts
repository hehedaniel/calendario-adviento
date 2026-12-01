import "server-only";

// Aviso por Telegram (opcional): TELEGRAM_TOKEN del bot y TELEGRAM_CHAT_ID de tu chat.
const TOKEN = (process.env.TELEGRAM_TOKEN || "").trim();
const CHAT = (process.env.TELEGRAM_CHAT_ID || "").trim();
export const telegramConfigurado = () => !!(TOKEN && CHAT);

export async function telegram(texto: string): Promise<void> {
  if (!telegramConfigurado()) return;
  try {
    await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT, text: texto, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {}
}
