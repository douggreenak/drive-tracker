import { prisma } from "@/lib/db";
import { NextRequest } from "next/server";
import { route } from "@/lib/api-input";

// Single trip with its gas entries and route polyline — powers the web trip-detail page.
export const GET = route(async (_request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const trip = await prisma.trip.findUnique({
    where: { id },
    select: {
      id: true,
      date: true,
      endDate: true,
      startAddress: true,
      endAddress: true,
      startLat: true,
      startLng: true,
      endLat: true,
      endLng: true,
      distance: true,
      duration: true,
      movingSeconds: true,
      maxSpeed: true,
      avgSpeed: true,
      notes: true,
      name: true,
      category: true,
      isFavorite: true,
      paidBy: true,
      stops: true,
      routeEncoded: true,
      matchedPolyline: true,
      matchedFraction: true,
      usedRouteMatching: true,
      vehicleName: true,
      vehicleMpg: true,
      estimatedGallons: true,
      scheduledDeparture: true,
      scheduledArrival: true,
      journeyId: true,
      legIndex: true,
      legTotal: true,
      isManualEntry: true,
      divertedFromName: true,
      gasEntries: {
        select: { id: true, date: true, gallons: true, pricePerGallon: true, totalCost: true, paidBy: true, fuelType: true, stationName: true },
      },
    },
  });
  if (!trip) return Response.json({ error: "Trip not found" }, { status: 404 });
  return Response.json(trip);
});
