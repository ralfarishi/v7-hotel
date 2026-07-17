"use client";

import dynamic from "next/dynamic";

const BookingForm = dynamic(
  () => import("./BookingForm").then((mod) => mod.BookingForm),
  { ssr: false }
);

interface BookingPageClientProps {
  taxRate: number;
  taxName: string;
  termsAndConditions: string;
  hotelName: string;
  currencySymbol: string;
  currencyLocale: string;
}

export default function BookingPageClient({ taxRate, taxName, termsAndConditions, hotelName, currencySymbol, currencyLocale }: BookingPageClientProps) {
  return <BookingForm taxRate={taxRate} taxName={taxName} termsAndConditions={termsAndConditions} hotelName={hotelName} currencySymbol={currencySymbol} currencyLocale={currencyLocale} />;
}
