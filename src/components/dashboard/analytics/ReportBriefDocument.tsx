// react-doctor-disable-next-line
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

interface ReportBriefDocumentProps {
  kpis: {
    totalRevenue: number;
    occupancyRate: number;
    totalBookings: number;
    activeGuests: number;
  };
  revenueTrend: Array<{
    date: string;
    roomRevenue: number;
    incidentalRevenue: number;
  }>;
  occupancyTrend: Array<{
    date: string;
    occupancyRate: number;
  }>;
  range: string;
  hotelName: string;
  printedAt: string;
}

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#3B2314", // Espresso Dark Text
    backgroundColor: "#FDFAF5", // Warm bone background
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1.5,
    borderBottomColor: "#6B3F26", // Espresso Primary line
    paddingBottom: 15,
    marginBottom: 20,
  },
  logoContainer: {
    flexDirection: "column",
  },
  hotelName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#6B3F26",
  },
  tagline: {
    fontSize: 8,
    color: "#8A7060",
    marginTop: 2,
  },
  reportMeta: {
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
  kpiGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 25,
  },
  kpiCard: {
    width: "23%",
    borderWidth: 1,
    borderColor: "#E4DDD2",
    borderRadius: 6,
    padding: 10,
    backgroundColor: "#fff",
  },
  kpiLabel: {
    fontSize: 7,
    textTransform: "uppercase",
    color: "#8A7060",
    fontWeight: "bold",
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#6B3F26",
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
    marginBottom: 20,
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
  colDate: {
    width: "30%",
  },
  colMetric1: {
    width: "23%",
    textAlign: "right",
  },
  colMetric2: {
    width: "23%",
    textAlign: "right",
  },
  colMetric3: {
    width: "24%",
    textAlign: "right",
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

export function ReportBriefDocument({
  kpis,
  revenueTrend,
  occupancyTrend,
  range,
  hotelName,
  printedAt,
}: ReportBriefDocumentProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.hotelName}>{hotelName}</Text>
            <Text style={styles.tagline}>Boutique Hotel PMS Reports Manager</Text>
          </View>
          <View style={styles.reportMeta}>
            <Text style={styles.title}>ANALYTICS SUMMARY</Text>
            <Text style={styles.metaText}>Reporting Scope: {range.toUpperCase()}</Text>
            <Text style={styles.metaText}>
              Printed: {printedAt}
            </Text>
          </View>
        </View>

        {/* KPIs Grid */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Total Revenue</Text>
            <Text style={styles.kpiValue}>Rp {kpis.totalRevenue.toLocaleString("id-ID")}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Avg Occupancy</Text>
            <Text style={styles.kpiValue}>{kpis.occupancyRate.toFixed(1)}%</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Total Bookings</Text>
            <Text style={styles.kpiValue}>{kpis.totalBookings}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>In-house Stays</Text>
            <Text style={styles.kpiValue}>{kpis.activeGuests}</Text>
          </View>
        </View>

        {/* Financial Revenue Slot Table */}
        <Text style={styles.sectionTitle}>Period Revenue Statement</Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colDate}>Date Period</Text>
            <Text style={styles.colMetric1}>Room Revenue</Text>
            <Text style={styles.colMetric2}>Incidentals</Text>
            <Text style={styles.colMetric3}>Total Revenue</Text>
          </View>

          {revenueTrend.map((row) => {
            const rowTotal = row.roomRevenue + row.incidentalRevenue;
            return (
              <View key={row.date} style={styles.tableRow}>
                <Text style={styles.colDate}>{row.date}</Text>
                <Text style={styles.colMetric1}>Rp {row.roomRevenue.toLocaleString("id-ID")}</Text>
                <Text style={styles.colMetric2}>Rp {row.incidentalRevenue.toLocaleString("id-ID")}</Text>
                <Text style={styles.colMetric3}>Rp {rowTotal.toLocaleString("id-ID")}</Text>
              </View>
            );
          })}
        </View>

        {/* Occupancy Rate Table */}
        <Text style={styles.sectionTitle}>Period Occupancy Trends</Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colDate}>Date Period</Text>
            <Text style={{ width: "70%", textAlign: "right" }}>Occupancy Rate (%)</Text>
          </View>

          {occupancyTrend.map((row) => (
            <View key={row.date} style={styles.tableRow}>
              <Text style={styles.colDate}>{row.date}</Text>
              <Text style={{ width: "70%", textAlign: "right" }}>{row.occupancyRate.toFixed(1)}%</Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          {hotelName} PMS Managerial Statement - Confidential & Proprietary
        </Text>
      </Page>
    </Document>
  );
}
