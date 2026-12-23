import { prisma } from "@/lib/db";
import { localDateKey } from "@/lib/api-input";
import { appTimeZone } from "@/lib/context";
import { payerName } from "@/lib/payer-names";

// Quote a field and escape embedded quotes so a comma or quote in a free-text value (address,
// station name, notes) can never shift the following columns.
function esc(value: unknown): string {
  const s = value == null ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  // Select only the columns the CSV writes — avoids the large routeEncoded column.
  const [trips, gasEntries, payerGroups] = await Promise.all([
    prisma.trip.findMany({
      orderBy: { date: "desc" },
      select: {
        date: true,
        startAddress: true,
        endAddress: true,
        distance: true,
        paidBy: true,
        category: true,
      },
    }),
    prisma.gasEntry.findMany({
      orderBy: { date: "desc" },
      select: {
        date: true,
        gallons: true,
        totalCost: true,
        paidBy: true,
        stationName: true,
        odometer: true,
        fuelType: true,
      },
    }),
    prisma.payerGroup.findMany(),
  ]);
  // Dates are the user's, not the server's: on UTC an evening drive in Alaska was exported a day late.
  const timeZone = appTimeZone();
  const day = (d: Date) => new Date(d).toLocaleDateString("en-US", { timeZone });
  // The built-in payers keep their existing values; a custom payer's key is meaningless, so use its name.
  const payer = (key: string) => (key === "SELF" || key === "PARENTS" ? key : esc(payerName(key, payerGroups)));

  // Columns: Type, Date, Details, Distance, Gallons, Cost, Paid By, Category, Station, Odometer, Fuel Type
  let csv = "Type,Date,Details,Distance (mi),Gallons,Cost ($),Paid By,Category,Station,Odometer,Fuel Type\n";

  for (const trip of trips) {
    // Trip rows have no Gallons/Cost/Station/Odometer/Fuel Type.
    csv += `Trip,${day(trip.date)},${esc(`${trip.startAddress} → ${trip.endAddress}`)},${trip.distance},,,${payer(trip.paidBy)},${trip.category},,,\n`;
  }
  for (const entry of gasEntries) {
    // Gas rows have no Details/Distance/Category — two empty cells after Date so Gallons lands right.
    csv += `Gas,${day(entry.date)},,,${entry.gallons},${entry.totalCost.toFixed(2)},${payer(entry.paidBy)},,${esc(entry.stationName || "")},${entry.odometer || ""},${entry.fuelType}\n`;
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="drive-tracker-export-${localDateKey(new Date(), timeZone)}.csv"`,
    },
  });
}
