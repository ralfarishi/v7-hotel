import { z } from "zod";

/**
 * Shared Zod schemas for API input validation.
 * Exported here so they can be imported by both the route handlers and unit tests.
 */

export const publicBookingSchema = z.object({
  turnstileToken: z.string().min(1, "CAPTCHA token is required"),
  guest: z.object({
    firstName: z.string().min(1, "First name is required").max(50, "First name must be at most 50 characters").regex(/^[a-zA-Z\s-]+$/, "First name can only contain letters, spaces, and hyphens"),
    lastName: z.string().min(1, "Last name is required").max(50, "Last name must be at most 50 characters").regex(/^[a-zA-Z\s-]+$/, "Last name can only contain letters, spaces, and hyphens"),
    email: z.email("Invalid email address").max(100, "Email must be at most 100 characters"),
    phone: z.string().min(1, "Phone number is required").max(20, "Phone number must be at most 20 characters").regex(/^\+?[0-9]{8,15}$/, "Phone number must contain 8 to 15 digits, optionally starting with +"),
    idCardNumber: z.string().max(30, "ID Card number must be at most 30 characters").optional(),
  }),
  booking: z.object({
    roomTypeId: z.uuid("Invalid room type ID"),
    checkInDate: z.iso.datetime(),
    checkOutDate: z.iso.datetime(),
  }),
});

export const walkinBookingSchema = z.object({
  guest: z.object({
    firstName: z.string().min(1, "First name is required").max(50, "First name must be at most 50 characters").regex(/^[a-zA-Z\s-]+$/, "First name can only contain letters, spaces, and hyphens"),
    lastName: z.string().min(1, "Last name is required").max(50, "Last name must be at most 50 characters").regex(/^[a-zA-Z\s-]+$/, "Last name can only contain letters, spaces, and hyphens"),
    email: z.email("Invalid email address").max(100, "Email must be at most 100 characters"),
    phone: z.string().min(1, "Phone number is required").max(20, "Phone number must be at most 20 characters").regex(/^\+?[0-9]{8,15}$/, "Phone number must contain 8 to 15 digits, optionally starting with +"),
    idCardNumber: z.string().max(30, "ID Card number must be at most 30 characters").optional(),
  }),
  booking: z.object({
    roomId: z.uuid("Invalid room ID"),
    checkInDate: z.iso.datetime(),
    checkOutDate: z.iso.datetime(),
    depositAmount: z.number().min(0).optional(),
  }),
});

export const extraChargeSchema = z.object({
  bookingId: z.uuid("Invalid booking ID"),
  chargeType: z.enum(["laundry", "room_service", "extra_bedding", "minibar", "other"]),
  description: z.string().min(1, "Description is required").max(255),
  amount: z.number().positive("Amount must be positive"),
});

export type PublicBookingInput = z.infer<typeof publicBookingSchema>;
export type WalkinBookingInput = z.infer<typeof walkinBookingSchema>;
export type ExtraChargeInput = z.infer<typeof extraChargeSchema>;
