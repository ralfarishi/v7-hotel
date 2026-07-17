"use client";

import { useState } from "react";
import { InfoCircle, Key, Eye, EyeClosed } from "iconoir-react";
import { Button } from "@/components/ui/button";

type HotelSettingRow = {
  key: string;
  value: string;
  description: string | null;
};

interface IntegrationsClientProps {
  settings: HotelSettingRow[];
  onSave: (updatedSettings: Record<string, string>) => Promise<unknown>;
  isSaving: boolean;
}

export function IntegrationsClient({ settings, onSave, isSaving }: IntegrationsClientProps) {
  const getValue = (key: string) => settings.find((s) => s.key === key)?.value || "";

  // Payment gateways
  const [gateway, setGateway] = useState(() => getValue("payment_gateway") || "disabled");
  const [stripePublishable, setStripePublishable] = useState(() => getValue("stripe_publishable_key"));
  const [stripeSecret, setStripeSecret] = useState(() => getValue("stripe_secret_key"));
  const [stripeWebhook, setStripeWebhook] = useState(() => getValue("stripe_webhook_secret"));
  
  const [midtransClient, setMidtransClient] = useState(() => getValue("midtrans_client_key"));
  const [midtransServer, setMidtransServer] = useState(() => getValue("midtrans_server_key"));
  const [midtransIsProduction, setMidtransIsProduction] = useState(() => getValue("midtrans_is_production") === "true");

  // Mailer
  const [resendApiKey, setResendApiKey] = useState(() => getValue("resend_api_key_override"));
  const [resendFromEmail, setResendFromEmail] = useState(() => getValue("resend_from_email_override"));

  // Turnstile
  const [turnstileSiteKey, setTurnstileSiteKey] = useState(() => getValue("turnstile_site_key_override"));

  // UI state for showing/hiding secrets
  const [showStripeSecret, setShowStripeSecret] = useState(false);
  const [showStripeWebhook, setShowStripeWebhook] = useState(false);
  const [showMidtransServer, setShowMidtransServer] = useState(false);
  const [showResendApi, setShowResendApi] = useState(false);

  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    const payload: Record<string, string> = {
      payment_gateway: gateway,
      stripe_publishable_key: stripePublishable,
      stripe_secret_key: stripeSecret,
      stripe_webhook_secret: stripeWebhook,
      midtrans_client_key: midtransClient,
      midtrans_server_key: midtransServer,
      midtrans_is_production: String(midtransIsProduction),
      resend_api_key_override: resendApiKey,
      resend_from_email_override: resendFromEmail,
      turnstile_site_key_override: turnstileSiteKey,
    };

    try {
      await onSave(payload);
      setStatus({ type: "success", text: "Integrations configuration saved successfully." });
    } catch (err: any) {
      setStatus({ type: "error", text: err.message || "Failed to save settings." });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-4xl w-full">
      {status && (
        <div
          className={`p-4 rounded-card text-xs font-bold flex items-center gap-2 shadow-sm ${
            status.type === "success"
              ? "bg-success text-foreground"
              : "bg-danger text-foreground"
          }`}
        >
          <InfoCircle className="size-4 shrink-0 text-foreground" />
          {status.text}
        </div>
      )}

      {/* Payment Gateway Settings */}
      <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2 flex items-center gap-1.5">
          <Key className="size-4" /> Pluggable Payment Gateways
        </h3>
        
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-e326fe" className="text-[10px] uppercase tracking-wider text-muted font-bold">Active Gateway</label>
          <select id="field-e326fe"
            value={gateway}
            onChange={(e) => setGateway(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary max-w-xs"
          >
            <option value="disabled">Simulated / Disabled</option>
            <option value="stripe">Stripe Payments</option>
            <option value="midtrans">Midtrans Checkout</option>
          </select>
        </div>

        {/* Stripe Fields */}
        {gateway === "stripe" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border/30 pt-4 mt-2 animate-fadeIn">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="field-541d39" className="text-[10px] uppercase tracking-wider text-muted font-bold">Stripe Publishable Key</label>
              <input id="field-541d39"
                type="text"
                value={stripePublishable}
                onChange={(e) => setStripePublishable(e.target.value)}
                placeholder="pk_live_..."
                className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
                required
              />
            </div>
            
            <div className="flex flex-col gap-1.5 relative">
              <label htmlFor="field-it4i6w" className="text-[10px] uppercase tracking-wider text-muted font-bold">Stripe Secret Key</label>
              <div className="relative flex items-center">
                <input id="field-it4i6w"
                  type={showStripeSecret ? "text" : "password"}
                  value={stripeSecret}
                  onChange={(e) => setStripeSecret(e.target.value)}
                  placeholder="sk_live_..."
                  className="bg-background border border-border/70 rounded-input pl-3 pr-10 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
                  required
                />
                <button
                  type="button"
                  aria-label={showStripeSecret ? "Hide Stripe Secret Key" : "Show Stripe Secret Key"}
                  onClick={() => setShowStripeSecret(!showStripeSecret)}
                  className="absolute right-3 text-muted hover:text-secondary"
                >
                  {showStripeSecret ? <EyeClosed className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 relative">
              <label htmlFor="field-zli523" className="text-[10px] uppercase tracking-wider text-muted font-bold">Stripe Webhook Secret</label>
              <div className="relative flex items-center">
                <input id="field-zli523"
                  type={showStripeWebhook ? "text" : "password"}
                  value={stripeWebhook}
                  onChange={(e) => setStripeWebhook(e.target.value)}
                  placeholder="whsec_..."
                  className="bg-background border border-border/70 rounded-input pl-3 pr-10 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
                  required
                />
                <button
                  type="button"
                  aria-label={showStripeWebhook ? "Hide Stripe Webhook Secret" : "Show Stripe Webhook Secret"}
                  onClick={() => setShowStripeWebhook(!showStripeWebhook)}
                  className="absolute right-3 text-muted hover:text-secondary"
                >
                  {showStripeWebhook ? <EyeClosed className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Midtrans Fields */}
        {gateway === "midtrans" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border/30 pt-4 mt-2 animate-fadeIn">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="field-846adc" className="text-[10px] uppercase tracking-wider text-muted font-bold">Midtrans Client Key</label>
              <input id="field-846adc"
                type="text"
                value={midtransClient}
                onChange={(e) => setMidtransClient(e.target.value)}
                placeholder="SB-Mid-client-..."
                className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
                required
              />
            </div>
            
            <div className="flex flex-col gap-1.5 relative">
              <label htmlFor="field-fna0o0" className="text-[10px] uppercase tracking-wider text-muted font-bold">Midtrans Server Key</label>
              <div className="relative flex items-center">
                <input id="field-fna0o0"
                  type={showMidtransServer ? "text" : "password"}
                  value={midtransServer}
                  onChange={(e) => setMidtransServer(e.target.value)}
                  placeholder="SB-Mid-server-..."
                  className="bg-background border border-border/70 rounded-input pl-3 pr-10 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
                  required
                />
                <button
                  type="button"
                  aria-label={showMidtransServer ? "Hide Midtrans Server Key" : "Show Midtrans Server Key"}
                  onClick={() => setShowMidtransServer(!showMidtransServer)}
                  className="absolute right-3 text-muted hover:text-secondary"
                >
                  {showMidtransServer ? <EyeClosed className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 justify-end pb-1.5">
              <label className="flex items-center gap-2 text-xs text-secondary font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={midtransIsProduction}
                  onChange={(e) => setMidtransIsProduction(e.target.checked)}
                  className="size-4 accent-primary rounded border-border"
                />
                Enable Production Mode (Unchecked = Sandbox)
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Resend Email Configuration */}
      <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
          Resend Transactional Mailer (Overrides)
        </h3>
        <p className="text-[11px] text-muted -mt-2">
          By default, emails are routed using server environment variables (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`). You can override them here to change keys without redeploying.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5 relative">
            <label htmlFor="field-resend-api-key" className="text-[10px] uppercase tracking-wider text-muted font-bold">Resend API Key Override</label>
            <div className="relative flex items-center">
              <input
                id="field-resend-api-key"
                type={showResendApi ? "text" : "password"}
                value={resendApiKey}
                onChange={(e) => setResendApiKey(e.target.value)}
                placeholder="re_..."
                className="bg-background border border-border/70 rounded-input pl-3 pr-10 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
              />
              <button
                type="button"
                onClick={() => setShowResendApi(!showResendApi)}
                className="absolute right-3 text-muted hover:text-secondary"
                aria-label={showResendApi ? "Hide API key" : "Show API key"}
              >
                {showResendApi ? <EyeClosed className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="field-resend-from-email" className="text-[10px] uppercase tracking-wider text-muted font-bold">From Email Address Override</label>
            <input id="field-resend-from-email"
              type="text"
              value={resendFromEmail}
              onChange={(e) => setResendFromEmail(e.target.value)}
              placeholder="e.g. hello@myhotel.com"
              className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            />
          </div>
        </div>
      </div>

      {/* Cloudflare Turnstile Configuration */}
      <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
          Cloudflare Turnstile CAPTCHA Site Key
        </h3>
        <p className="text-[11px] text-muted -mt-2">
          Overrides the public Turnstile site key shown on guest-facing booking checkout. Leave empty to use system environment default.
        </p>
        
        <div className="flex flex-col gap-1.5 max-w-md">
          <label htmlFor="field-9102e1" className="text-[10px] uppercase tracking-wider text-muted font-bold">Turnstile Site Key Override</label>
          <input id="field-9102e1"
            type="text"
            value={turnstileSiteKey}
            onChange={(e) => setTurnstileSiteKey(e.target.value)}
            placeholder="1x00000000000000000000AA"
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end border-t border-border/30 pt-6">
        <Button type="submit" disabled={isSaving} className="w-full sm:w-auto px-8">
          {isSaving ? "Saving Integrations..." : "Save Integrations"}
        </Button>
      </div>
    </form>
  );
}
