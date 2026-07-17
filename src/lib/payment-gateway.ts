import type { HotelSettings } from "@/lib/settings";
import { logger } from "@/lib/logger";

/* ============================================================
   Shared result types
   ============================================================ */

export type GuestDetails = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export type PaymentSessionResult = {
  token: string;
  redirectUrl: string;
  referenceId: string;
  /** Provider-specific raw response for logging/debugging */
  raw?: Record<string, unknown>;
};

export type PaymentVerificationResult = {
  status: "pending" | "success" | "failed" | "expired";
  rawStatus: string;
  referenceId: string;
};

export type RefundResult = {
  refundId: string;
  status: "success" | "failed";
  message?: string;
};

/* ============================================================
   Adapter interface
   ============================================================ */

export interface PaymentGatewayAdapter {
  readonly name: string;

  createPaymentSession(
    bookingId: string,
    amount: number,
    guestDetails: GuestDetails
  ): Promise<PaymentSessionResult>;

  verifyPayment(referenceId: string): Promise<PaymentVerificationResult>;

  refundPayment(referenceId: string, amount: number): Promise<RefundResult>;
}

/* ============================================================
   Stripe adapter
   ============================================================ */

export class StripeAdapter implements PaymentGatewayAdapter {
  readonly name = "stripe" as const;

  constructor(
    private readonly secretKey: string,
    private readonly publishableKey: string
  ) {
    if (!secretKey) throw new Error("StripeAdapter: secretKey is required");
    if (!publishableKey) throw new Error("StripeAdapter: publishableKey is required");
  }

  async createPaymentSession(
    bookingId: string,
    amount: number,
    guestDetails: GuestDetails
  ): Promise<PaymentSessionResult> {
    // amount in smallest currency unit (cents/pence/etc.)
    const amountInCents = Math.round(amount * 100);
    const referenceId = `pi_${bookingId.replace(/-/g, "").substring(0, 16)}_${Date.now()}`;

    const body = new URLSearchParams({
      amount: String(amountInCents),
      currency: "usd",
      "metadata[booking_id]": bookingId,
      "metadata[guest_email]": guestDetails.email,
      "receipt_email": guestDetails.email,
    });

    const response = await fetch("https://api.stripe.com/v1/payment_intents", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const errText = await response.text();
      logger.error({ status: response.status, error: errText }, "Stripe createPaymentSession failed");
      throw new Error(`Stripe API error: ${response.status}`);
    }

    const data = (await response.json()) as {
      id: string;
      client_secret: string;
      status: string;
    };

    return {
      token: data.client_secret,
      redirectUrl: `/booking/stripe-payment?pi=${data.id}&pk=${this.publishableKey}`,
      referenceId: data.id ?? referenceId,
      raw: data as Record<string, unknown>,
    };
  }

  async verifyPayment(referenceId: string): Promise<PaymentVerificationResult> {
    const response = await fetch(
      `https://api.stripe.com/v1/payment_intents/${referenceId}`,
      {
        headers: { Authorization: `Bearer ${this.secretKey}` },
      }
    );

    if (!response.ok) {
      logger.error({ referenceId }, "Stripe verifyPayment failed");
      return { status: "failed", rawStatus: "error", referenceId };
    }

    const data = (await response.json()) as { status: string };
    const statusMap: Record<string, PaymentVerificationResult["status"]> = {
      succeeded: "success",
      processing: "pending",
      requires_payment_method: "failed",
      canceled: "expired",
    };

    return {
      status: statusMap[data.status] ?? "pending",
      rawStatus: data.status,
      referenceId,
    };
  }

  async refundPayment(referenceId: string, amount: number): Promise<RefundResult> {
    const amountInCents = Math.round(amount * 100);

    const body = new URLSearchParams({
      payment_intent: referenceId,
      amount: String(amountInCents),
    });

    const response = await fetch("https://api.stripe.com/v1/refunds", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const errText = await response.text();
      logger.error({ referenceId, error: errText }, "Stripe refund failed");
      return { refundId: "", status: "failed", message: errText };
    }

    const data = (await response.json()) as { id: string; status: string };
    return {
      refundId: data.id,
      status: data.status === "succeeded" ? "success" : "failed",
    };
  }
}

/* ============================================================
   Midtrans adapter
   ============================================================ */

export class MidtransAdapter implements PaymentGatewayAdapter {
  readonly name = "midtrans" as const;

  private readonly baseUrl: string;

  constructor(
    private readonly serverKey: string,
    private readonly clientKey: string,
    isProduction: boolean
  ) {
    if (!serverKey) throw new Error("MidtransAdapter: serverKey is required");
    if (!clientKey) throw new Error("MidtransAdapter: clientKey is required");
    this.baseUrl = isProduction
      ? "https://app.midtrans.com"
      : "https://app.sandbox.midtrans.com";
  }

  private get authHeader(): string {
    return `Basic ${Buffer.from(`${this.serverKey}:`).toString("base64")}`;
  }

  async createPaymentSession(
    bookingId: string,
    amount: number,
    guestDetails: GuestDetails
  ): Promise<PaymentSessionResult> {
    const orderId = `HTL-${bookingId.substring(0, 8)}-${Date.now()}`;

    const payload = {
      transaction_details: {
        order_id: orderId,
        gross_amount: Math.round(amount),
      },
      customer_details: {
        first_name: guestDetails.firstName,
        last_name: guestDetails.lastName,
        email: guestDetails.email,
        phone: guestDetails.phone,
      },
    };

    const response = await fetch(`${this.baseUrl}/snap/v1/transactions`, {
      method: "POST",
      headers: {
        Authorization: this.authHeader,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      logger.error({ status: response.status, error: errText }, "Midtrans createPaymentSession failed");
      throw new Error(`Midtrans API error: ${response.status}`);
    }

    const data = (await response.json()) as { token: string; redirect_url: string };

    return {
      token: data.token,
      redirectUrl: data.redirect_url,
      referenceId: orderId,
      raw: data as Record<string, unknown>,
    };
  }

  async verifyPayment(referenceId: string): Promise<PaymentVerificationResult> {
    const response = await fetch(
      `${this.baseUrl}/v2/${referenceId}/status`,
      { headers: { Authorization: this.authHeader } }
    );

    if (!response.ok) {
      logger.error({ referenceId }, "Midtrans verifyPayment failed");
      return { status: "failed", rawStatus: "error", referenceId };
    }

    const data = (await response.json()) as {
      transaction_status: string;
      fraud_status?: string;
    };

    const txStatus = data.transaction_status;
    let status: PaymentVerificationResult["status"] = "pending";

    if (txStatus === "settlement" || txStatus === "capture") {
      status = data.fraud_status === "accept" || !data.fraud_status ? "success" : "failed";
    } else if (txStatus === "deny" || txStatus === "cancel" || txStatus === "failure") {
      status = "failed";
    } else if (txStatus === "expire") {
      status = "expired";
    }

    return { status, rawStatus: txStatus, referenceId };
  }

  async refundPayment(referenceId: string, amount: number): Promise<RefundResult> {
    const refundId = `REF-${referenceId}-${Date.now()}`;

    const response = await fetch(`${this.baseUrl}/v2/${referenceId}/refund`, {
      method: "POST",
      headers: {
        Authorization: this.authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        refund_key: refundId,
        amount: Math.round(amount),
        reason: "Customer requested refund",
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      logger.error({ referenceId, error: errText }, "Midtrans refund failed");
      return { refundId: "", status: "failed", message: errText };
    }

    const data = (await response.json()) as { refund_key?: string };
    return { refundId: data.refund_key ?? refundId, status: "success" };
  }
}

/* ============================================================
   Disabled / no-op adapter (when gateway is set to "disabled")
   ============================================================ */

export class DisabledGatewayAdapter implements PaymentGatewayAdapter {
  readonly name = "disabled" as const;

  async createPaymentSession(
    bookingId: string,
    amount: number,
    _guestDetails: GuestDetails
  ): Promise<PaymentSessionResult> {
    void _guestDetails;
    const uuid = crypto.randomUUID();
    const referenceId = `PAY-${bookingId.substring(0, 8)}-${uuid.substring(0, 8)}`;
    return {
      token: `sim-token-${crypto.randomUUID()}`,
      redirectUrl: `/booking/payment-simulation?ref=${referenceId}&amount=${amount}`,
      referenceId,
    };
  }

  async verifyPayment(referenceId: string): Promise<PaymentVerificationResult> {
    return { status: "success", rawStatus: "simulated", referenceId };
  }

  async refundPayment(_referenceId: string, _amount: number): Promise<RefundResult> {
    void _referenceId;
    void _amount;
    return {
      refundId: `REF-SIM-${crypto.randomUUID().substring(0, 8).toUpperCase()}`,
      status: "success",
    };
  }
}

/* ============================================================
   Factory: resolve active gateway from DB settings
   ============================================================ */

/**
 * Builds the correct PaymentGatewayAdapter based on the `payment_gateway`
 * setting stored in the database. Falls back to DisabledGatewayAdapter when
 * credentials are missing or the gateway is set to "disabled".
 */
export function resolvePaymentGateway(settings: HotelSettings): PaymentGatewayAdapter {
  switch (settings.payment_gateway) {
    case "stripe": {
      if (!settings.stripe_secret_key || !settings.stripe_publishable_key) {
        logger.warn("Stripe selected but credentials are missing — falling back to disabled gateway");
        return new DisabledGatewayAdapter();
      }
      return new StripeAdapter(settings.stripe_secret_key, settings.stripe_publishable_key);
    }

    case "midtrans": {
      if (!settings.midtrans_server_key || !settings.midtrans_client_key) {
        logger.warn("Midtrans selected but credentials are missing — falling back to disabled gateway");
        return new DisabledGatewayAdapter();
      }
      return new MidtransAdapter(
        settings.midtrans_server_key,
        settings.midtrans_client_key,
        settings.midtrans_is_production
      );
    }

    default:
      return new DisabledGatewayAdapter();
  }
}
