-- Where a diverted drive was originally headed (iOS `DriveTrip.divertedFromName`).
ALTER TABLE "Trip" ADD COLUMN "divertedFromName" TEXT;
