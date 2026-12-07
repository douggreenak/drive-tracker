import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { prisma, resetDb } from "./support/fake-db.ts";
import { createScheduledDrive, updateScheduledDrive } from "../src/lib/context.ts";

const HOME = "3624 Mink Ln, Fairbanks, AK 99709";
const FM = "Fred Meyer, 3627 Airport Way, Fairbanks, AK 99709";
const FF = "Food Factory, 3118 Parks Hwy, Fairbanks, AK 99709";

async function seed() {
  delete process.env.APP_TIMEZONE;
  await prisma.savedPlace.create({ data: { label: "Home", address: HOME, lat: 64.84, lng: -147.72 } });
  await prisma.savedPlace.create({ data: { label: "Food Factory", address: FF, lat: 64.82, lng: -147.85 } });
  await prisma.savedPlace.create({ data: { label: "Fred Meyer", address: FM, lat: 64.83, lng: -147.8 } });
}
beforeEach(() => resetDb());

test("update: adding a stop resolves names, retitles and reports changes", async () => {
  await seed();
  const d = await createScheduledDrive({ date: "2026-12-10", departure_time: "11:00", stops: ["Fred Meyer"], end: "Home" });
  const r = await updateScheduledDrive({ id: d.id, stops: ["Fred Meyer", "Food Factory"] });
  assert.deepEqual((r.stops as { address: string }[]).map((s) => s.address), [FM, FF]);
  assert.equal(r.endAddress, HOME);
  assert.ok(r.changes.some((c) => c.startsWith("stops:")));
});

test("update: moving departure keeps travel time and shifts arrival; cancel works", async () => {
  await seed();
  const d = await createScheduledDrive({ date: "2026-12-10", departure_time: "11:00", end: "Fred Meyer", estimated_minutes: 20 });
  const r = await updateScheduledDrive({ id: d.id, date: "2026-12-10", departure_time: "12:00" });
  assert.equal(r.scheduledArrival.getTime() - r.departure.getTime(), 20 * 60 * 1000);
  assert.equal(r.departure.getTime() - d.departure.getTime(), 3600_000);
  const c = await updateScheduledDrive({ id: d.id, isCanceled: true });
  assert.equal(c.isCanceled, true);
});

test("update: unknown id is a 404", async () => {
  await seed();
  await assert.rejects(() => updateScheduledDrive({ id: "nope", notes: "x" }), /No scheduled drive/);
});
