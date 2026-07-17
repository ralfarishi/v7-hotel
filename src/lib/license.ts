import { logger } from "@/lib/logger";

/* ============================================================
   Types
   ============================================================ */

export type LicenseVerificationResult =
  | { valid: true; purchaseCode: string; buyerUsername: string; itemName: string; expiresAt: string | null }
  | { valid: false; reason: string };

export type EnvatoApiResponse = {
  buyer?: string;
  item?: { name: string };
  purchase?: { code: string; sold_at: string };
  expires_at?: string | null;
  error?: string;
};

/* ============================================================
   License Verification
   ============================================================ */

/**
 * Validates an Envato purchase code against the Envato Author API.
 *
 * - In non-production environments, any non-empty purchase code is accepted
 *   without a network call so developers can run locally without a real key.
 * - In production, the code is verified against the Envato API and the
 *   response is returned verbatim.
 */
export async function verifyEnvatoLicense(
  purchaseCode: string,
  envatoPersonalToken: string,
  nodeEnv: string = process.env.NODE_ENV ?? "development"
): Promise<LicenseVerificationResult> {
  const trimmed = purchaseCode.trim();

  if (!trimmed) {
    return { valid: false, reason: "Purchase code cannot be empty" };
  }

  // Developer-mode bypass — avoids network calls during local development
  if (nodeEnv !== "production") {
    logger.info({ purchaseCode: trimmed }, "License check bypassed — non-production environment");
    return {
      valid: true,
      purchaseCode: trimmed,
      buyerUsername: "dev-user",
      itemName: "v7 Hotel PMS (Dev Mode)",
      expiresAt: null,
    };
  }

  if (!envatoPersonalToken) {
    return { valid: false, reason: "Envato personal token is not configured" };
  }

  try {
    const response = await fetch(
      `https://api.envato.com/v3/market/author/sale?code=${encodeURIComponent(trimmed)}`,
      {
        headers: {
          Authorization: `Bearer ${envatoPersonalToken}`,
          "User-Agent": "v7-hotel-pms/1.0",
        },
      }
    );

    if (response.status === 404) {
      return { valid: false, reason: "Purchase code not found or does not belong to this item" };
    }

    if (response.status === 401) {
      return { valid: false, reason: "Envato token is invalid or expired" };
    }

    if (!response.ok) {
      logger.error({ status: response.status }, "Envato API returned unexpected status");
      return { valid: false, reason: `Envato API error: ${response.status}` };
    }

    const data = (await response.json()) as EnvatoApiResponse;

    if (data.error) {
      return { valid: false, reason: data.error };
    }

    if (!data.buyer || !data.item || !data.purchase) {
      return { valid: false, reason: "Invalid response from Envato API" };
    }

    return {
      valid: true,
      purchaseCode: data.purchase.code,
      buyerUsername: data.buyer,
      itemName: data.item.name,
      expiresAt: data.expires_at ?? null,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unexpected error during license verification";
    logger.error({ err }, "Envato license verification failed");
    return { valid: false, reason: message };
  }
}
