import pino from "pino";
import { env } from "@/env";

/**
 * Structured logger using pino.
 * Logs JSON on production, pretty-prints in development.
 */
const globalForPino = globalThis as unknown as {
  pinoLogger: pino.Logger | undefined;
};

export const logger =
  globalForPino.pinoLogger ??
  pino({
    level: env.NODE_ENV === "development" ? "debug" : "info",
    transport:
      env.NODE_ENV === "development"
        ? {
            target: "pino-pretty",
            options: {
              colorize: true,
            },
          }
        : undefined,
  });

if (env.NODE_ENV !== "production") globalForPino.pinoLogger = logger;
