import { describe, it, expect } from "vitest";
import { publicBookingSchema, walkinBookingSchema, extraChargeSchema } from "@/lib/schemas";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_DATETIME = "2024-06-15T14:00:00.000Z";

describe("publicBookingSchema", () => {
  const validInput = {
    turnstileToken: "valid-token-abc",
    guest: {
      firstName: "John",
      lastName: "Doe",
      email: "john@example.com",
      phone: "+1234567890",
    },
    booking: {
      roomTypeId: VALID_UUID,
      checkInDate: VALID_DATETIME,
      checkOutDate: "2024-06-20T12:00:00.000Z",
    },
  };

  it("accepts a complete valid booking submission", () => {
    const result = publicBookingSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("accepts an optional idCardNumber when provided", () => {
    const result = publicBookingSchema.safeParse({
      ...validInput,
      guest: { ...validInput.guest, idCardNumber: "ID12345" },
    });
    expect(result.success).toBe(true);
  });

  it("accepts submission without idCardNumber (optional field)", () => {
    const result = publicBookingSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  describe("validation failures", () => {
    it("rejects empty turnstileToken", () => {
      const result = publicBookingSchema.safeParse({ ...validInput, turnstileToken: "" });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0].message).toMatch(/CAPTCHA/i);
    });

    it("rejects invalid email address", () => {
      const result = publicBookingSchema.safeParse({
        ...validInput,
        guest: { ...validInput.guest, email: "not-an-email" },
      });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0].message).toMatch(/email/i);
    });

    it("rejects non-UUID roomTypeId", () => {
      const result = publicBookingSchema.safeParse({
        ...validInput,
        booking: { ...validInput.booking, roomTypeId: "not-a-uuid" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects non-ISO datetime for checkInDate", () => {
      const result = publicBookingSchema.safeParse({
        ...validInput,
        booking: { ...validInput.booking, checkInDate: "15/06/2024" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects empty first name", () => {
      const result = publicBookingSchema.safeParse({
        ...validInput,
        guest: { ...validInput.guest, firstName: "" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects empty phone number", () => {
      const result = publicBookingSchema.safeParse({
        ...validInput,
        guest: { ...validInput.guest, phone: "" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing required fields entirely", () => {
      const result = publicBookingSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });
});

describe("walkinBookingSchema", () => {
  const validInput = {
    guest: {
      firstName: "Jane",
      lastName: "Smith",
      email: "jane@example.com",
      phone: "+9876543210",
    },
    booking: {
      roomId: VALID_UUID,
      checkInDate: VALID_DATETIME,
      checkOutDate: "2024-06-18T12:00:00.000Z",
    },
  };

  it("accepts a valid walk-in booking", () => {
    expect(walkinBookingSchema.safeParse(validInput).success).toBe(true);
  });

  it("accepts an optional depositAmount when provided", () => {
    const result = walkinBookingSchema.safeParse({
      ...validInput,
      booking: { ...validInput.booking, depositAmount: 100 },
    });
    expect(result.success).toBe(true);
  });

  it("rejects negative depositAmount", () => {
    const result = walkinBookingSchema.safeParse({
      ...validInput,
      booking: { ...validInput.booking, depositAmount: -50 },
    });
    expect(result.success).toBe(false);
  });

  it("rejects non-UUID roomId", () => {
    const result = walkinBookingSchema.safeParse({
      ...validInput,
      booking: { ...validInput.booking, roomId: "room-101" },
    });
    expect(result.success).toBe(false);
  });
});

describe("extraChargeSchema", () => {
  const validInput = {
    bookingId: VALID_UUID,
    chargeType: "laundry" as const,
    description: "Laundry service - 3 items",
    amount: 25.5,
  };

  it("accepts a valid extra charge", () => {
    expect(extraChargeSchema.safeParse(validInput).success).toBe(true);
  });

  it("accepts all valid charge types", () => {
    const types = ["laundry", "room_service", "extra_bedding", "minibar", "other"] as const;
    for (const chargeType of types) {
      expect(
        extraChargeSchema.safeParse({ ...validInput, chargeType }).success
      ).toBe(true);
    }
  });

  it("rejects an invalid charge type", () => {
    const result = extraChargeSchema.safeParse({ ...validInput, chargeType: "parking" });
    expect(result.success).toBe(false);
  });

  it("rejects zero or negative amount", () => {
    expect(extraChargeSchema.safeParse({ ...validInput, amount: 0 }).success).toBe(false);
    expect(extraChargeSchema.safeParse({ ...validInput, amount: -10 }).success).toBe(false);
  });

  it("rejects empty description", () => {
    const result = extraChargeSchema.safeParse({ ...validInput, description: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a description exceeding 255 characters", () => {
    const result = extraChargeSchema.safeParse({
      ...validInput,
      description: "x".repeat(256),
    });
    expect(result.success).toBe(false);
  });

  it("rejects a non-UUID bookingId", () => {
    const result = extraChargeSchema.safeParse({ ...validInput, bookingId: "booking-123" });
    expect(result.success).toBe(false);
  });
});
