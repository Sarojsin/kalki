/** Client-safe formatting helpers. */

export function formatRs(amount: number): string {
  return `Rs ${new Intl.NumberFormat("en-IN").format(Math.round(amount))}`;
}

export function formatKathmanduDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatKm(km: number): string {
  return `${km.toFixed(1)} km`;
}
