import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getSettings, clearSettingsCache } from "@/lib/settings";
import { updateHotelSettings, verifyLicenseAction } from "@/actions/settings";
import { generateMetadata } from "../../app/layout"; // Import generateMetadata from layout
import { db } from "@/db";
import { createClient } from "@/lib/supabase/server";
import { verifyEnvatoLicense } from "@/lib/license";

vi.mock("@/lib/license", () => ({
  verifyEnvatoLicense: vi.fn(),
}));

// Mock dependencies
vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock layout font imports to prevent vitest failures with next/font
vi.mock("next/font/google", () => ({
  Cormorant_Garamond: () => ({ variable: "cormorant-var" }),
  Inter: () => ({ variable: "inter-var" }),
  JetBrains_Mono: () => ({ variable: "mono-var" }),
}));

describe("Branding Settings & Hex Validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("updateHotelSettings Hex Validation", () => {
    it("allows valid 3-digit and 6-digit hex color formats", async () => {
      // Mock auth and profile gates
      const mockSupabase = {
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: "admin-id" } }, error: null }),
        },
      };
      (createClient as any).mockResolvedValue(mockSupabase);

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ id: "admin-id", role: "admin" }]),
          }),
        }),
      });

      const mockInsertValues = vi.fn().mockResolvedValue([]);
      (db.insert as any).mockImplementation(() => ({
        values: mockInsertValues.mockReturnValue({
          onConflictDoUpdate: vi.fn().mockResolvedValue([]),
        }),
      }));

      // Test valid colors
      const validInput = {
        theme_primary_color: "#6B3F26",
        theme_secondary_color: "#abc",
        theme_accent_color: "#F0F0F0",
      };

      const result = await updateHotelSettings(validInput);
      expect(result.data?.success).toBe(true);
      expect(mockInsertValues).toHaveBeenCalled();
    });

    it("rejects invalid hex color formats", async () => {
      // Test invalid color inputs
      const invalidInputs = [
        { theme_primary_color: "6B3F26" },      // missing hash symbol
        { theme_primary_color: "#GGGGGG" },     // invalid hex characters
        { theme_primary_color: "#12" },         // too short
        { theme_primary_color: "#12345" },      // invalid length (5 digits)
        { theme_primary_color: "#1234567" },    // too long
      ];

      for (const input of invalidInputs) {
        const result = await updateHotelSettings(input);
        expect(result.error?.code).toBe("VALIDATION_ERROR");
        expect(result.error?.message).toContain("Invalid hex color code");
      }
    });
  });

  describe("In-Memory Caching and Invalidation", () => {
    it("caches settings in memory and invalidates cache upon request", async () => {
      const dbSelectMock = vi.fn().mockResolvedValue([
        { key: "hotel_name", value: "Cached Hotel Name" },
      ]);
      (db.select as any).mockReturnValue({
        from: dbSelectMock,
      });

      // Clear cache first
      clearSettingsCache();

      // First call fetches from DB
      const settings1 = await getSettings();
      expect(settings1.hotel_name).toBe("Cached Hotel Name");
      expect(dbSelectMock).toHaveBeenCalledTimes(1);

      // Second call reads from memory cache (db select should not be called again)
      const settings2 = await getSettings();
      expect(settings2.hotel_name).toBe("Cached Hotel Name");
      expect(dbSelectMock).toHaveBeenCalledTimes(1);

      // Clear/Invalidate Cache
      clearSettingsCache();

      // Third call should execute DB fetch again
      const settings3 = await getSettings();
      expect(settings3.hotel_name).toBe("Cached Hotel Name");
      expect(dbSelectMock).toHaveBeenCalledTimes(2);
    });
  });

  describe("Dynamic SEO Metadata Generation", () => {
    it("constructs correct dynamic metadata values based on hotel settings", async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockResolvedValue([
          { key: "seo_meta_title", value: "Boutique Palace Hotel" },
          { key: "seo_meta_description", value: "Custom descriptions for search engines." },
          { key: "seo_meta_keywords", value: "palace, luxury, boutique" },
          { key: "seo_meta_image", value: "https://example.com/share.png" },
          { key: "seo_favicon_url", value: "https://example.com/fav.ico" },
        ]),
      });

      clearSettingsCache();

      const metadata = await generateMetadata();

      expect(metadata.title).toEqual({
        default: "Boutique Palace Hotel",
        template: "%s | Boutique Palace Hotel",
      });
      expect(metadata.description).toBe("Custom descriptions for search engines.");
      expect(metadata.keywords).toEqual(["palace", "luxury", "boutique"]);
      expect(metadata.openGraph?.siteName).toBe("Boutique Palace Hotel");
      expect(metadata.openGraph?.images).toEqual([{ url: "https://example.com/share.png" }]);
      expect((metadata.icons as any).icon).toBe("https://example.com/fav.ico");
    });
  });

  describe("verifyLicenseAction Server Action", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    beforeEach(() => {
      // Mock authenticated admin session by default
      const mockSupabase = {
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: "admin-id" } }, error: null }),
        },
      };
      (createClient as any).mockResolvedValue(mockSupabase);

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ id: "admin-id", role: "admin" }]),
          }),
        }),
      });

      const mockInsertValues = vi.fn().mockResolvedValue([]);
      (db.insert as any).mockImplementation(() => ({
        values: mockInsertValues.mockReturnValue({
          onConflictDoUpdate: vi.fn().mockResolvedValue([]),
        }),
      }));
    });

    it("rejects empty purchase code", async () => {
      const result = await verifyLicenseAction("  ");
      expect(result.error?.code).toBe("BAD_REQUEST");
      expect(result.error?.message).toContain("cannot be empty");
    });

    it("rejects non-admin profiles", async () => {
      // Set role to receptionist
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([{ id: "receptionist-id", role: "receptionist" }]),
          }),
        }),
      });

      const result = await verifyLicenseAction("valid-code-123");
      expect(result.error?.code).toBe("FORBIDDEN");
    });

    it("simulates validation failure in dev when code is INVALID-LICENSE-DEMO", async () => {
      const result = await verifyLicenseAction("INVALID-LICENSE-DEMO");
      expect(result.error?.code).toBe("VALIDATION_FAILED");
      expect(result.error?.message).toBe(
        "The purchase code you entered is invalid or could not be found. Please check your purchase receipt."
      );
    });

    it("simulates validation success in dev for other codes and saves to DB", async () => {
      const result = await verifyLicenseAction("any-valid-code-123");
      expect(result.data?.valid).toBe(true);
      expect(result.data?.buyerUsername).toBe("demo-buyer");
      expect(db.insert).toHaveBeenCalled();
    });

    it("uses Envato API in production and handles valid codes", async () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("ENVATO_PERSONAL_TOKEN", "envato-author-token");

      (verifyEnvatoLicense as any).mockResolvedValue({
        valid: true,
        purchaseCode: "prod-code-123",
        buyerUsername: "prod-buyer",
        itemName: "v7 Hotel PMS",
        expiresAt: null,
      });

      const result = await verifyLicenseAction("prod-code-123");
      expect(result.data?.valid).toBe(true);
      expect(result.data?.buyerUsername).toBe("prod-buyer");
      expect(verifyEnvatoLicense).toHaveBeenCalledWith("prod-code-123", "envato-author-token", "production");
    });

    it("progressive bypass in production if author token is missing", async () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("ENVATO_PERSONAL_TOKEN", "");

      const result = await verifyLicenseAction("prod-code-123");
      expect(result.data?.valid).toBe(true);
      expect(result.data?.buyerUsername).toBe("self-hosted-operator");
      expect(verifyEnvatoLicense).not.toHaveBeenCalled();
    });
  });
});
