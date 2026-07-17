import { db } from "@/db";
import { hotelSettings } from "@/db/schema";

export type HotelSettings = {
  hotel_name: string;
  currency: string;           // e.g. "IDR"
  currency_symbol: string;    // e.g. "Rp"
  currency_locale: string;    // e.g. "id-ID"
  tax_enabled: boolean;
  tax_name: string;           // e.g. "PPN"
  tax_rate: number;           // e.g. 11.00
  tax_inclusive: boolean;
  late_checkout_time: string; // e.g. "12:00"
  late_checkout_fee_pct: number; // e.g. 50
  timezone: string;           // e.g. "Asia/Jakarta"
  booking_expiry_hours: number;

  // Policies and Cutoffs
  hotel_terms_conditions: string;
  early_checkin_full_cutoff: string;
  early_checkin_half_cutoff: string;
  late_checkout_grace_cutoff: string;
  late_checkout_half_cutoff: string;

  // Theme branding colors
  theme_primary_color: string;
  theme_secondary_color: string;
  theme_accent_color: string;
  theme_background_color: string;
  theme_surface_color: string;
  theme_foreground_color: string;
  theme_muted_color: string;
  theme_border_color: string;

  // Logo assets
  logo_url: string;
  invoice_logo_url: string;
  invoice_format: string;
  booking_ref_format: string;

  // Contact details
  contact_phone: string;
  contact_email: string;
  contact_address: string;
  contact_maps_embed: string;

  // Custom script injection
  custom_head_scripts: string;
  custom_body_scripts: string;

  // SEO configuration
  seo_meta_title: string;
  seo_meta_description: string;
  seo_meta_keywords: string;
  seo_meta_image: string;
  seo_favicon_url: string;

  // Landing Page CMS JSON strings
  cms_hero_section: string;
  cms_philosophy_section: string;
  cms_testimonials: string;
  cms_destinations: string;

  // Payment gateway
  payment_gateway: "stripe" | "midtrans" | "disabled";
  stripe_publishable_key: string;
  stripe_secret_key: string;
  stripe_webhook_secret: string;
  midtrans_client_key: string;
  midtrans_server_key: string;
  midtrans_is_production: boolean;

  // Dynamic Resend mailer config (overrides env vars when non-empty)
  resend_api_key_override: string;
  resend_from_email_override: string;

  // Turnstile
  turnstile_site_key_override: string;
};

// In-memory cache variables (5-minute expiry)
let cachedSettings: HotelSettings | null = null;
let cacheExpiry: number = 0;

/**
 * Programmatically clear the settings cache.
 */
export function clearSettingsCache(): void {
  cachedSettings = null;
  cacheExpiry = 0;
}

/**
 * Fetches all hotel settings from the database and returns them as a structured, typed object.
 * Caches settings in memory for 5 minutes to minimize database roundtrips.
 */
export async function getSettings(bypassCache = false): Promise<HotelSettings> {
  const now = Date.now();
  if (!bypassCache && cachedSettings && now < cacheExpiry) {
    return cachedSettings;
  }

  let rows: any[] = [];
  try {
    rows = await db.select().from(hotelSettings);
  } catch (err) {
    // If table doesn't exist (e.g. fresh database before installer runs),
    // we catch the error and proceed with empty rows so default settings are applied.
    console.warn("Could not fetch hotel_settings. Proceeding with defaults.");
  }

  const settings: Partial<HotelSettings> = {
    hotel_name: "v7 Hotel",
    currency: "IDR",
    currency_symbol: "Rp",
    currency_locale: "id-ID",
    tax_enabled: true,
    tax_name: "PPN",
    tax_rate: 11.00,
    tax_inclusive: false,
    late_checkout_time: "12:00",
    late_checkout_fee_pct: 50,
    timezone: "Asia/Jakarta",
    booking_expiry_hours: 24,

    hotel_terms_conditions: "Standard hotel policies apply.",
    early_checkin_full_cutoff: "06:00",
    early_checkin_half_cutoff: "10:00",
    late_checkout_grace_cutoff: "13:00",
    late_checkout_half_cutoff: "18:00",

    // Branding defaults
    theme_primary_color: "#6B3F26",
    theme_secondary_color: "#3B2314",
    theme_accent_color: "#A0522D",
    theme_background_color: "#F2EDE4",
    theme_surface_color: "#E4DDD2",
    theme_foreground_color: "#FDFAF5",
    theme_muted_color: "#8A7060",
    theme_border_color: "#D4C9BB",

    logo_url: "",
    invoice_logo_url: "",
    invoice_format: "INV/{YYYYMMDD}/{NUM:6}",
    booking_ref_format: "HTL-{MIX:6}",

    contact_phone: "+628123456789",
    contact_email: "hello@v7hotel.com",
    contact_address: "Jl. Sunset Road No. 7, Seminyak, Bali",
    contact_maps_embed: "",

    custom_head_scripts: "",
    custom_body_scripts: "",

    seo_meta_title: "v7 Hotel - Boutique Hotel & Stay",
    seo_meta_description: "Welcome to v7 Hotel, your luxury stay boutique hotel.",
    seo_meta_keywords: "hotel, boutique hotel, v7 hotel, luxury stay",
    seo_meta_image: "",
    seo_favicon_url: "",

    cms_hero_section: "",
    cms_philosophy_section: "",
    cms_testimonials: "",
    cms_destinations: "",

    // Payment gateway defaults
    payment_gateway: "disabled",
    stripe_publishable_key: "",
    stripe_secret_key: "",
    stripe_webhook_secret: "",
    midtrans_client_key: "",
    midtrans_server_key: "",
    midtrans_is_production: false,

    // Mailer overrides (empty = use env vars)
    resend_api_key_override: "",
    resend_from_email_override: "",

    // Turnstile override (empty = use env vars)
    turnstile_site_key_override: "",
  };

  const BOOLEAN_KEYS = new Set(["tax_enabled", "tax_inclusive", "midtrans_is_production"]);
  const NUMERIC_KEYS = new Set(["tax_rate", "late_checkout_fee_pct", "booking_expiry_hours"]);

  for (const row of rows) {
    const { key, value } = row;
    if (BOOLEAN_KEYS.has(key)) {
      (settings as Record<string, boolean>)[key] = value === "true";
    } else if (NUMERIC_KEYS.has(key)) {
      (settings as Record<string, number>)[key] = parseFloat(value);
    } else {
      (settings as Record<string, string>)[key] = value;
    }
  }

  cachedSettings = settings as HotelSettings;
  cacheExpiry = now + 5 * 60 * 1000; // 5 minutes cache

  return cachedSettings;
}
