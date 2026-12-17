import { logger } from "../logger";
import { skipped, type ChannelResult } from "./types";

const TIMEOUT_MS = 5000;
const DOCUMENT_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 500;

export interface TelegramTarget {
  token: string;
  chatId: string;
}

function resolveTarget(target?: TelegramTarget): TelegramTarget | null {
  if (target) {
    return target.token && target.chatId ? target : null;
  }
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  return token && chatId ? { token, chatId } : null;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendChunk(token: string, chatId: string, text: string) {
  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Telegram ${response.status}: ${body.slice(0, 200)}`);
  }
}

async function sendChunkWithRetry(
  token: string,
  chatId: string,
  text: string
): Promise<{ ok: boolean; attempts: number; error: string | null }> {
  let lastError: string | null = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await sendChunk(token, chatId, text);
      return { ok: true, attempts: attempt, error: null };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt === 1) await sleep(RETRY_DELAY_MS);
    }
  }

  return { ok: false, attempts: 2, error: lastError };
}

/**
 * Sends every chunk in order. Returns the truthful aggregate outcome so the
 * dashboard never claims a notification was delivered when it was not.
 */
export async function sendTelegram(
  chunks: string[],
  enabled: boolean,
  target?: TelegramTarget
): Promise<ChannelResult> {
  if (!enabled) return skipped("telegram disabled");

  const resolved = resolveTarget(target);
  if (!resolved) return skipped("telegram not configured");

  let delivered = 0;
  let attempts = 0;
  let lastError: string | null = null;

  for (const chunk of chunks) {
    const result = await sendChunkWithRetry(
      resolved.token,
      resolved.chatId,
      chunk
    );
    attempts = Math.max(attempts, result.attempts);
    if (result.ok) delivered += 1;
    else lastError = result.error;
  }

  if (delivered === chunks.length) {
    return { status: "sent", attempts, error: null };
  }
  if (delivered > 0) {
    return { status: "partial", attempts, error: lastError };
  }

  logger.warn("telegram.failed", { attempts, error: lastError });
  return { status: "failed", attempts, error: lastError };
}

/**
 * Sends a document (e.g. the PDF invoice) with an optional HTML caption.
 */
export async function sendTelegramDocument(
  file: { filename: string; data: Uint8Array },
  caption: string,
  enabled: boolean,
  target?: TelegramTarget
): Promise<ChannelResult> {
  if (!enabled) return skipped("telegram disabled");

  const resolved = resolveTarget(target);
  if (!resolved) return skipped("telegram not configured");

  let lastError: string | null = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const form = new FormData();
      form.append("chat_id", resolved.chatId);
      if (caption) {
        form.append("caption", caption);
        form.append("parse_mode", "HTML");
      }
      // Copy into a fresh ArrayBuffer so the Blob part type is satisfied.
      const bytes = new Uint8Array(file.data.byteLength);
      bytes.set(file.data);
      form.append(
        "document",
        new Blob([bytes.buffer], { type: "application/pdf" }),
        file.filename
      );

      const response = await fetch(
        `https://api.telegram.org/bot${resolved.token}/sendDocument`,
        {
          method: "POST",
          body: form,
          signal: AbortSignal.timeout(DOCUMENT_TIMEOUT_MS),
        }
      );

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        throw new Error(`Telegram ${response.status}: ${body.slice(0, 200)}`);
      }
      return { status: "sent", attempts: attempt, error: null };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt === 1) await sleep(RETRY_DELAY_MS);
    }
  }

  logger.warn("telegram.document_failed", { error: lastError });
  return { status: "failed", attempts: 2, error: lastError };
}
