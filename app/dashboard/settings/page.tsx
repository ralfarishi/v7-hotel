"use client";

import { useReducer, useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { InfoCircle } from "iconoir-react";

import { Button } from "@/components/ui/button";
import { updateHotelSettings, getHotelSettingsAction } from "@/actions/settings";
import { getCurrentProfile } from "@/actions/employees";
import { validateReferenceFormat } from "@/lib/reference-validation";

type HotelSettingRow = {
	key: string;
	value: string;
	description: string | null;
};

export default function SettingsPage() {
	const queryClient = useQueryClient();

	// 1. Fetch current user role on client side to enforce admin gate using Server Action
	const { data: profile, isLoading: isLoadingProfile } = useQuery({
		queryKey: ["profile"],
		queryFn: async () => {
			const res = await getCurrentProfile();
			if ("error" in res && res.error) {
				throw new Error(res.error.message);
			}
			return res.data;
		},
	});

	// 2. Fetch all hotel settings from the database
	const { data: settingsRows, isLoading: isLoadingSettings } = useQuery<HotelSettingRow[]>({
		queryKey: ["hotelSettingsRows"],
		queryFn: async () => {
			const res = await getHotelSettingsAction();
			if (res && "error" in res && res.error) {
				throw new Error(res.error.message);
			}
			return (res.data || []) as HotelSettingRow[];
		},
	});

	// 3. Mutation to save settings updates
	const saveMutation = useMutation({
		mutationFn: async (updatedSettings: Record<string, string>) => {
			const res = await updateHotelSettings(updatedSettings);
			if (res && res.error) {
				throw new Error(res.error.message);
			}
			return res.data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["hotelSettingsRows"] });
			queryClient.invalidateQueries({ queryKey: ["hotelSettings"] });
		},
	});

	if (isLoadingProfile || isLoadingSettings) {
		return (
			<div className="h-64 bg-foreground border border-border/30 rounded-card animate-pulse" />
		);
	}

	if (profile?.role !== "admin") {
		return (
			<div className="flex flex-col items-center justify-center p-12 bg-foreground border border-danger/20 rounded-card text-center gap-4">
				<InfoCircle className="size-10 text-danger" />
				<h3 className="font-display text-h3 text-secondary font-bold">Access Forbidden</h3>
				<p className="text-xs text-muted max-w-sm">
					You do not have administrative privileges to access hotel system settings. Please contact
					the administrator.
				</p>
			</div>
		);
	}

	return settingsRows ? (
		<SettingsForm
			settings={settingsRows}
			onSave={saveMutation.mutateAsync}
			isSaving={saveMutation.isPending}
		/>
	) : null;
}

/* ============================================================
   Nested Settings Form Component
   ============================================================ */
interface SettingsFormProps {
	settings: HotelSettingRow[];
	onSave: (updatedSettings: Record<string, string>) => Promise<unknown>;
	isSaving: boolean;
}

interface State {
	hotelName: string;
	timezone: string;
	taxName: string;
	taxRate: string;
	taxInclusive: string;
	currency: string;
	currencySymbol: string;
	currencyLocale: string;
	bookingExpiry: string;
	bookingRefFormat: string;
	invoiceFormat: string;
	
	// Operational Policies
	timeStandardCheckin: string;
	timeStandardCheckout: string;
	earlyCheckinFullCutoff: string;
	earlyCheckinHalfCutoff: string;
	unsecuredReleaseTime: string;
	guaranteedReleaseTime: string;
	lateCheckoutGraceCutoff: string;
	lateCheckoutHalfCutoff: string;
	hotelTermsConditions: string;

	message: { type: "success" | "error"; text: string } | null;
}

type Action =
	| { type: "SET_HOTEL_NAME"; payload: string }
	| { type: "SET_TIMEZONE"; payload: string }
	| { type: "SET_TAX_NAME"; payload: string }
	| { type: "SET_TAX_RATE"; payload: string }
	| { type: "SET_TAX_INCLUSIVE"; payload: string }
	| { type: "SET_CURRENCY"; payload: string }
	| { type: "SET_CURRENCY_SYMBOL"; payload: string }
	| { type: "SET_CURRENCY_LOCALE"; payload: string }
	| { type: "SET_BOOKING_EXPIRY"; payload: string }
	| { type: "SET_BOOKING_REF_FORMAT"; payload: string }
	| { type: "SET_INVOICE_FORMAT"; payload: string }
	| { type: "SET_TIME_STANDARD_CHECKIN"; payload: string }
	| { type: "SET_TIME_STANDARD_CHECKOUT"; payload: string }
	| { type: "SET_EARLY_CHECKIN_FULL_CUTOFF"; payload: string }
	| { type: "SET_EARLY_CHECKIN_HALF_CUTOFF"; payload: string }
	| { type: "SET_UNSECURED_RELEASE_TIME"; payload: string }
	| { type: "SET_GUARANTEED_RELEASE_TIME"; payload: string }
	| { type: "SET_LATE_CHECKOUT_GRACE_CUTOFF"; payload: string }
	| { type: "SET_LATE_CHECKOUT_HALF_CUTOFF"; payload: string }
	| { type: "SET_HOTEL_TERMS_CONDITIONS"; payload: string }
	| { type: "SET_MESSAGE"; payload: { type: "success" | "error"; text: string } | null };

function reducer(state: State, action: Action): State {
	switch (action.type) {
		case "SET_HOTEL_NAME":
			return { ...state, hotelName: action.payload };
		case "SET_TIMEZONE":
			return { ...state, timezone: action.payload };
		case "SET_TAX_NAME":
			return { ...state, taxName: action.payload };
		case "SET_TAX_RATE":
			return { ...state, taxRate: action.payload };
		case "SET_TAX_INCLUSIVE":
			return { ...state, taxInclusive: action.payload };
		case "SET_CURRENCY":
			return { ...state, currency: action.payload };
		case "SET_CURRENCY_SYMBOL":
			return { ...state, currencySymbol: action.payload };
		case "SET_CURRENCY_LOCALE":
			return { ...state, currencyLocale: action.payload };
		case "SET_BOOKING_EXPIRY":
			return { ...state, bookingExpiry: action.payload };
		case "SET_BOOKING_REF_FORMAT":
			return { ...state, bookingRefFormat: action.payload };
		case "SET_INVOICE_FORMAT":
			return { ...state, invoiceFormat: action.payload };
		case "SET_TIME_STANDARD_CHECKIN":
			return { ...state, timeStandardCheckin: action.payload };
		case "SET_TIME_STANDARD_CHECKOUT":
			return { ...state, timeStandardCheckout: action.payload };
		case "SET_EARLY_CHECKIN_FULL_CUTOFF":
			return { ...state, earlyCheckinFullCutoff: action.payload };
		case "SET_EARLY_CHECKIN_HALF_CUTOFF":
			return { ...state, earlyCheckinHalfCutoff: action.payload };
		case "SET_UNSECURED_RELEASE_TIME":
			return { ...state, unsecuredReleaseTime: action.payload };
		case "SET_GUARANTEED_RELEASE_TIME":
			return { ...state, guaranteedReleaseTime: action.payload };
		case "SET_LATE_CHECKOUT_GRACE_CUTOFF":
			return { ...state, lateCheckoutGraceCutoff: action.payload };
		case "SET_LATE_CHECKOUT_HALF_CUTOFF":
			return { ...state, lateCheckoutHalfCutoff: action.payload };
		case "SET_HOTEL_TERMS_CONDITIONS":
			return { ...state, hotelTermsConditions: action.payload };
		case "SET_MESSAGE":
			return { ...state, message: action.payload };
		default:
			return state;
	}
}

function SettingsForm({ settings, onSave, isSaving }: SettingsFormProps) {
	// Helper to find a setting value by key
	const getValue = (key: string) => settings.find((s) => s.key === key)?.value || "";

	// Initialize form state directly from props using useReducer
	const [state, dispatch] = useReducer(reducer, null, () => ({
		hotelName: getValue("hotel_name"),
		timezone: getValue("timezone"),
		taxName: getValue("tax_name"),
		taxRate: getValue("tax_rate"),
		taxInclusive: getValue("tax_inclusive"),
		currency: getValue("currency"),
		currencySymbol: getValue("currency_symbol"),
		currencyLocale: getValue("currency_locale"),
		bookingExpiry: getValue("booking_expiry_hours"),
		bookingRefFormat: getValue("booking_ref_format") || "HTL-{MIX:6}",
		invoiceFormat: getValue("invoice_format") || "INV/{YYYYMMDD}/{NUM:6}",
		timeStandardCheckin: getValue("time_standard_checkin") || "14:00",
		timeStandardCheckout: getValue("time_standard_checkout") || "12:00",
		earlyCheckinFullCutoff: getValue("early_checkin_full_cutoff") || "08:00",
		earlyCheckinHalfCutoff: getValue("early_checkin_half_cutoff") || "12:00",
		unsecuredReleaseTime: getValue("unsecured_release_time") || "18:00",
		guaranteedReleaseTime: getValue("guaranteed_release_time") || "02:00",
		lateCheckoutGraceCutoff: getValue("late_checkout_grace_cutoff") || "13:00",
		lateCheckoutHalfCutoff: getValue("late_checkout_half_cutoff") || "18:00",
		hotelTermsConditions: getValue("hotel_terms_conditions"),
		message: null,
	}));

	const bookingRefErr = validateReferenceFormat(state.bookingRefFormat);
	const invoiceErr = validateReferenceFormat(state.invoiceFormat);

	const date = new Date();
	const yyyy = date.getFullYear().toString();
	const mm = (date.getMonth() + 1).toString().padStart(2, "0");
	const dd = date.getDate().toString().padStart(2, "0");

	let previewBookingRef = "";
	if (bookingRefErr) {
		previewBookingRef = `Error: ${bookingRefErr}`;
	} else {
		let bRef = state.bookingRefFormat
			.replace(/{YYYY}/g, yyyy)
			.replace(/{MM}/g, mm)
			.replace(/{DD}/g, dd)
			.replace(/{YYYYMMDD}/g, `${yyyy}${mm}${dd}`);

		bRef = bRef.replace(/{NUM:(\d+)}/g, (m, p1) => "8".repeat(parseInt(p1, 10)));
		bRef = bRef.replace(/{ALPHA:(\d+)}/g, (m, p1) => "X".repeat(parseInt(p1, 10)));
		bRef = bRef.replace(/{MIX:(\d+)}/g, (m, p1) =>
			"A9".repeat(Math.ceil(parseInt(p1, 10) / 2)).substring(0, parseInt(p1, 10)),
		);

		previewBookingRef = bRef;
	}

	let previewInvoice = "";
	if (invoiceErr) {
		previewInvoice = `Error: ${invoiceErr}`;
	} else {
		let res = state.invoiceFormat
			.replace(/{YYYY}/g, yyyy)
			.replace(/{MM}/g, mm)
			.replace(/{DD}/g, dd)
			.replace(/{YYYYMMDD}/g, `${yyyy}${mm}${dd}`);

		res = res.replace(/{NUM:(\d+)}/g, (m, p1) => "8".repeat(parseInt(p1, 10)));
		res = res.replace(/{ALPHA:(\d+)}/g, (m, p1) => "X".repeat(parseInt(p1, 10)));
		res = res.replace(/{MIX:(\d+)}/g, (m, p1) =>
			"A9".repeat(Math.ceil(parseInt(p1, 10) / 2)).substring(0, parseInt(p1, 10)),
		);

		previewInvoice = res;
	}

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		dispatch({ type: "SET_MESSAGE", payload: null });

		const bookingRefErrCheck = validateReferenceFormat(state.bookingRefFormat);
		if (bookingRefErrCheck) {
			dispatch({
				type: "SET_MESSAGE",
				payload: { type: "error", text: `Booking Reference Format Error: ${bookingRefErrCheck}` },
			});
			return;
		}

		const invoiceErrCheck = validateReferenceFormat(state.invoiceFormat);
		if (invoiceErrCheck) {
			dispatch({
				type: "SET_MESSAGE",
				payload: { type: "error", text: `Invoice Number Format Error: ${invoiceErrCheck}` },
			});
			return;
		}

		const data: Record<string, string> = {
			hotel_name: state.hotelName,
			timezone: state.timezone,
			tax_name: state.taxName,
			tax_rate: state.taxRate,
			tax_inclusive: state.taxInclusive,
			currency: state.currency,
			currency_symbol: state.currencySymbol,
			currency_locale: state.currencyLocale,
			booking_expiry_hours: state.bookingExpiry,
			booking_ref_format: state.bookingRefFormat,
			invoice_format: state.invoiceFormat,
			time_standard_checkin: state.timeStandardCheckin,
			time_standard_checkout: state.timeStandardCheckout,
			early_checkin_full_cutoff: state.earlyCheckinFullCutoff,
			early_checkin_half_cutoff: state.earlyCheckinHalfCutoff,
			unsecured_release_time: state.unsecuredReleaseTime,
			guaranteed_release_time: state.guaranteedReleaseTime,
			late_checkout_grace_cutoff: state.lateCheckoutGraceCutoff,
			late_checkout_half_cutoff: state.lateCheckoutHalfCutoff,
			hotel_terms_conditions: state.hotelTermsConditions,
		};

		try {
			await onSave(data);
			dispatch({
				type: "SET_MESSAGE",
				payload: { type: "success", text: "Settings saved successfully." },
			});
		} catch (err: unknown) {
			const errMsg = err instanceof Error ? err.message : "Failed to save settings.";
			dispatch({ type: "SET_MESSAGE", payload: { type: "error", text: errMsg } });
		}
	};

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-6">
			{state.message && (
				<div
					className={`p-4 rounded-card border text-xs font-semibold flex items-center gap-2 ${
						state.message.type === "success"
							? "bg-success/10 border-success/35 text-success"
							: "bg-danger/10 border-danger/35 text-danger"
					}`}
				>
					<InfoCircle className="size-4 shrink-0" />
					{state.message.text}
				</div>
			)}

			<GeneralSettingsSection state={state} dispatch={dispatch} />

			<TaxConfigurationSection state={state} dispatch={dispatch} />

			<CurrencySettingsSection state={state} dispatch={dispatch} />

			<PolicySettingsSection state={state} dispatch={dispatch} />

			<ReferenceFormattingSection state={state} dispatch={dispatch} />

			{/* Actions */}
			<div className="flex justify-end border-t border-border/30 pt-6">
				<Button type="submit" disabled={isSaving} className="w-full sm:w-auto px-8">
					{isSaving ? "Saving..." : "Save Configuration"}
				</Button>
			</div>
		</form>
	);
}



function GeneralSettingsSection({ state, dispatch }: any) {
  return (
    <>
      {/* General Settings */}
			<div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
				<h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
					General Settings
				</h3>
				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div className="flex flex-col gap-1.5">
						<label
							htmlFor="field-c33dd1"
							className="text-xs uppercase tracking-widest text-muted font-bold"
						>
							Hotel Name
						</label>
						<input
							id="field-c33dd1"
							type="text"
							value={state.hotelName}
							onChange={(e) => dispatch({ type: "SET_HOTEL_NAME", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							required
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<label
							htmlFor="field-236df5"
							className="text-xs uppercase tracking-widest text-muted font-bold"
						>
							Timezone
						</label>
						<input
							id="field-236df5"
							type="text"
							value={state.timezone}
							onChange={(e) => dispatch({ type: "SET_TIMEZONE", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							required
						/>
					</div>
				</div>
			</div>
    </>
  );
}

function TaxConfigurationSection({ state, dispatch }: any) {
  return (
    <>
      {/* Tax Configuration */}
			<div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
				<h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
					Tax Configuration (PPN/VAT)
				</h3>
				<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
					<div className="flex flex-col gap-1.5">
						<label
							htmlFor="field-7f6fe2"
							className="text-xs uppercase tracking-widest text-muted font-bold"
						>
							Tax Name
						</label>
						<input
							id="field-7f6fe2"
							type="text"
							value={state.taxName}
							onChange={(e) => dispatch({ type: "SET_TAX_NAME", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							required
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<label
							htmlFor="field-a25a81"
							className="text-xs uppercase tracking-widest text-muted font-bold"
						>
							Tax Rate (%)
						</label>
						<input
							id="field-a25a81"
							type="number"
							step="0.01"
							min="0"
							max="100"
							value={state.taxRate}
							onChange={(e) => dispatch({ type: "SET_TAX_RATE", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							required
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<label
							htmlFor="field-aa2383"
							className="text-xs uppercase tracking-widest text-muted font-bold"
						>
							Tax Inclusive
						</label>
						<select
							id="field-aa2383"
							value={state.taxInclusive}
							onChange={(e) => dispatch({ type: "SET_TAX_INCLUSIVE", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
						>
							<option value="true">Inclusive</option>
							<option value="false">Exclusive</option>
						</select>
					</div>
				</div>
			</div>
    </>
  );
}

function CurrencySettingsSection({ state, dispatch }: any) {
  return (
    <>
      {/* Currency Settings */}
			<div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
				<h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
					Currency & Locale Config
				</h3>
				<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
					<div className="flex flex-col gap-1.5">
						<label
							htmlFor="field-eaf44b"
							className="text-xs uppercase tracking-widest text-muted font-bold"
						>
							Currency Code
						</label>
						<input
							id="field-eaf44b"
							type="text"
							value={state.currency}
							onChange={(e) => dispatch({ type: "SET_CURRENCY", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							placeholder="e.g. IDR"
							required
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<label
							htmlFor="field-94cebe"
							className="text-xs uppercase tracking-widest text-muted font-bold"
						>
							Currency Symbol
						</label>
						<input
							id="field-94cebe"
							type="text"
							value={state.currencySymbol}
							onChange={(e) => dispatch({ type: "SET_CURRENCY_SYMBOL", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							placeholder="e.g. Rp"
							required
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<label
							htmlFor="field-dc22ed"
							className="text-xs uppercase tracking-widest text-muted font-bold"
						>
							Format Locale
						</label>
						<input
							id="field-dc22ed"
							type="text"
							value={state.currencyLocale}
							onChange={(e) => dispatch({ type: "SET_CURRENCY_LOCALE", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							placeholder="e.g. id-ID"
							required
						/>
					</div>
				</div>
			</div>
    </>
  );
}

function PolicySettingsSection({ state, dispatch }: any) {
  return (
    <>
      {/* Policy Settings */}
			<div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
				<h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2 flex items-center justify-between">
					<span>Operational Policies & Timings</span>
				</h3>
				
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
					<div className="flex flex-col gap-1.5">
						<label htmlFor="time-standard-checkin" className="text-[10px] uppercase tracking-widest text-muted font-bold">Standard Check-In</label>
						<input
							id="time-standard-checkin"
							type="time"
							value={state.timeStandardCheckin}
							onChange={(e) => dispatch({ type: "SET_TIME_STANDARD_CHECKIN", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							required
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<label htmlFor="time-standard-checkout" className="text-[10px] uppercase tracking-widest text-muted font-bold">Standard Check-Out</label>
						<input
							id="time-standard-checkout"
							type="time"
							value={state.timeStandardCheckout}
							onChange={(e) => dispatch({ type: "SET_TIME_STANDARD_CHECKOUT", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							required
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<label htmlFor="booking-expiry" className="text-[10px] uppercase tracking-widest text-muted font-bold">Pending Expiry (Hours)</label>
						<input
							id="booking-expiry"
							type="number" min="1" step="1"
							value={state.bookingExpiry}
							onChange={(e) => dispatch({ type: "SET_BOOKING_EXPIRY", payload: e.target.value })}
							className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
							required
						/>
					</div>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
					{/* Early Check-in */}
					<div className="flex flex-col gap-3 p-4 bg-surface/20 border border-border/40 rounded-card">
						<h4 className="text-xs font-bold text-secondary">Early Check-In Cutoffs</h4>
						<div className="flex flex-col gap-1.5">
							<label htmlFor="early-checkin-full" className="text-[10px] uppercase tracking-widest text-muted font-bold">Before time = 100% Fee</label>
							<input
								id="early-checkin-full"
								type="time"
								value={state.earlyCheckinFullCutoff}
								onChange={(e) => dispatch({ type: "SET_EARLY_CHECKIN_FULL_CUTOFF", payload: e.target.value })}
								className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
								required
							/>
						</div>
						<div className="flex flex-col gap-1.5">
							<label htmlFor="early-checkin-half" className="text-[10px] uppercase tracking-widest text-muted font-bold">Before time = 50% Fee</label>
							<input
								id="early-checkin-half"
								type="time"
								value={state.earlyCheckinHalfCutoff}
								onChange={(e) => dispatch({ type: "SET_EARLY_CHECKIN_HALF_CUTOFF", payload: e.target.value })}
								className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
								required
							/>
						</div>
					</div>

					{/* Late Check-out */}
					<div className="flex flex-col gap-3 p-4 bg-surface/20 border border-border/40 rounded-card">
						<h4 className="text-xs font-bold text-secondary">Late Check-Out Cutoffs</h4>
						<div className="flex flex-col gap-1.5">
							<label htmlFor="late-checkout-grace" className="text-[10px] uppercase tracking-widest text-muted font-bold">Grace Period Ends</label>
							<input
								id="late-checkout-grace"
								type="time"
								value={state.lateCheckoutGraceCutoff}
								onChange={(e) => dispatch({ type: "SET_LATE_CHECKOUT_GRACE_CUTOFF", payload: e.target.value })}
								className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
								required
							/>
						</div>
						<div className="flex flex-col gap-1.5">
							<label htmlFor="late-checkout-half" className="text-[10px] uppercase tracking-widest text-muted font-bold">After time = 100% Fee (else 50%)</label>
							<input
								id="late-checkout-half"
								type="time"
								value={state.lateCheckoutHalfCutoff}
								onChange={(e) => dispatch({ type: "SET_LATE_CHECKOUT_HALF_CUTOFF", payload: e.target.value })}
								className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
								required
							/>
						</div>
					</div>
					
					{/* Auto-Release / No-Show */}
					<div className="flex flex-col gap-3 p-4 bg-surface/20 border border-border/40 rounded-card sm:col-span-2">
						<h4 className="text-xs font-bold text-secondary">Auto-Release / No-Show Times</h4>
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div className="flex flex-col gap-1.5">
								<label htmlFor="unsecured-release-time" className="text-[10px] uppercase tracking-widest text-muted font-bold">Unsecured Bookings (Same Day)</label>
								<input
									id="unsecured-release-time"
									type="time"
									value={state.unsecuredReleaseTime}
									onChange={(e) => dispatch({ type: "SET_UNSECURED_RELEASE_TIME", payload: e.target.value })}
									className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
									required
								/>
							</div>
							<div className="flex flex-col gap-1.5">
								<label htmlFor="guaranteed-release-time" className="text-[10px] uppercase tracking-widest text-muted font-bold">Guaranteed Bookings (Next Day)</label>
								<input
									id="guaranteed-release-time"
									type="time"
									value={state.guaranteedReleaseTime}
									onChange={(e) => dispatch({ type: "SET_GUARANTEED_RELEASE_TIME", payload: e.target.value })}
									className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
									required
								/>
							</div>
						</div>
					</div>
				</div>
			</div>

			{/* Terms & Conditions */}
			<div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
				<h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
					Terms & Conditions
				</h3>
				<p className="text-[10px] text-muted mb-1 -mt-2">
					This Markdown content will be displayed to guests during the public booking flow. They must agree to these terms before confirming their reservation. Make sure to detail your cancellation, early departure, and fee policies here.
				</p>
				<div className="flex flex-col gap-1.5">
					<label htmlFor="hotel-terms" className="sr-only">Hotel Terms and Conditions</label>
					<textarea
						id="hotel-terms"
						value={state.hotelTermsConditions}
						onChange={(e) => dispatch({ type: "SET_HOTEL_TERMS_CONDITIONS", payload: e.target.value })}
						className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary min-h-[250px] resize-y font-mono"
						required
					/>
				</div>
			</div>
    </>
  );
}

function ReferenceFormattingSection({ state, dispatch }: any) {
  const bookingRefErr = validateReferenceFormat(state.bookingRefFormat);
  const invoiceErr = validateReferenceFormat(state.invoiceFormat);

  const date = new Date();
  const yyyy = date.getFullYear().toString();
  const mm = (date.getMonth() + 1).toString().padStart(2, "0");
  const dd = date.getDate().toString().padStart(2, "0");

  const computePreview = (format: string, err: string | null) => {
    if (err) return `Error: ${err}`;
    let result = format
      .replace(/{YYYY}/g, yyyy)
      .replace(/{MM}/g, mm)
      .replace(/{DD}/g, dd)
      .replace(/{YYYYMMDD}/g, `${yyyy}${mm}${dd}`);
    result = result.replace(/{NUM:(\d+)}/g, (_m, p1) => "8".repeat(parseInt(p1, 10)));
    result = result.replace(/{ALPHA:(\d+)}/g, (_m, p1) => "X".repeat(parseInt(p1, 10)));
    result = result.replace(/{MIX:(\d+)}/g, (_m, p1) =>
      "A9".repeat(Math.ceil(parseInt(p1, 10) / 2)).substring(0, parseInt(p1, 10)),
    );
    return result;
  };

  const previewBookingRef = computePreview(state.bookingRefFormat, bookingRefErr);
  const previewInvoice = computePreview(state.invoiceFormat, invoiceErr);

  return (
    <>
      {/* Reference Formatting Configuration */}
			<div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-6">
				<div>
					<h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
						Reference Formatting Configuration
					</h3>
					<p className="text-[10px] text-muted mt-2">
						Configure the structure of generated identifiers for reservations and billing documents.
					</p>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
					{/* Booking Reference Panel */}
					<div className="flex flex-col justify-between p-5 bg-surface/10 border border-border/40 rounded-card gap-4">
						<div className="flex flex-col gap-3">
							<div className="flex flex-col gap-1">
								<label
									htmlFor="field-booking-format"
									className="text-xs uppercase tracking-widest text-secondary font-bold"
								>
									Booking Reference Format
								</label>
								<p className="text-[10px] text-muted leading-relaxed">
									Format for reservations. Available tokens: <code className="font-mono bg-surface/30 px-1 py-0.5 rounded text-primary">{"{YYYYMMDD}"}</code>, <code className="font-mono bg-surface/30 px-1 py-0.5 rounded text-primary">{"{NUM:5}"}</code>, <code className="font-mono bg-surface/30 px-1 py-0.5 rounded text-primary">{"{ALPHA:5}"}</code>, <code className="font-mono bg-surface/30 px-1 py-0.5 rounded text-primary">{"{MIX:5}"}</code>.
								</p>
								<p className="text-[10px] text-muted italic">
									* You can change the number of generated characters (limit: 4 to 8, e.g. {"{MIX:6}"}).
								</p>
							</div>
							<input
								id="field-booking-format"
								type="text"
								value={state.bookingRefFormat}
								onChange={(e) => dispatch({ type: "SET_BOOKING_REF_FORMAT", payload: e.target.value })}
								placeholder="e.g. HTL-{MIX:6}"
								className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:border-primary w-full ${
									bookingRefErr ? "border-danger/60 focus-visible:border-danger text-danger" : "border-border/70 text-secondary"
								}`}
								required
							/>
							{bookingRefErr && (
								<p className="text-[10px] text-danger font-semibold mt-1">
									{bookingRefErr}
								</p>
							)}
						</div>

						<div className="p-3 bg-surface/35 border border-border/30 rounded-input flex flex-col gap-1">
							<span className="text-[9px] uppercase tracking-widest text-muted/80 font-bold">
								Live Preview Reference
							</span>
							<span className={`font-mono text-sm font-bold tracking-wider truncate ${
								previewBookingRef.startsWith("Error:") ? "text-danger" : "text-primary"
							}`} title={previewBookingRef}>
								{previewBookingRef}
							</span>
						</div>
					</div>

					{/* Invoice Number Panel */}
					<div className="flex flex-col justify-between p-5 bg-surface/10 border border-border/40 rounded-card gap-4">
						<div className="flex flex-col gap-3">
							<div className="flex flex-col gap-1">
								<label
									htmlFor="field-invoice-format"
									className="text-xs uppercase tracking-widest text-secondary font-bold"
								>
									Invoice Number Format
								</label>
								<p className="text-[10px] text-muted leading-relaxed">
									Format for billing documents. Available tokens: <code className="font-mono bg-surface/30 px-1 py-0.5 rounded text-primary">{"{YYYYMMDD}"}</code>, <code className="font-mono bg-surface/30 px-1 py-0.5 rounded text-primary">{"{NUM:5}"}</code>, <code className="font-mono bg-surface/30 px-1 py-0.5 rounded text-primary">{"{ALPHA:5}"}</code>, <code className="font-mono bg-surface/30 px-1 py-0.5 rounded text-primary">{"{MIX:5}"}</code>.
								</p>
								<p className="text-[10px] text-muted italic">
									* You can change the number of generated characters (limit: 4 to 8, e.g. {"{NUM:6}"}).
								</p>
							</div>
							<input
								id="field-invoice-format"
								type="text"
								value={state.invoiceFormat}
								onChange={(e) => dispatch({ type: "SET_INVOICE_FORMAT", payload: e.target.value })}
								placeholder="e.g. INV/{YYYYMMDD}/{NUM:6}"
								className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:border-primary w-full ${
									invoiceErr ? "border-danger/60 focus-visible:border-danger text-danger" : "border-border/70 text-secondary"
								}`}
								required
							/>
							{invoiceErr && (
								<p className="text-[10px] text-danger font-semibold mt-1">
									{invoiceErr}
								</p>
							)}
						</div>

						<div className="p-3 bg-surface/35 border border-border/30 rounded-input flex flex-col gap-1">
							<span className="text-[9px] uppercase tracking-widest text-muted/80 font-bold">
								Live Preview Invoice Number
							</span>
							<span className={`font-mono text-sm font-bold tracking-wider truncate ${
								previewInvoice.startsWith("Error:") ? "text-danger" : "text-primary"
							}`} title={previewInvoice}>
								{previewInvoice}
							</span>
						</div>
					</div>
				</div>
			</div>
    </>
  );
}