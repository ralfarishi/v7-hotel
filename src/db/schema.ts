import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

/* ============================================================
   Enums
   ============================================================ */

export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "receptionist",
  "housekeeping",
]);

export const roomStatusEnum = pgEnum("room_status", [
  "available",
  "reserved",
  "occupied",
  "dirty",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "checked_in",
  "checked_out",
  "cancelled",
]);

export const bookingSourceEnum = pgEnum("booking_source", [
  "online",
  "walk_in",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "unpaid",
  "deposit_paid",
  "fully_paid",
  "refunded",
]);

export const paymentTypeEnum = pgEnum("payment_type", [
  "deposit",
  "final_payment",
  "refund",
]);

export const chargeTypeEnum = pgEnum("charge_type", [
  "laundry",
  "room_service",
  "extra_bedding",
  "minibar",
  "other",
]);

export const pricingRuleTypeEnum = pgEnum("pricing_rule_type", [
  "weekend",
  "seasonal",
]);

export const actionTypeEnum = pgEnum("action_type", [
  "booking_created",
  "booking_confirmed",
  "booking_rejected",
  "booking_cancelled",
  "check_in",
  "check_out",
  "room_status_updated",
  "charge_added",
  "invoice_generated",
  "pii_accessed",
  "pricing_rule_changed",
  "report_exported",
  "employee_deleted",
  "room_bulk_generated",
]);

/* ============================================================
   Tables
   ============================================================ */

/**
 * profiles — extends Supabase auth.users with role information.
 * id is a FK to auth.users — managed by Supabase Auth.
 */
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(), // FK → auth.users.id
  fullName: text("full_name").notNull(),
  role: userRoleEnum("role").notNull().default("receptionist"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * room_types — categories of rooms (e.g., Deluxe, Suite, Standard).
 * image_urls stored as text[] referencing Supabase Storage public bucket paths.
 */
export const roomTypes = pgTable("room_types", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  basePrice: numeric("base_price", { precision: 12, scale: 2 }).notNull(),
  amenities: jsonb("amenities").$type<string[]>().default([]),
  capacity: integer("capacity").notNull().default(2),
  // Array of Supabase Storage paths — public bucket "room-images"
  imageUrls: text("image_urls")
    .array()
    .notNull()
    .default(sql`ARRAY[]::text[]`),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * rooms — individual physical rooms in the hotel.
 * status transitions enforced by PostgreSQL trigger.
 */
export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    roomNumber: text("room_number").notNull(),
    roomTypeId: uuid("room_type_id")
      .notNull()
      .references(() => roomTypes.id),
    floor: integer("floor").notNull(),
    status: roomStatusEnum("status").notNull().default("available"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("rooms_room_number_idx").on(table.roomNumber),
    index("rooms_status_idx").on(table.status),
    index("rooms_floor_idx").on(table.floor),
    index("rooms_room_type_idx").on(table.roomTypeId),
  ]
);

/**
 * guests — hotel guest profiles.
 * id_card_number is encrypted via Supabase Vault — stored as a Vault secret ID.
 * Access only via server-side Edge Function; every access logged.
 */
export const guests = pgTable(
  "guests",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    // Vault-managed: stores Vault secret UUID, not the raw ID number
    idCardNumber: text("id_card_number"), // @vault-managed
    // Private Supabase Storage bucket "guest-documents" — accessed via signed URLs only
    idCardPhotoUrl: text("id_card_photo_url"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("guests_email_idx").on(table.email),
    index("guests_phone_idx").on(table.phone),
    index("guests_last_name_idx").on(table.lastName),
  ]
);

/**
 * bookings — core reservation record.
 * booking_ref generated by PostgreSQL function generate_booking_ref() at INSERT.
 */
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id),
    // Profile who created/manages this booking (receptionist or null for online)
    profileId: uuid("profile_id").references(() => profiles.id),
    // Format: HTL-XXXXXXXX — generated by DB function, unique
    bookingRef: text("booking_ref")
      .notNull()
      .unique()
      .default(sql`generate_booking_ref()`),
    checkInDate: timestamp("check_in_date", { withTimezone: true }).notNull(),
    checkOutDate: timestamp("check_out_date", { withTimezone: true }).notNull(),
    // Actual times recorded at check-in/check-out
    actualCheckIn: timestamp("actual_check_in", { withTimezone: true }),
    actualCheckOut: timestamp("actual_check_out", { withTimezone: true }),
    status: bookingStatusEnum("status").notNull().default("pending"),
    source: bookingSourceEnum("source").notNull().default("online"),
    // Total room cost (calculated at booking time, may be updated at check-out)
    totalPrice: numeric("total_price", { precision: 12, scale: 2 }),
    depositAmount: numeric("deposit_amount", { precision: 12, scale: 2 }),
    paymentStatus: paymentStatusEnum("payment_status")
      .notNull()
      .default("unpaid"),
    // Applied if guest checks out after hotel's configured late checkout time
    lateCheckoutFee: numeric("late_checkout_fee", { precision: 12, scale: 2 }),
    // Optional: rejection reason stored for audit trail
    rejectionReason: text("rejection_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("bookings_guest_id_idx").on(table.guestId),
    index("bookings_room_id_idx").on(table.roomId),
    index("bookings_status_idx").on(table.status),
    index("bookings_check_in_date_idx").on(table.checkInDate),
    index("bookings_booking_ref_idx").on(table.bookingRef),
    // Composite index for availability queries
    index("bookings_room_dates_idx").on(
      table.roomId,
      table.checkInDate,
      table.checkOutDate
    ),
  ]
);

/**
 * extra_charges — incidentals added to a booking folio during a stay.
 */
export const extraCharges = pgTable(
  "extra_charges",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    chargeType: chargeTypeEnum("charge_type").notNull(),
    description: text("description"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    // Profile who added the charge
    addedBy: uuid("added_by")
      .notNull()
      .references(() => profiles.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("extra_charges_booking_id_idx").on(table.bookingId)]
);

/**
 * payment_records — immutable payment ledger per booking.
 * v1.0: simulated payments only. v2.0: Midtrans integration.
 */
export const paymentRecords = pgTable(
  "payment_records",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    paymentType: paymentTypeEnum("payment_type").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    // External payment reference (e.g., Midtrans transaction ID in v2.0)
    referenceId: text("reference_id"),
    // Profile who recorded the payment
    recordedBy: uuid("recorded_by")
      .notNull()
      .references(() => profiles.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("payment_records_booking_id_idx").on(table.bookingId)]
);

/**
 * pricing_rules — weekend and seasonal rate overrides.
 * Highest priority wins when multiple rules overlap.
 */
export const pricingRules = pgTable(
  "pricing_rules",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    roomTypeId: uuid("room_type_id")
      .notNull()
      .references(() => roomTypes.id, { onDelete: "cascade" }),
    ruleType: pricingRuleTypeEnum("rule_type").notNull(),
    // Override nightly rate (absolute amount, not a multiplier)
    rateAmount: numeric("rate_amount", { precision: 12, scale: 2 }).notNull(),
    // For weekend rules: [5, 6] = Friday/Saturday (0=Sunday, 6=Saturday)
    daysOfWeek: integer("days_of_week").array(),
    // For seasonal rules: inclusive date range
    startDate: timestamp("start_date", { withTimezone: true }),
    endDate: timestamp("end_date", { withTimezone: true }),
    // Higher number = higher priority
    priority: integer("priority").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("pricing_rules_room_type_idx").on(table.roomTypeId),
    index("pricing_rules_active_idx").on(table.isActive),
  ]
);

/**
 * activity_logs — immutable audit trail.
 * Written only by server-side triggers and Edge Functions.
 * No UPDATE or DELETE policy exists for any role.
 */
export const activityLogs = pgTable(
  "activity_logs",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    profileId: uuid("profile_id").references(() => profiles.id),
    // Denormalized role — preserved even if profile changes role later
    role: text("role"),
    actionType: actionTypeEnum("action_type").notNull(),
    // What was acted upon — e.g., "bookings", "rooms", "guests"
    entityType: text("entity_type"),
    entityId: uuid("entity_id"),
    // Structured JSON payload for the action
    actionDetails: jsonb("action_details"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("activity_logs_profile_id_idx").on(table.profileId),
    index("activity_logs_action_type_idx").on(table.actionType),
    index("activity_logs_created_at_idx").on(table.createdAt),
    index("activity_logs_entity_idx").on(table.entityType, table.entityId),
  ]
);

/**
 * invoices — PDF invoices generated at check-out.
 */
export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    bookingId: uuid("booking_id")
      .notNull()
      .unique()
      .references(() => bookings.id),
    // Format: INV-YYYYMMDD-XXXXX
    invoiceNumber: text("invoice_number").notNull().unique(),
    generatedAt: timestamp("generated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    generatedBy: uuid("generated_by")
      .notNull()
      .references(() => profiles.id),
  },
  (table) => [index("invoices_booking_id_idx").on(table.bookingId)]
);

/**
 * hotel_settings — key-value config table for OSS deployability.
 * All locale-sensitive values (tax, currency, late checkout %) live here.
 * Admin-configurable via UI — no redeployment needed.
 */
export const hotelSettings = pgTable(
  "hotel_settings",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    key: text("key").notNull(),
    value: text("value").notNull(),
    description: text("description"),
    updatedBy: uuid("updated_by").references(() => profiles.id),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("hotel_settings_key_idx").on(table.key)]
);

/* ============================================================
   Relations (for Drizzle relational query API)
   ============================================================ */

export const profilesRelations = relations(profiles, ({ many }) => ({
  bookings: many(bookings),
  extraCharges: many(extraCharges),
  paymentRecords: many(paymentRecords),
  activityLogs: many(activityLogs),
  invoices: many(invoices),
}));

export const roomTypesRelations = relations(roomTypes, ({ many }) => ({
  rooms: many(rooms),
  pricingRules: many(pricingRules),
}));

export const roomsRelations = relations(rooms, ({ one, many }) => ({
  roomType: one(roomTypes, {
    fields: [rooms.roomTypeId],
    references: [roomTypes.id],
  }),
  bookings: many(bookings),
}));

export const guestsRelations = relations(guests, ({ many }) => ({
  bookings: many(bookings),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  guest: one(guests, {
    fields: [bookings.guestId],
    references: [guests.id],
  }),
  room: one(rooms, {
    fields: [bookings.roomId],
    references: [rooms.id],
  }),
  profile: one(profiles, {
    fields: [bookings.profileId],
    references: [profiles.id],
  }),
  extraCharges: many(extraCharges),
  paymentRecords: many(paymentRecords),
  invoice: many(invoices),
}));

export const extraChargesRelations = relations(extraCharges, ({ one }) => ({
  booking: one(bookings, {
    fields: [extraCharges.bookingId],
    references: [bookings.id],
  }),
  addedByProfile: one(profiles, {
    fields: [extraCharges.addedBy],
    references: [profiles.id],
  }),
}));

export const paymentRecordsRelations = relations(
  paymentRecords,
  ({ one }) => ({
    booking: one(bookings, {
      fields: [paymentRecords.bookingId],
      references: [bookings.id],
    }),
    recordedByProfile: one(profiles, {
      fields: [paymentRecords.recordedBy],
      references: [profiles.id],
    }),
  })
);

export const pricingRulesRelations = relations(pricingRules, ({ one }) => ({
  roomType: one(roomTypes, {
    fields: [pricingRules.roomTypeId],
    references: [roomTypes.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  booking: one(bookings, {
    fields: [invoices.bookingId],
    references: [bookings.id],
  }),
  generatedByProfile: one(profiles, {
    fields: [invoices.generatedBy],
    references: [profiles.id],
  }),
}));

/* ============================================================
   Inferred Types — use these throughout the app
   ============================================================ */

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;

export type RoomType = typeof roomTypes.$inferSelect;
export type NewRoomType = typeof roomTypes.$inferInsert;

export type Room = typeof rooms.$inferSelect;
export type NewRoom = typeof rooms.$inferInsert;

export type Guest = typeof guests.$inferSelect;
export type NewGuest = typeof guests.$inferInsert;

export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;

export type ExtraCharge = typeof extraCharges.$inferSelect;
export type NewExtraCharge = typeof extraCharges.$inferInsert;

export type PaymentRecord = typeof paymentRecords.$inferSelect;
export type NewPaymentRecord = typeof paymentRecords.$inferInsert;

export type PricingRule = typeof pricingRules.$inferSelect;
export type NewPricingRule = typeof pricingRules.$inferInsert;

export type ActivityLog = typeof activityLogs.$inferSelect;

export type Invoice = typeof invoices.$inferSelect;
export type NewInvoice = typeof invoices.$inferInsert;

export type HotelSetting = typeof hotelSettings.$inferSelect;
