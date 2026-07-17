/**
 * Pure late checkout fee calculator.
 * Extracted from the cron route to enable unit testing without DB or external services.
 */

/**
 * Calculates the late checkout fee for a booking.
 *
 * @param baseNightlyRate - The room type's base nightly rate (numeric)
 * @param feePct          - The percentage of the base rate to charge (e.g. 50 for 50%)
 * @returns               - The fee amount rounded to 2 decimal places
 */
export const calculateLateCheckoutFee = (
  baseNightlyRate: number,
  feePct: number
): number => {
  if (baseNightlyRate < 0 || feePct < 0) {
    return 0;
  }
  return parseFloat((baseNightlyRate * (feePct / 100)).toFixed(2));
};

/**
 * Determines whether a booking has exceeded the late checkout time boundary.
 *
 * @param checkOutDate      - The scheduled checkout date (e.g. 2024-06-10)
 * @param lateCheckoutTime  - The hotel's late checkout cutoff as "HH:MM" (e.g. "12:00")
 * @param now               - The current time (injectable for testing)
 * @returns                 - true if the current time is past the late checkout boundary
 */
export const isLateCheckout = (
  checkOutDate: Date,
  lateCheckoutTime: string,
  now: Date
): boolean => {
  const [hour, minute] = lateCheckoutTime.split(":").map(Number);

  const boundary = new Date(checkOutDate);
  boundary.setHours(hour, minute, 0, 0);

  return now > boundary;
};
