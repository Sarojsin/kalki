export type ChannelStatus = "sent" | "partial" | "failed" | "skipped";

export interface ChannelResult {
  status: ChannelStatus;
  attempts: number;
  error: string | null;
}

export const skipped = (reason?: string): ChannelResult => ({
  status: "skipped",
  attempts: 0,
  error: reason ?? null,
});
