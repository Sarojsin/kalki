import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { logger } from "./logger";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message);
  }
}

export function jsonError(
  status: number,
  message: string,
  code?: string
): NextResponse {
  return NextResponse.json({ error: message, code }, { status });
}

/** Parses and validates a JSON body. Returns a 400 response on failure. */
export async function parseJson<T>(
  request: Request,
  schema: ZodType<T>
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: jsonError(400, "Invalid JSON body") };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const field = first?.path.join(".") || "body";
    return {
      ok: false,
      response: jsonError(
        400,
        `${field}: ${first?.message ?? "Invalid input"}`,
        "VALIDATION_ERROR"
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

/** Wraps a route handler so unexpected errors become a logged 500. */
export function withErrorHandling<Args extends unknown[]>(
  name: string,
  handler: (...args: Args) => Promise<Response>
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) {
        return jsonError(error.status, error.message, error.code);
      }
      logger.error("route.unhandled", {
        route: name,
        error: error instanceof Error ? error.message : String(error),
      });
      return jsonError(500, "Something went wrong");
    }
  };
}
