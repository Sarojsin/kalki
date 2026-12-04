type Level = "debug" | "info" | "warn" | "error";

const LEVELS: Record<Level, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const minimum = LEVELS[(process.env.LOG_LEVEL as Level) ?? "info"] ?? 20;

function write(level: Level, message: string, fields?: Record<string, unknown>) {
  if (LEVELS[level] < minimum) return;

  const entry = {
    level,
    message,
    time: new Date().toISOString(),
    ...fields,
  };

  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

/**
 * Structured JSON logger.
 *
 * Never pass customer PII (name, phone, address, note, payment proof URL).
 * Log identifiers instead: orderId, event, channel, status, durationMs.
 */
export const logger = {
  debug: (message: string, fields?: Record<string, unknown>) =>
    write("debug", message, fields),
  info: (message: string, fields?: Record<string, unknown>) =>
    write("info", message, fields),
  warn: (message: string, fields?: Record<string, unknown>) =>
    write("warn", message, fields),
  error: (message: string, fields?: Record<string, unknown>) =>
    write("error", message, fields),
};
