import { test } from "node:test";
import assert from "node:assert/strict";
import { localDateKey, parseTripCreate, parseTripPatch, startOfLocalMonth } from "../src/lib/api-input.ts";
import { payerName, payerTotals } from "../src/lib/payer-names.ts";

const AK = "America/Anchorage";

test("local dates and months follow the user's zone, not UTC", () => {
  // 9 PM on Jan 31 in Anchorage is already February in UTC.
  const evening = new Date("2026-02-01T06:00:00Z");
  assert.equal(localDateKey(evening, AK), "2026-01-31");
  assert.equal(startOfLocalMonth(AK, 0, evening).toISOString(), "2026-01-01T09:00:00.000Z");
  assert.equal(startOfLocalMonth(AK, 1, evening).toISOString(), "2026-02-01T09:00:00.000Z");
  assert.equal(startOfLocalMonth(AK, -1, evening).toISOString(), "2025-12-01T09:00:00.000Z");
  // Daylight saving: midnight on July 1 is UTC-8.
  assert.equal(startOfLocalMonth(AK, 0, new Date("2026-07-15T12:00:00Z")).toISOString(), "2026-07-01T08:00:00.000Z");
});

test("trip patch stores the app's details and clears on null", () => {
  const { id, data } = parseTripPatch({
    id: "t1", name: "Morning", endDate: "2026-02-01T06:00:00Z", scheduledArrival: null, vehicleName: null,
    estimatedGallons: 1.5, movingSeconds: 90, usedRouteMatching: true, divertedFromName: "Work", legIndex: 1, legTotal: 2,
  });
  assert.equal(id, "t1");
  assert.deepEqual(data, {
    name: "Morning", endDate: new Date("2026-02-01T06:00:00Z"), scheduledArrival: null, vehicleName: null,
    estimatedGallons: 1.5, movingSeconds: 90, usedRouteMatching: true, divertedFromName: "Work", legIndex: 1, legTotal: 2,
  });
  assert.deepEqual(parseTripPatch({ id: "t1", isFavorite: true }).data, { isFavorite: true });
  assert.throws(() => parseTripPatch({ id: "t1", endDate: "nonsense" }));
});

test("trip create keeps where a drive was diverted from", () => {
  assert.equal(parseTripCreate({ distance: 1, duration: 2, divertedFromName: "Work" }).divertedFromName, "Work");
  assert.equal(parseTripCreate({ distance: 1, duration: 2 }).divertedFromName, null);
});

test("custom payers get their own name and total", () => {
  const groups = [{ key: "SELF", name: "Me" }, { key: "abc", name: "Grandma" }];
  assert.equal(payerName("abc", groups), "Grandma");
  assert.equal(payerName("PARENTS", groups), "Parents");
  assert.deepEqual(payerTotals([{ paidBy: "SELF", spent: 10 }, { paidBy: "abc", spent: 20.004 }, { paidBy: "abc", spent: 5 }], groups), [
    { key: "abc", name: "Grandma", spent: 25 }, { key: "SELF", name: "Me", spent: 10 },
  ]);
});
