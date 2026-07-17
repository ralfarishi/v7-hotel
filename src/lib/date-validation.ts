/**
 * Standalone, pure date validation utilities for booking form and API route re-use.
 * No DB dependencies — all functions are synchronous and testable in isolation.
 */

export type DateValidationResult =
  | { valid: true }
  | { valid: false; reason: string };

/**
 * Returns the start-of-day timestamp (UTC midnight) for a given date.
 * Used for date comparisons that must ignore time-of-day.
 */
const startOfUtcDay = (date: Date): number => {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
};

/**
 * Validates a check-in / check-out pair for a booking submission.
 * Rules:
 *   - Check-in must not be in the past (today is valid).
 *   - Check-out must be strictly after check-in (minimum 1 night).
 *   - Maximum stay is bounded by maxNights (default: 365).
 */
export const validateBookingDates = (
  checkInDate: Date,
  checkOutDate: Date,
  opts: { today?: Date; maxNights?: number } = {}
): DateValidationResult => {
  const today = opts.today ?? new Date();
  const maxNights = opts.maxNights ?? 365;

  const checkInMs = startOfUtcDay(checkInDate);
  const checkOutMs = startOfUtcDay(checkOutDate);
  const todayMs = startOfUtcDay(today);

  if (checkInMs < todayMs) {
    return { valid: false, reason: "Check-in date cannot be in the past" };
  }

  if (checkOutMs <= checkInMs) {
    return { valid: false, reason: "Check-out must be at least 1 day after check-in" };
  }

  const nightCount = (checkOutMs - checkInMs) / (1000 * 60 * 60 * 24);

  if (nightCount > maxNights) {
    return { valid: false, reason: `Maximum stay is ${maxNights} nights` };
  }

  return { valid: true };
};

/**
 * Returns the number of nights between two dates.
 * Check-out is exclusive (guest does not pay for checkout day).
 */
export const countNights = (checkInDate: Date, checkOutDate: Date): number => {
  const diff = startOfUtcDay(checkOutDate) - startOfUtcDay(checkInDate);
  return Math.max(0, Math.round(diff / (1000 * 60 * 60 * 24)));
};
