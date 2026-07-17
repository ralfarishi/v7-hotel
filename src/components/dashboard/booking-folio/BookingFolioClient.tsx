"use client";

import { differenceInDays, startOfDay, format } from "date-fns";
import { useState } from "react";
import { StayStatusPanel } from "./StayStatusPanel";
import { StayDetailsCard } from "./StayDetailsCard";
import { GuestProfileCard } from "./GuestProfileCard";
import { FolioChargesStatement } from "./FolioChargesStatement";
import { PaymentsLedgerTable } from "./PaymentsLedgerTable";
import { useQuery } from "@tanstack/react-query";
import { getHotelSettingsAction } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download } from "iconoir-react";
import { useRouter } from "next/navigation";
import { RecordPaymentForm } from "@/components/dashboard/billing/RecordPaymentForm";
import { ExtraChargesForm } from "@/components/dashboard/billing/ExtraChargesForm";
// Dialog not used

export function BookingFolioClient({ booking }: { booking: any }) {
  const router = useRouter();
  
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showChargeModal, setShowChargeModal] = useState(false);

  const { data: settingsRaw } = useQuery({
    queryKey: ["hotelSettings"],
    queryFn: async () => {
      const res = await getHotelSettingsAction();
      if (res && "error" in res && res.error) throw new Error(res.error.message);
      const map: Record<string, string> = {};
      for (const row of res.data || []) map[row.key] = row.value;
      return map;
    },
  });

  const currencySymbol = settingsRaw?.currency_symbol || "Rp";
  const currencyLocale = settingsRaw?.currency_locale || "id-ID";
  const taxEnabled = settingsRaw?.tax_enabled !== "false";
  const taxName = settingsRaw?.tax_name || "Tax";
  const taxRate = settingsRaw?.tax_rate ? parseFloat(settingsRaw.tax_rate) : 11;

  const nights = Math.max(1, differenceInDays(
    startOfDay(new Date(booking.checkOutDate)),
    startOfDay(new Date(booking.checkInDate))
  ));
  
  // Calculate dynamic late fee for checked-in bookings
  let effectiveLateFee = Number(booking.lateCheckoutFee || 0);
  if (booking.status === "checked_in") {
    const now = new Date();
    const todayStr = format(now, "yyyy-MM-dd");
    const checkOutDateStr = format(new Date(booking.checkOutDate), "yyyy-MM-dd");
    const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
    const lateGrace = settingsRaw?.late_checkout_grace_cutoff || "13:00";
    const lateHalf = settingsRaw?.late_checkout_half_cutoff || "18:00";
    const basePrice = Number(booking.room?.roomType?.basePrice || 0);
    
    if (todayStr >= checkOutDateStr) {
      if (todayStr > checkOutDateStr) {
        effectiveLateFee = basePrice * 1.0;
      } else if (currentTime > lateHalf) {
        effectiveLateFee = basePrice * 1.0;
      } else if (currentTime > lateGrace) {
        effectiveLateFee = basePrice * 0.5;
      }
    }
  }

  const nightlyRate = (Number(booking.totalPrice) - Number(booking.lateCheckoutFee || 0)) / nights;

  const totalPaid = booking.paymentRecords
    .filter((p: any) => p.paymentType !== "refund")
    .reduce((sum: number, p: any) => sum + Number(p.amount), 0) -
    booking.paymentRecords
      .filter((p: any) => p.paymentType === "refund")
      .reduce((sum: number, p: any) => sum + Number(p.amount), 0);

  const totalCharges = booking.extraCharges.reduce((sum: number, c: any) => sum + Number(c.amount), 0);
  const subtotalDue = Number(booking.totalPrice) + totalCharges + effectiveLateFee;
  const totalTax = taxEnabled ? subtotalDue * (taxRate / 100) : 0;
  const totalDue = subtotalDue + totalTax;
  const balanceDue = totalDue - totalPaid;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="size-4" />
          </Button>
          <h1 className="text-h2 font-display text-secondary">
            Folio {booking.bookingRef}
          </h1>
        </div>
        
        {booking.status === "checked_out" && (
          <Button 
            variant="default" 
            size="sm" 
            onClick={() => window.open(`/api/invoices/${booking.bookingRef}`, '_blank')}
            className="flex items-center gap-2 shadow-sm h-9"
          >
            <Download className="size-4" />
            <span className="hidden sm:inline">Download Invoice</span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <StayDetailsCard 
            roomNumber={booking.room?.roomNumber}
            roomTypeName={booking.room?.roomType?.name}
            checkInDate={booking.checkInDate}
            checkOutDate={booking.checkOutDate}
            actualCheckIn={booking.actualCheckIn}
            actualCheckOut={booking.actualCheckOut}
          />
          <FolioChargesStatement 
            bookingId={booking.id}
            status={booking.status}
            totalPrice={booking.totalPrice}
            extraCharges={booking.extraCharges}
            lateCheckoutFee={effectiveLateFee.toString()}
            nights={nights}
            nightlyRate={nightlyRate}
            currencySymbol={currencySymbol}
            currencyLocale={currencyLocale}
            taxEnabled={taxEnabled}
            taxName={taxName}
            taxRate={taxRate}
            onAddIncidentalClick={() => setShowChargeModal(true)}
          />
          <PaymentsLedgerTable 
            bookingId={booking.id}
            status={booking.status}
            paymentRecords={booking.paymentRecords}
            totalPaid={totalPaid}
            balanceDue={balanceDue}
            currencySymbol={currencySymbol}
            currencyLocale={currencyLocale}
            onRecordPaymentClick={() => setShowPaymentModal(true)}
          />
        </div>
        <div className="space-y-6">
          <StayStatusPanel 
            status={booking.status}
            paymentStatus={booking.paymentStatus}
            source={booking.source}
          />
          <GuestProfileCard guest={booking.guest} />
        </div>
      </div>

      {showPaymentModal && (
        <RecordPaymentForm
          bookingId={booking.id}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={() => { 
            setShowPaymentModal(false); 
            router.refresh(); 
          }}
        />
      )}

      {showChargeModal && (
        <ExtraChargesForm
          bookingId={booking.id}
          onClose={() => setShowChargeModal(false)}
          onSuccess={() => { 
            setShowChargeModal(false); 
            router.refresh(); 
          }}
        />
      )}
    </div>
  );
}
