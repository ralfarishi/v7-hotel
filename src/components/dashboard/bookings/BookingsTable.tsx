"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { BookingWithDetails } from "@/hooks/useBookings";
import { getHotelSettingsAction } from "@/actions/settings";

interface BookingsTableProps {
	bookings: BookingWithDetails[];
	onOpenCheckIn: (booking: BookingWithDetails) => void;
	onOpenCheckOut: (booking: BookingWithDetails) => void;
}

/** Booking status badge colour map — hoisted to module scope (pure static). */
const STATUS_COLORS: Record<string, string> = {
	pending: "text-warning border-warning/20 bg-[#FDF3E3]",
	confirmed: "text-info border-info/20 bg-[#E8F0F9]",
	checked_in: "text-success border-success/20 bg-[#EBF3EE]",
	checked_out: "text-muted border-border/30 bg-surface/20",
	cancelled: "text-danger border-danger/20 bg-[#F9EBEB]",
};

export function BookingsTable({ bookings, onOpenCheckIn, onOpenCheckOut }: BookingsTableProps) {
	// Query to fetch hotel settings dynamically for tax and currency formatting
	const { data: settings } = useQuery({
		queryKey: ["hotelSettings"],
		queryFn: async () => {
			const res = await getHotelSettingsAction();
			if (res && "error" in res && res.error) {
				throw new Error(res.error.message);
			}
			const settingsMap: Record<string, string> = {};
			for (const row of res.data || []) {
				settingsMap[row.key] = row.value;
			}
			return settingsMap;
		},
	});

	const currencySymbol = settings?.currency_symbol || "Rp";
	const currencyLocale = settings?.currency_locale || "id-ID";
	const taxEnabled = settings?.tax_enabled !== "false";
	const taxRate = settings?.tax_rate ? parseFloat(settings.tax_rate) : 11;

	const statusColors = STATUS_COLORS;

	const columns: ColumnDef<BookingWithDetails>[] = [
		{
			accessorKey: "guest",
			header: "Guest",
			cell: ({ row }) => (
				<div className="flex flex-col gap-0.5">
					<span className="font-semibold text-secondary">
						{row.original.guests?.firstName} {row.original.guests?.lastName}
					</span>
					<span className="text-xs text-muted truncate max-w-[150px]">
						{row.original.guests?.email}
					</span>
				</div>
			),
		},
		{
			accessorKey: "room",
			header: "Room",
			cell: ({ row }) => (
				<div className="flex flex-col">
					<span className="font-mono font-bold text-secondary">
						Room {row.original.rooms?.roomNumber} (Floor {row.original.rooms?.floor})
					</span>
					<span className="text-xs text-muted">{row.original.rooms?.room_types?.name}</span>
				</div>
			),
		},
		{
			accessorKey: "dates",
			header: "Check-In / Out",
			cell: ({ row }) => (
				<div className="flex flex-col text-xs font-semibold text-secondary">
					<span>In: {format(new Date(row.original.checkInDate), "do MMMM yyyy")}</span>
					<span className="text-muted font-medium">
						Out: {format(new Date(row.original.checkOutDate), "do MMMM yyyy")}
					</span>
				</div>
			),
		},
		{
			accessorKey: "status",
			header: "Status",
			cell: ({ row }) => {
				const statusClass = statusColors[row.original.status] || "";
				return (
					<span
						data-testid="booking-status-badge"
						className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border ${statusClass}`}
					>
						{row.original.status.replace("_", " ")}
					</span>
				);
			},
		},
		{
			accessorKey: "totalCost",
			header: "Total Cost (Tax Included)",
			cell: ({ row }) => {
				const booking = row.original;
				const totalPriceNum = parseFloat(booking.totalPrice || "0");
				const incidentalsTotal = (booking.extraCharges || []).reduce(
					(sum, charge) => {
						// Avoid double counting late fee since we add it explicitly below
						if (charge.description?.includes("Late Check-Out")) return sum;
						return sum + parseFloat(charge.amount || "0");
					},
					0,
				);
				
				let lateFee = parseFloat(booking.lateCheckoutFee || "0");
				if (booking.status === "checked_in") {
					const now = new Date();
					const todayStr = format(now, "yyyy-MM-dd");
					const checkOutDateStr = format(new Date(booking.checkOutDate), "yyyy-MM-dd");
					const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
					const lateGrace = settings?.late_checkout_grace_cutoff || "13:00";
					const lateHalf = settings?.late_checkout_half_cutoff || "18:00";
					const basePrice = Number(booking.rooms?.room_types?.basePrice || 0);
					
					if (todayStr >= checkOutDateStr) {
						if (todayStr > checkOutDateStr) {
							lateFee = basePrice * 1.0;
						} else if (currentTime > lateHalf) {
							lateFee = basePrice * 1.0;
						} else if (currentTime > lateGrace) {
							lateFee = basePrice * 0.5;
						}
					}
				}

				const hasEarlyFee = (booking.extraCharges || []).some(c => c.description?.includes("Early Check-In"));
				const hasPenalty = lateFee > 0 || hasEarlyFee;
				
				const subtotal = totalPriceNum + incidentalsTotal + lateFee;
				const grandTotal = taxEnabled ? subtotal * (1 + taxRate / 100) : subtotal;
				const totalFormatted = grandTotal.toLocaleString(currencyLocale);
				return (
					<div className="flex items-center gap-1.5">
						<span className="font-mono font-bold text-secondary">
							{currencySymbol} {totalFormatted}
						</span>
						{hasPenalty && (
							<span title="Penalty Applied (Early Check-In or Late Check-Out)" className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-danger/10 text-danger border border-danger/20">
								Penalty
							</span>
						)}
					</div>
				);
			},
		},
		{
			id: "actions",
			header: () => <div className="text-right">Actions</div>,
			cell: ({ row }) => {
				const booking = row.original;
				return (
					<div className="flex items-center justify-end gap-2">
						{booking.status === "confirmed" && (
							<Button
								variant="default"
								size="xs"
								onClick={() => onOpenCheckIn(booking)}
								className="h-8 font-bold text-[10px]"
							>
								Check In
							</Button>
						)}

						{booking.status === "checked_in" && (
							<Button
								variant="default"
								size="xs"
								onClick={() => onOpenCheckOut(booking)}
								className="h-8 font-bold text-[10px]"
							>
								Check Out
							</Button>
						)}

						<Link href={`/dashboard/bookings/${booking.bookingRef}`}>
							<Button
								data-testid="btn-view-booking"
								variant="outline"
								size="xs"
								className="h-8 font-bold text-[10px]"
							>
								Folio
							</Button>
						</Link>
					</div>
				);
			},
		},
	];

	return (
		<div
			data-testid="bookings-table"
			className="border border-border/65 rounded-card overflow-hidden bg-foreground shadow-card"
		>
			<DataTable columns={columns} data={bookings} />
		</div>
	);
}

