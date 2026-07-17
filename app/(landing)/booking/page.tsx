import { Suspense } from "react";
import BookingPageClient from "@/components/landing/BookingPageClient";
import { getSettings } from "@/lib/settings";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book Your Stay",
  description: "Complete the form below to submit your reservation request.",
};

export default async function BookingPage() {
	const settings = await getSettings();

	return (
		<div className="flex flex-col flex-grow pt-44 md:pt-48 pb-16 px-6 max-w-7xl mx-auto w-full gap-8">
			{/* Page Header */}
			<div className="text-center flex flex-col gap-3">
				<span className="text-xs uppercase tracking-[0.25em] font-semibold text-muted">
					Reservations
				</span>
				<h1 className="font-display text-h1 text-secondary font-semibold">Book Your Stay</h1>
				<p className="text-sm text-muted max-w-md mx-auto">
					Please complete the form below to submit your reservation request.
				</p>
			</div>

			{/* Booking Form with Suspense Boundary for useSearchParams */}
			<Suspense
				fallback={
					<div className="w-full max-w-4xl mx-auto h-[500px] bg-foreground/40 animate-pulse rounded-card border border-border/30" />
				}
			>
				<BookingPageClient 
					taxRate={settings.tax_rate} 
					taxName={settings.tax_name} 
					termsAndConditions={settings.hotel_terms_conditions || "Standard terms and conditions apply."}
					hotelName={settings.hotel_name}
					currencySymbol={settings.currency_symbol}
					currencyLocale={settings.currency_locale}
				/>
			</Suspense>
		</div>
	);
}

