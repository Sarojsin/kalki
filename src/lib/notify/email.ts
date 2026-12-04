import { logger } from "../logger";
import { skipped, type ChannelResult } from "./types";

const TIMEOUT_MS = 8000;

export interface EmailPayload {
  subject: string;
  html: string;
  text: string;
}

function fromAddress(): string {
  return (
    process.env.RESEND_FROM ||
    "Kalki Store <onboarding@resend.dev>"
  );
}

/**
 * Sends an owner alert through Resend's REST API.
 *
 * With `onboarding@resend.dev` Resend only delivers to the account owner's
 * own address, which is exactly this use case. Verify a domain before launch
 * to improve deliverability.
 */
export async function sendEmail(
  payload: EmailPayload,
  to: string | undefined,
  enabled: boolean
): Promise<ChannelResult> {
  if (!enabled) return skipped("email disabled");

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return skipped("resend not configured");
  if (!to) return skipped("owner email not configured");

  let lastError: string | null = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress(),
          to: [to],
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
      }

      return { status: "sent", attempts: attempt, error: null };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt === 1) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }

  logger.warn("email.failed", { error: lastError });
  return { status: "failed", attempts: 2, error: lastError };
}
