import "server-only";
import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { env } from "@/server/env";
import * as schema from "@/server/db/schema";

type Database = ReturnType<typeof drizzle<typeof schema>>;

/** Errors raised before a connection is established, so the query never reached Neon and is safe to resend. */
const CONNECT_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "UND_ERR_CONNECT_TIMEOUT",
]);
const MAX_ATTEMPTS = 3;

function connectErrorCode(error: unknown): string | undefined {
  const cause = error instanceof Error ? (error.cause as { code?: unknown } | undefined) : undefined;
  return typeof cause?.code === "string" ? cause.code : undefined;
}

/** Retries transient connection failures (flaky networks, Neon waking from suspend) with a short backoff. */
async function fetchWithRetry(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fetch(input, init);
    } catch (error) {
      const code = connectErrorCode(error);
      if (attempt >= MAX_ATTEMPTS || !code || !CONNECT_ERROR_CODES.has(code)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempt - 1)));
    }
  }
}

neonConfig.fetchFunction = fetchWithRetry;

let instance: Database | undefined;

/** Lazily created Drizzle client over the Neon serverless HTTP driver. */
export function db(): Database {
  instance ??= drizzle({ client: neon(env().DATABASE_URL), schema });
  return instance;
}

export { schema };
