import { format } from "date-fns";
import { env } from "@/env";
import { logger } from "@/lib/logger";
import type { HotelSettings } from "@/lib/settings";

/* ============================================================
   Resend config resolution
   ============================================================ */

export type ResendConfig = {
  apiKey: string;
  fromEmail: string;
};

/**
 * Returns the Resend API key and sender address to use for the current send.
 * Priority: DB override values → validated env vars.
 * This lets admins rotate credentials without a redeployment.
 */
export function resolveResendConfig(settings?: Pick<HotelSettings, "resend_api_key_override" | "resend_from_email_override"> | null): ResendConfig {
  const apiKey = settings?.resend_api_key_override?.trim() || env.RESEND_API_KEY;
  const fromEmail = settings?.resend_from_email_override?.trim() || env.RESEND_FROM_EMAIL;
  return { apiKey, fromEmail };
}

interface EmailAttachment {
  filename: string;
  content: string; // Base64 encoded PDF string
}

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  attachments?: EmailAttachment[];
}

/**
 * Shared layout wrapper for email templates using the "Espresso & Bone" boutique hotel theme.
 */
function compileEmailLayout(title: string, contentHtml: string, hotelName: string): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #F2EDE4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #3B2314; -webkit-font-smoothing: antialiased;">
        <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 40px auto; background-color: #FDFAF5; border: 1px solid #D4C9BB; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(107,63,38,0.05);">
          <!-- Header Banner -->
          <tr>
            <td style="padding: 32px 40px; background-color: #6B3F26; text-align: center;">
              <h1 style="margin: 0; color: #FDFAF5; font-family: Georgia, serif; font-size: 24px; font-weight: 500; letter-spacing: 1.5px; text-transform: uppercase;">
                ${hotelName}
              </h1>
            </td>
          </tr>
          <!-- Main Content -->
          <tr>
            <td style="padding: 40px; line-height: 1.6; font-size: 16px; color: #3B2314;">
              ${contentHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 32px 40px; background-color: #E4DDD2; text-align: center; font-size: 12px; color: #8A7060; border-top: 1px solid #D4C9BB;">
              <p style="margin: 0 0 6px 0; font-weight: 600; color: #3B2314; font-size: 13px;">${hotelName}</p>
              <p style="margin: 0; line-height: 1.4;">This is a transactional notification regarding your reservation. Please do not reply directly to this email.</p>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

/**
 * Formats a currency value based on dynamic hotel settings.
 */
const intlFormatterCache = new Map<string, Intl.NumberFormat>();
function getCurrencyFormatter(locale: string, currency: string): Intl.NumberFormat {
  const key = `${locale}-${currency}`;
  if (!intlFormatterCache.has(key)) {
    intlFormatterCache.set(key, new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }));
  }
  return intlFormatterCache.get(key)!;
}

function formatCurrency(amount: string | number, settings: Pick<HotelSettings, "currency_symbol" | "currency_locale" | "currency">): string {
  const value = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(value)) return `${settings.currency_symbol}0`;
  
  return getCurrencyFormatter(settings.currency_locale, settings.currency).format(value);
}

/**
 * Service to manage custom email generation and transmission.
 */
export class EmailService {
  /**
   * Directly posts to the Resend API to send an email.
   * When `resendConfig` is provided it takes priority over env vars,
   * enabling per-hotel credential overrides stored in DB settings.
   */
  static async sendEmail(
    params: SendEmailParams,
    resendConfig?: ResendConfig
  ): Promise<{ success: boolean; error?: string }> {
    const { apiKey, fromEmail } = resendConfig ?? resolveResendConfig(null);
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: Array.isArray(params.to) ? params.to : [params.to],
          subject: params.subject,
          html: params.html,
          text: params.text,
          attachments: params.attachments?.map(att => ({
            filename: att.filename,
            content: att.content,
          })),
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        logger.error({ status: response.status, error: errText }, "Resend API call failed");
        return { success: false, error: `Resend API failed: ${errText}` };
      }

      const resData = await response.json();
      logger.info({ id: (resData as { id?: string }).id }, "Email sent successfully via Resend");
      return { success: true };
    } catch (err: unknown) {
      logger.error(err, "Failed to send email via Resend");
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      return { success: false, error: message };
    }
  }

  /* ============================================================
     Email Templates
     ============================================================ */

  /**
   * 1. Booking Submitted / Pending (Guest Email)
   */
  static async sendBookingPending({
    to,
    guestName,
    bookingRef,
    checkInDate,
    checkOutDate,
    roomTypeName,
    totalPrice,
    taxRate,
    taxName,
    taxEnabled,
    hotelName,
    settings,
  }: {
    to: string;
    guestName: string;
    bookingRef: string;
    checkInDate: Date;
    checkOutDate: Date;
    roomTypeName: string;
    totalPrice: string | number;
    taxRate: number;
    taxName: string;
    taxEnabled: boolean;
    hotelName: string;
    settings: Pick<HotelSettings, "currency_symbol" | "currency_locale" | "currency">;
  }) {
    const title = `Booking Received — Pending Confirmation [Ref: ${bookingRef}]`;
    const inDateStr = format(checkInDate, "PPP");
    const outDateStr = format(checkOutDate, "PPP");

    const numSubtotal = typeof totalPrice === "string" ? parseFloat(totalPrice) : totalPrice;
    const taxAmount = taxEnabled ? numSubtotal * (taxRate / 100) : 0;
    const finalTotal = numSubtotal + taxAmount;

    const formattedSubtotal = formatCurrency(numSubtotal, settings);
    const formattedTax = formatCurrency(taxAmount, settings);
    const formattedTotal = formatCurrency(finalTotal, settings);

    const taxRowHtml = taxEnabled 
      ? `<tr><td style="color: #8A7060; font-weight: 500;">${taxName} (${taxRate}%):</td><td>${formattedTax}</td></tr>` 
      : "";
    const taxRowText = taxEnabled ? `- ${taxName} (${taxRate}%): ${formattedTax}\n` : "";

    const html = compileEmailLayout(
      title,
      `
        <p style="margin-top: 0;">Dear ${guestName},</p>
        <p>Thank you for choosing <strong>${hotelName}</strong>. We have received your booking request, and it is currently <strong>pending confirmation</strong> by our team.</p>
        
        <div style="background-color: #F2EDE4; border: 1px solid #D4C9BB; border-radius: 6px; padding: 20px; margin: 24px 0;">
          <h3 style="margin-top: 0; color: #3B2314; font-size: 16px; border-bottom: 1px solid #D4C9BB; padding-bottom: 8px;">Reservation Summary</h3>
          <table cellpadding="4" cellspacing="0" width="100%" style="font-size: 15px;">
            <tr><td width="35%" style="color: #8A7060; font-weight: 500;">Reference:</td><td style="font-weight: 600;">${bookingRef}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Room Type:</td><td>${roomTypeName}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Check-In:</td><td>${inDateStr}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Check-Out:</td><td>${outDateStr}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Subtotal (Room Rate):</td><td>${formattedSubtotal}</td></tr>
            ${taxRowHtml}
            <tr><td style="color: #8A7060; font-weight: 500;">Total Cost:</td><td style="font-weight: 600; color: #6B3F26;">${formattedTotal}</td></tr>
          </table>
        </div>

        <p>Our reception team will verify room availability and confirm your booking within the next 24 hours. A confirmation email with check-in instructions will be sent to you as soon as this is complete.</p>
        <p>If you have any questions, please feel free to reach out to us at any time.</p>
        <p style="margin-bottom: 0;">Warm regards,<br>The ${hotelName} Team</p>
      `,
      hotelName
    );

    const text = `Dear ${guestName},\n\nThank you for choosing ${hotelName}. We have received your booking request, and it is currently pending confirmation.\n\nSummary:\n- Reference: ${bookingRef}\n- Room Type: ${roomTypeName}\n- Check-In: ${inDateStr}\n- Check-Out: ${outDateStr}\n- Subtotal (Room Rate): ${formattedSubtotal}\n${taxRowText}- Total Cost: ${formattedTotal}\n\nOur team will review your booking and send a confirmation within 24 hours.\n\nWarm regards,\nThe ${hotelName} Team`;

    return this.sendEmail({ to, subject: title, html, text });
  }

  /**
   * 2. Booking Confirmed (Guest Email)
   */
  static async sendBookingConfirmed({
    to,
    guestName,
    bookingRef,
    checkInDate,
    checkOutDate,
    roomNumber,
    hotelName,
  }: {
    to: string;
    guestName: string;
    bookingRef: string;
    checkInDate: Date;
    checkOutDate: Date;
    roomNumber: string;
    hotelName: string;
  }) {
    const title = `Booking Confirmed! See You on ${format(checkInDate, "MMM d")} [Ref: ${bookingRef}]`;
    const inDateStr = format(checkInDate, "PPP");
    const outDateStr = format(checkOutDate, "PPP");

    const html = compileEmailLayout(
      title,
      `
        <p style="margin-top: 0;">Dear ${guestName},</p>
        <p style="font-size: 18px; color: #4A7C59; font-weight: 600; margin-bottom: 16px;">Your reservation is confirmed!</p>
        <p>We are delighted to confirm your upcoming stay at <strong>${hotelName}</strong>. Your room is reserved and ready for your arrival.</p>

        <div style="background-color: #F2EDE4; border: 1px solid #D4C9BB; border-radius: 6px; padding: 20px; margin: 24px 0;">
          <h3 style="margin-top: 0; color: #3B2314; font-size: 16px; border-bottom: 1px solid #D4C9BB; padding-bottom: 8px;">Reservation Details</h3>
          <table cellpadding="4" cellspacing="0" width="100%" style="font-size: 15px;">
            <tr><td width="35%" style="color: #8A7060; font-weight: 500;">Reference:</td><td style="font-weight: 600;">${bookingRef}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Room Number:</td><td style="font-weight: 600;">${roomNumber}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Check-In:</td><td>${inDateStr} (From 2:00 PM)</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Check-Out:</td><td>${outDateStr} (By 12:00 PM)</td></tr>
          </table>
        </div>

        <h3 style="color: #6B3F26; font-size: 16px; margin-top: 24px;">Important Information for Your Arrival</h3>
        <ul style="padding-left: 20px; margin-bottom: 24px;">
          <li><strong>Check-in Time:</strong> Standard check-in is starting at 2:00 PM. If you require early arrival, please contact us in advance.</li>
          <li><strong>Identification:</strong> Please present a valid government-issued ID card or passport upon check-in.</li>
          <li><strong>Deposit:</strong> A security deposit might be requested at check-in (settled via cash or card).</li>
        </ul>

        <p>If you need to make changes to your reservation, please let us know as soon as possible.</p>
        <p style="margin-bottom: 0;">Safe travels,<br>The ${hotelName} Team</p>
      `,
      hotelName
    );

    const text = `Dear ${guestName},\n\nYour reservation is confirmed!\n\nWe are delighted to confirm your upcoming stay at ${hotelName}.\n\nDetails:\n- Reference: ${bookingRef}\n- Room Number: ${roomNumber}\n- Check-In: ${inDateStr} (From 2:00 PM)\n- Check-Out: ${outDateStr} (By 12:00 PM)\n\nPlease bring a valid government ID. Standard check-in is at 2:00 PM.\n\nWarm regards,\nThe ${hotelName} Team`;

    return this.sendEmail({ to, subject: title, html, text });
  }

  /**
   * 3. Booking Rejected (Guest Email)
   */
  static async sendBookingRejected({
    to,
    guestName,
    bookingRef,
    rejectionReason,
    hotelName,
  }: {
    to: string;
    guestName: string;
    bookingRef: string;
    rejectionReason: string;
    hotelName: string;
  }) {
    const title = `Update Regarding Your Booking Request [Ref: ${bookingRef}]`;

    const html = compileEmailLayout(
      title,
      `
        <p style="margin-top: 0;">Dear ${guestName},</p>
        <p>We are writing to update you on the booking request you recently submitted to <strong>${hotelName}</strong>.</p>
        <p>Regrettably, we were unable to confirm your booking at this time for the following reason:</p>

        <div style="background-color: #F9EBEB; border: 1px solid #D4C9BB; border-radius: 6px; padding: 20px; margin: 24px 0; color: #B94040;">
          <p style="margin: 0; font-weight: 500;">${rejectionReason}</p>
        </div>

        <p>If you would like to search for alternative dates or room options, please visit our website or contact our front desk team. We would be happy to assist you in finding a suitable room for your stay.</p>
        <p>We apologize for any inconvenience this may cause and hope to welcome you to ${hotelName} in the future.</p>
        <p style="margin-bottom: 0;">Warm regards,<br>The ${hotelName} Team</p>
      `,
      hotelName
    );

    const text = `Dear ${guestName},\n\nWe are writing to update you on your booking request [Ref: ${bookingRef}] at ${hotelName}.\n\nRegrettably, we were unable to confirm your booking for the following reason:\n${rejectionReason}\n\nPlease visit our website to explore other dates or rooms. We apologize for the inconvenience.\n\nWarm regards,\nThe ${hotelName} Team`;

    return this.sendEmail({ to, subject: title, html, text });
  }

  /**
   * 4. Booking Auto-Cancelled (Guest Email)
   */
  static async sendBookingAutoCancelled({
    to,
    guestName,
    bookingRef,
    hotelName,
    expiryHours,
  }: {
    to: string;
    guestName: string;
    bookingRef: string;
    hotelName: string;
    expiryHours: number;
  }) {
    const title = `Booking Cancelled — Timeout [Ref: ${bookingRef}]`;

    const html = compileEmailLayout(
      title,
      `
        <p style="margin-top: 0;">Dear ${guestName},</p>
        <p>This is to inform you that your booking request at <strong>${hotelName}</strong> has been automatically cancelled because it was not confirmed or finalized within the required <strong>${expiryHours} hour</strong> period.</p>
        
        <div style="background-color: #F2EDE4; border: 1px solid #D4C9BB; border-radius: 6px; padding: 20px; margin: 24px 0;">
          <table cellpadding="4" cellspacing="0" style="font-size: 15px;">
            <tr><td style="color: #8A7060; font-weight: 500; padding-right: 16px;">Reference:</td><td style="font-weight: 600;">${bookingRef}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Status:</td><td style="color: #B94040; font-weight: 600;">Cancelled (Expired)</td></tr>
          </table>
        </div>

        <p>If you still wish to stay with us, we kindly ask you to submit a new reservation request via our landing page. Please note that room availability is subject to change.</p>
        <p>If you believe this was an error or if you have any questions, please contact our support team immediately.</p>
        <p style="margin-bottom: 0;">Warm regards,<br>The ${hotelName} Team</p>
      `,
      hotelName
    );

    const text = `Dear ${guestName},\n\nYour booking request [Ref: ${bookingRef}] at ${hotelName} has been automatically cancelled because it was not confirmed within ${expiryHours} hours.\n\nIf you still wish to stay with us, please submit a new reservation request.\n\nWarm regards,\nThe ${hotelName} Team`;

    return this.sendEmail({ to, subject: title, html, text });
  }

  /**
   * 5. Check-In Completed (Guest Welcome Email)
   */
  static async sendCheckInCompleted({
    to,
    guestName,
    bookingRef,
    roomNumber,
    checkOutDate,
    hotelName,
  }: {
    to: string;
    guestName: string;
    bookingRef: string;
    roomNumber: string;
    checkOutDate: Date;
    hotelName: string;
  }) {
    const title = `Welcome to ${hotelName}! [Room: ${roomNumber}]`;
    const outDateStr = format(checkOutDate, "PPP");

    const html = compileEmailLayout(
      title,
      `
        <p style="margin-top: 0;">Dear ${guestName},</p>
        <p style="font-size: 18px; color: #6B3F26; font-weight: 600;">Welcome to ${hotelName}!</p>
        <p>We are thrilled to have you stay with us. Your check-in has been completed, and your room is ready.</p>

        <div style="background-color: #F2EDE4; border: 1px solid #D4C9BB; border-radius: 6px; padding: 20px; margin: 24px 0;">
          <table cellpadding="4" cellspacing="0" width="100%" style="font-size: 15px;">
            <tr><td width="35%" style="color: #8A7060; font-weight: 500;">Room Number:</td><td style="font-weight: 600; font-size: 18px; color: #6B3F26;">${roomNumber}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Check-Out Date:</td><td>${outDateStr} (By 12:00 PM)</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Booking Ref:</td><td>${bookingRef}</td></tr>
          </table>
        </div>

        <p><strong>Need anything during your stay?</strong><br>
        Our reception is staffed 24/7. Simply dial <strong>0</strong> from your in-room phone, or stop by the front desk for recommendations, extra bedding, or room service requests.</p>
        
        <p>We hope you have an exceptionally comfortable stay with us!</p>
        <p style="margin-bottom: 0;">Warmest regards,<br>The Front Desk Team</p>
      `,
      hotelName
    );

    const text = `Dear ${guestName},\n\nWelcome to ${hotelName}!\n\nYour check-in is complete.\n- Room Number: ${roomNumber}\n- Check-Out Date: ${outDateStr} (By 12:00 PM)\n- Booking Ref: ${bookingRef}\n\nNeed anything? Dial 0 from your in-room phone to speak with the front desk.\n\nWarm regards,\nThe Front Desk Team`;

    return this.sendEmail({ to, subject: title, html, text });
  }

  /**
   * 6. Check-Out + Invoice (Guest Email)
   */
  static async sendCheckOutInvoice({
    to,
    guestName,
    bookingRef,
    invoiceNumber,
    subtotal,
    lateFee,
    taxAmount,
    grandTotal,
    paymentsMade,
    balanceDue,
    hotelName,
    settings,
    taxName,
    taxRate,
    invoicePdfBase64,
  }: {
    to: string;
    guestName: string;
    bookingRef: string;
    invoiceNumber: string;
    subtotal: string | number;
    lateFee?: string | number;
    taxAmount: string | number;
    grandTotal: string | number;
    paymentsMade: string | number;
    balanceDue: string | number;
    hotelName: string;
    settings: Pick<HotelSettings, "currency_symbol" | "currency_locale" | "currency">;
    taxName: string;
    taxRate: number;
    invoicePdfBase64: string;
  }) {
    const title = `Thank You for Staying with Us — Your Invoice [Ref: ${bookingRef}]`;

    const formattedSubtotal = formatCurrency(subtotal, settings);
    const numLateFee = typeof lateFee === "string" ? parseFloat(lateFee) : (lateFee || 0);
    const formattedLateFee = formatCurrency(numLateFee, settings);
    const formattedTax = formatCurrency(taxAmount, settings);
    const formattedTotal = formatCurrency(grandTotal, settings);
    const formattedPaid = formatCurrency(paymentsMade, settings);
    const formattedBalance = formatCurrency(balanceDue, settings);

    const html = compileEmailLayout(
      title,
      `
        <p style="margin-top: 0;">Dear ${guestName},</p>
        <p>Thank you for choosing to stay at <strong>${hotelName}</strong>. We hope you enjoyed your time with us, and we look forward to welcoming you back in the future.</p>
        <p>Your check-out is complete. Please find a summary of your final billing below. Your detailed PDF invoice is attached to this email.</p>

        <div style="background-color: #F2EDE4; border: 1px solid #D4C9BB; border-radius: 6px; padding: 20px; margin: 24px 0;">
          <h3 style="margin-top: 0; color: #3B2314; font-size: 16px; border-bottom: 1px solid #D4C9BB; padding-bottom: 8px;">Invoice Summary — ${invoiceNumber}</h3>
          <table cellpadding="4" cellspacing="0" width="100%" style="font-size: 15px;">
            <tr><td width="50%" style="color: #8A7060;">Room Charges & incidentals:</td><td align="right">${formattedSubtotal}</td></tr>
            ${numLateFee > 0 ? `<tr><td style="color: #B94040; font-weight: 500;">Late Check-Out Penalty:</td><td align="right" style="color: #B94040;">${formattedLateFee}</td></tr>` : ""}
            <tr><td style="color: #8A7060;">Tax (${taxRate}% ${taxName}):</td><td align="right">${formattedTax}</td></tr>
            <tr style="font-weight: 600;"><td style="border-top: 1px solid #D4C9BB; padding-top: 8px;">Grand Total:</td><td align="right" style="border-top: 1px solid #D4C9BB; padding-top: 8px; color: #6B3F26;">${formattedTotal}</td></tr>
            <tr><td style="color: #8A7060;">Payments Made:</td><td align="right" style="color: #4A7C59;">-${formattedPaid}</td></tr>
            <tr style="font-weight: 600; font-size: 16px;"><td style="border-top: 2px solid #6B3F26; padding-top: 8px;">Balance Due:</td><td align="right" style="border-top: 2px solid #6B3F26; padding-top: 8px;">${formattedBalance}</td></tr>
          </table>
        </div>

        <p>If you have any questions or require further assistance regarding this invoice, please do not hesitate to contact our accounting department.</p>
        <p style="margin-bottom: 0;">Warm regards,<br>The ${hotelName} Team</p>
      `,
      hotelName
    );

    const lateFeeText = numLateFee > 0 ? `- Late Check-Out Penalty: ${formattedLateFee}\n` : "";
    const text = `Dear ${guestName},\n\nThank you for staying at ${hotelName}. Your check-out is complete.\n\nInvoice Summary (${invoiceNumber}):\n- Charges & Incidentals: ${formattedSubtotal}\n${lateFeeText}- Tax: ${formattedTax}\n- Grand Total: ${formattedTotal}\n- Paid: ${formattedPaid}\n- Balance Due: ${formattedBalance}\n\nYour detailed invoice is attached to this email.\n\nWarm regards,\nThe ${hotelName} Team`;

    return this.sendEmail({
      to,
      subject: title,
      html,
      text,
      attachments: [
        {
          filename: `invoice-${invoiceNumber}.pdf`,
          content: invoicePdfBase64,
        },
      ],
    });
  }

  /**
   * 7. Receptionist Notification (Staff Email)
   */
  static async sendReceptionistNotification({
    staffEmails,
    guestName,
    bookingRef,
    roomTypeName,
    checkInDate,
    checkOutDate,
    hotelName,
    appUrl,
  }: {
    staffEmails: string[];
    guestName: string;
    bookingRef: string;
    roomTypeName: string;
    checkInDate: Date;
    checkOutDate: Date;
    hotelName: string;
    appUrl: string;
  }) {
    if (staffEmails.length === 0) return { success: true };
    const title = `[Action Required] New Pending Booking [Ref: ${bookingRef}]`;
    const inDateStr = format(checkInDate, "PPP");
    const outDateStr = format(checkOutDate, "PPP");

    const html = compileEmailLayout(
      title,
      `
        <p style="margin-top: 0; font-weight: 600; color: #6B3F26; font-size: 18px;">New Reservation Received</p>
        <p>A new online reservation has been submitted. Immediate action is required to confirm or reject this booking.</p>

        <div style="background-color: #F2EDE4; border: 1px solid #D4C9BB; border-radius: 6px; padding: 20px; margin: 24px 0;">
          <table cellpadding="4" cellspacing="0" width="100%" style="font-size: 15px;">
            <tr><td width="35%" style="color: #8A7060; font-weight: 500;">Reference:</td><td style="font-weight: 600; color: #6B3F26;">${bookingRef}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Guest Name:</td><td>${guestName}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Room Type:</td><td>${roomTypeName}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Check-In:</td><td>${inDateStr}</td></tr>
            <tr><td style="color: #8A7060; font-weight: 500;">Check-Out:</td><td>${outDateStr}</td></tr>
          </table>
        </div>

        <p style="text-align: center; margin: 32px 0;">
          <a href="${appUrl}/dashboard/bookings" style="background-color: #6B3F26; color: #FDFAF5; text-decoration: none; padding: 12px 24px; border-radius: 4px; font-weight: 600; font-size: 15px; display: inline-block;">
            Open Bookings Queue
          </a>
        </p>

        <p style="margin-bottom: 0; font-size: 13px; color: #8A7060;">Please review this booking within the bookings dashboard as soon as possible to secure guest satisfaction.</p>
      `,
      hotelName
    );

    const text = `New Reservation Received!\n\nReference: ${bookingRef}\nGuest Name: ${guestName}\nRoom Type: ${roomTypeName}\nCheck-In: ${inDateStr}\nCheck-Out: ${outDateStr}\n\nReview queue here: ${appUrl}/dashboard/bookings`;

    return this.sendEmail({ to: staffEmails, subject: title, html, text });
  }
}
