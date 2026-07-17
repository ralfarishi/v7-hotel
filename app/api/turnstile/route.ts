import { NextResponse } from "next/server";
import { env } from "@/env";
import { logger } from "@/lib/logger";

/**
 * Verifies Cloudflare Turnstile CAPTCHA token submitted by the booking form.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { token } = body;

    if (!token) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Turnstile token is required" } },
        { status: 400 }
      );
    }

    const verifyResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: token,
        }),
      }
    );

    const data = await verifyResponse.json();

    if (!data.success) {
      logger.warn({ data }, "Turnstile verification failed");
      return NextResponse.json(
        { success: false, error: data["error-codes"] || "CAPTCHA verification failed" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error(err, "Turnstile verification error");
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } },
      { status: 500 }
    );
  }
}
