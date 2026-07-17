import { db } from "@/db";
import { bookings, invoices } from "@/db/schema";
import { count } from "drizzle-orm";
import { getSettings } from "@/lib/settings";
import crypto from "crypto";

export async function generateFormattedReference(entityType: "booking" | "invoice", txClient: any = db): Promise<string> {
  const settings = await getSettings();
  const formatStr = entityType === "booking" 
    ? (settings.booking_ref_format || "HTL-{MIX:6}")
    : (settings.invoice_format || "INV/{YYYYMMDD}/{NUM:6}");
  
  const date = new Date();
  const yyyy = date.getFullYear().toString();
  const mm = (date.getMonth() + 1).toString().padStart(2, "0");
  const dd = date.getDate().toString().padStart(2, "0");
  
  let result = formatStr
    .replace(/{YYYY}/g, yyyy)
    .replace(/{MM}/g, mm)
    .replace(/{DD}/g, dd)
    .replace(/{YYYYMMDD}/g, `${yyyy}${mm}${dd}`);

  const getRandomChars = (len: number, chars: string) => {
    let res = "";
    for (let i = 0; i < len; i++) {
      res += chars.charAt(crypto.randomInt(0, chars.length));
    }
    return res;
  };

  result = result.replace(/{NUM:(\d+)}/g, (match: string, p1: string) => {
    return getRandomChars(parseInt(p1, 10), "0123456789");
  });

  result = result.replace(/{ALPHA:(\d+)}/g, (match: string, p1: string) => {
    return getRandomChars(parseInt(p1, 10), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  });

  result = result.replace(/{MIX:(\d+)}/g, (match: string, p1: string) => {
    return getRandomChars(parseInt(p1, 10), "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789");
  });

  if (result.includes("{SEQ:")) {
    let seq = 1;
    if (entityType === "booking") {
      const [{ value }] = await txClient.select({ value: count() }).from(bookings);
      seq = value + 1;
    } else {
      const [{ value }] = await txClient.select({ value: count() }).from(invoices);
      seq = value + 1;
    }
    result = result.replace(/{SEQ:(\d+)}/g, (match: string, p1: string) => {
      return seq.toString().padStart(parseInt(p1, 10), "0");
    });
  }

  return result;
}

export { validateReferenceFormat } from "./reference-validation";
