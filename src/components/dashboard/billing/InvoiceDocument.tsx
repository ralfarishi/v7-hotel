// react-doctor-disable-next-line
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { format } from "date-fns";

interface InvoiceDocumentProps {
  booking: {
    bookingRef: string;
    checkInDate: string | Date;
    checkOutDate: string | Date;
    totalPrice: string | null;
    lateCheckoutFee: string | null;
    guest: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
    } | null;
    room: {
      roomNumber: string;
      roomType: {
        name: string;
      } | null;
    } | null;
  };
  invoice: {
    invoiceNumber: string;
    generatedAt: string | Date;
  };
  extraCharges: Array<{
    id: string;
    chargeType: string;
    description: string | null;
    amount: string;
  }>;
  paymentRecords: Array<{
    id: string;
    paymentType: string;
    amount: string;
  }>;
  hotelName: string;
  currencySymbol?: string;
  currencyLocale?: string;
  taxEnabled?: boolean;
  taxName?: string;
  taxRate?: number;
}

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#3B2314", // Espresso Dark Text
    backgroundColor: "#FDFAF5", // Warm foreground bone tone
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1.5,
    borderBottomColor: "#6B3F26", // Primary Espresso accent line
    paddingBottom: 15,
    marginBottom: 20,
  },
  logoContainer: {
    flexDirection: "column",
  },
  hotelName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#6B3F26", // Espresso Primary
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 8,
    color: "#8A7060",
    marginTop: 2,
  },
  invoiceMeta: {
    alignItems: "flex-end",
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#6B3F26",
  },
  metaText: {
    fontSize: 8,
    color: "#8A7060",
    marginTop: 2,
  },
  columns: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  column: {
    width: "48%",
  },
  columnTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#6B3F26",
    textTransform: "uppercase",
    borderBottomWidth: 1,
    borderBottomColor: "#E4DDD2",
    paddingBottom: 4,
    marginBottom: 6,
  },
  infoText: {
    lineHeight: 1.4,
  },
  sectionTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#6B3F26",
    textTransform: "uppercase",
    borderBottomWidth: 1,
    borderBottomColor: "#E4DDD2",
    paddingBottom: 4,
    marginBottom: 8,
  },
  table: {
    marginBottom: 15,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#E4DDD2",
    padding: 6,
    fontWeight: "bold",
    color: "#6B3F26",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#D4C9BB",
    padding: 6,
  },
  colDesc: {
    width: "70%",
  },
  colAmount: {
    width: "30%",
    textAlign: "right",
  },
  totalsContainer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
  },
  totals: {
    width: "40%",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#6B3F26",
    paddingVertical: 5,
    marginTop: 5,
    fontWeight: "bold",
  },
  grandTotalText: {
    color: "#6B3F26",
    fontSize: 10,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    borderTopWidth: 0.5,
    borderTopColor: "#D4C9BB",
    paddingTop: 10,
    textAlign: "center",
    color: "#8A7060",
    fontSize: 7,
  },
});

export function InvoiceDocument({
  booking,
  invoice,
  extraCharges,
  paymentRecords,
  hotelName,
  currencySymbol = "Rp",
  currencyLocale = "id-ID",
  taxEnabled = true,
  taxName = "PPN",
  taxRate = 11,
}: InvoiceDocumentProps) {
  // Calculations
  const roomPrice = parseFloat(booking.totalPrice || "0");
  const checkIn = new Date(booking.checkInDate);
  const checkOut = new Date(booking.checkOutDate);
  const nights = Math.max(1, Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)));
  
  const incidentalsTotal = extraCharges.reduce((sum, charge) => {
    // Avoid double counting late fee if it is included in extraCharges
    if (charge.description?.includes("Late Check-Out")) return sum;
    return sum + parseFloat(charge.amount);
  }, 0);

  const lateFee = parseFloat(booking.lateCheckoutFee || "0");
  const subtotal = roomPrice + incidentalsTotal + lateFee;
  const tax = taxEnabled ? subtotal * (taxRate / 100) : 0;
  const grandTotal = subtotal + tax;

  const totalPaid = paymentRecords.reduce(
    (sum, p) => (p.paymentType === "refund" ? sum - parseFloat(p.amount) : sum + parseFloat(p.amount)),
    0
  );

  const balanceDue = Math.max(0, grandTotal - totalPaid);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.hotelName}>{hotelName}</Text>
            <Text style={styles.tagline}>Boutique Hotel & PMS Portal</Text>
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={styles.title}>INVOICE</Text>
            <Text style={styles.metaText}>Invoice No: {invoice.invoiceNumber}</Text>
            <Text style={styles.metaText}>
              Date: {format(new Date(invoice.generatedAt), "do MMMM yyyy")}
            </Text>
          </View>
        </View>

        {/* Guest and Stay Columns */}
        <View style={styles.columns}>
          <View style={styles.column}>
            <Text style={styles.columnTitle}>Billed To</Text>
            <View style={styles.infoText}>
              <Text>
                Guest: {booking.guest?.firstName} {booking.guest?.lastName}
              </Text>
              <Text>Email: {booking.guest?.email}</Text>
              <Text>Phone: {booking.guest?.phone}</Text>
            </View>
          </View>
          <View style={styles.column}>
            <Text style={styles.columnTitle}>Stay Details</Text>
            <View style={styles.infoText}>
              <Text>Booking Ref: {booking.bookingRef}</Text>
              <Text>
                Room: Room {booking.room?.roomNumber} ({booking.room?.roomType?.name})
              </Text>
              <Text>
                Period: {format(checkIn, "do MMMM yyyy")} - {format(checkOut, "do MMMM yyyy")} ({nights} Nights)
              </Text>
            </View>
          </View>
        </View>

        {/* Invoice Items Table */}
        <Text style={styles.sectionTitle}>Folio Statement & Details</Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colDesc}>Description</Text>
            <Text style={styles.colAmount}>Amount</Text>
          </View>

          {/* Room charge row */}
          <View style={styles.tableRow}>
            <Text style={styles.colDesc}>
              Room Nights Charges ({nights} Nights @ {currencySymbol} {(roomPrice / nights).toLocaleString(currencyLocale)}/night)
            </Text>
            <Text style={styles.colAmount}>{currencySymbol} {roomPrice.toLocaleString(currencyLocale)}</Text>
          </View>

          {/* Incidental charges rows */}
          {extraCharges.reduce<React.ReactNode[]>((acc, charge) => {
            if (!charge.description?.includes("Late Check-Out")) {
              acc.push(
                <View key={charge.id} style={styles.tableRow}>
                  <Text style={styles.colDesc}>
                    {charge.chargeType.replace("_", " ").toUpperCase()}: {charge.description || "No details provided"}
                  </Text>
                  <Text style={styles.colAmount}>
                    {currencySymbol} {parseFloat(charge.amount).toLocaleString(currencyLocale)}
                  </Text>
                </View>
              );
            }
            return acc;
          }, [])}

          {/* Late checkout fee row */}
          {lateFee > 0 && (
            <View style={styles.tableRow}>
              <Text style={styles.colDesc}>LATE CHECK-OUT FEE</Text>
              <Text style={styles.colAmount}>{currencySymbol} {lateFee.toLocaleString(currencyLocale)}</Text>
            </View>
          )}
        </View>

        {/* Totals Section */}
        <View style={styles.totalsContainer}>
          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text>Subtotal</Text>
              <Text>{currencySymbol} {subtotal.toLocaleString(currencyLocale)}</Text>
            </View>
            {taxEnabled && (
              <View style={styles.totalRow}>
                <Text>{taxName} ({taxRate}% Tax)</Text>
                <Text>{currencySymbol} {tax.toLocaleString(currencyLocale)}</Text>
              </View>
            )}
            <View style={styles.grandTotalRow}>
              <Text style={styles.grandTotalText}>Grand Total</Text>
              <Text style={styles.grandTotalText}>{currencySymbol} {grandTotal.toLocaleString(currencyLocale)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text>Total Paid</Text>
              <Text>{currencySymbol} {totalPaid.toLocaleString(currencyLocale)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={{ fontWeight: "bold" }}>Balance Due</Text>
              <Text style={{ fontWeight: "bold", color: balanceDue > 0 ? "#B94040" : "#4A7C59" }}>
                {currencySymbol} {balanceDue.toLocaleString(currencyLocale)}
              </Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          Thank you for choosing {hotelName}. If you have any inquiries regarding this statement, please contact hotel staff.
        </Text>
      </Page>
    </Document>
  );
}
