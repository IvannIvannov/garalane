// Run with node --experimental-strip-types --test scripts/check-fuel-calculations.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { annualExpenses } from "../src/app/[locale]/garage/annual-expenses.ts";
import {
  fuelIntervals,
  fuelPriceMillis,
  fuelTotalCents,
  parseFuelDecimal,
  summarizeIntervals,
} from "../src/app/[locale]/garage/fuel-calculations.ts";

function fill(date, mileage, liters, cents, fullTank) {
  return {
    id: date + "-" + mileage,
    category: "fuel",
    date,
    mileage,
    quantityMl: liters === undefined ? undefined : liters * 1000,
    amountCents: cents,
    fullTank,
  };
}

test("calculates precise costs and three-decimal unit prices", () => {
  assert.equal(parseFuelDecimal("42,125"), 42125);
  assert.equal(parseFuelDecimal("1.699"), 1699);
  assert.equal(fuelTotalCents(42125, 1699), 7157);
  assert.equal(fuelPriceMillis(42125, 7157), 1699);
  assert.equal(fuelTotalCents(1000, 1005), 101);
  assert.equal(fuelTotalCents(20000, 0), 0);
  assert.equal(fuelPriceMillis(20000, 0), 0);
  assert.equal(fuelPriceMillis(0, 7157), null);
  assert.equal(fuelTotalCents(1000, -1), null);
  assert.equal(fuelTotalCents(Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER), null);
  assert(Number.isNaN(parseFuelDecimal("2,1234")));
  assert(Number.isNaN(parseFuelDecimal("1e3")));
  assert(Number.isNaN(parseFuelDecimal("99999999999999999")));
});

test("excludes the opening fill and includes partial and closing fills across month boundaries", () => {
  const opening = fill("2026-01-03", 1000, 50, 9000, true);
  const partial = fill("2026-01-31", 1150, 12, 2100, false);
  const closing = fill("2026-02-02", 1400, 24, 4300, true);
  const after = fill("2026-02-04", 1480, 7, 1200, false);
  const intervals = fuelIntervals([closing, opening, after, partial]);
  assert.deepEqual(intervals, [{
    startDate: opening.date,
    endDate: closing.date,
    distanceKm: 400,
    quantityMl: 36000,
    amountCents: 6400,
  }]);
  assert.deepEqual(summarizeIntervals(intervals), { distanceKm: 400, litersPer100Km: 9, costPerKm: .16 });
});

test("weights the average and cost per kilometer by distance", () => {
  const entries = [
    fill("2026-01-01", 100, 50, 5000, true),
    fill("2026-01-02", 200, 20, 2000, true),
    fill("2026-01-03", 600, 20, 3000, true),
  ];
  assert.deepEqual(summarizeIntervals(fuelIntervals(entries)), { distanceKm: 500, litersPer100Km: 8, costPerKm: .1 });
});

test("gaps caused by missing quantity or mileage break an interval", () => {
  const opening = fill("2026-01-01", 100, undefined, 9000, true);
  const closing = fill("2026-01-04", 340, 25, 3000, true);
  const next = fill("2026-01-05", 540, 20, 2800, true);
  for (const partial of [
    fill("2026-01-02", 200, undefined, 800, false),
    fill("2026-01-02", undefined, 8, 800, false),
    fill("2026-01-02", 200, 0, 800, false),
  ]) {
    const intervals = fuelIntervals([opening, partial, closing, next]);
    assert.deepEqual(intervals.map(({ startDate, endDate }) => [startDate, endDate]), [[closing.date, next.date]]);
  }
  assert.equal(fuelIntervals([opening, closing]).length, 1, "an opening full tank needs no quantity");
});

test("skips duplicate and reversed odometers and recovers at a valid full tank", () => {
  for (const mileage of [-1, 150, 200, 220.5]) {
    const intervals = fuelIntervals([
      fill("2026-01-01", 100, 20, 3000, true),
      fill("2026-01-02", 200, 8, 1000, false),
      fill("2026-01-03", mileage, 8, 1000, true),
      fill("2026-01-04", 340, 25, 3000, true),
      fill("2026-01-05", 540, 20, 2800, true),
    ]);
    assert.deepEqual(intervals.map(({ distanceKm, quantityMl }) => [distanceKm, quantityMl]), [[200, 20000]]);
  }
});

test("requires confirmed endpoints, while including a known amount with unrecorded tank status", () => {
  const entries = [
    fill("2026-01-01", 100, 30, 6000, undefined),
    fill("2026-01-01", 200, 30, 6000, true),
    fill("2026-01-01", 220, 4, 800, undefined),
    fill("2026-01-02", 300, 10, 2000, true),
  ];
  const intervals = fuelIntervals(entries);
  assert.deepEqual(intervals.map(({ distanceKm, quantityMl }) => [distanceKm, quantityMl]), [[100, 14000]]);
  assert.deepEqual(summarizeIntervals(fuelIntervals(entries.slice(0, -1))), {
    distanceKm: 0, litersPer100Km: null, costPerKm: null,
  });
});

test("orders out-of-order same-day refuels by their odometers", () => {
  const opening = fill("2026-03-01", 100, 30, 5000, true);
  const partial = fill("2026-03-01", 180, 7, 1000, false);
  const closing = fill("2026-03-01", 230, 9, 1400, true);
  assert.deepEqual(fuelIntervals([closing, opening, partial]).map(({ distanceKm, quantityMl }) =>
    [distanceKm, quantityMl]), [[130, 16000]]);
});

test("legacy refuels and measured refuels contribute to the existing expense totals exactly once", () => {
  const legacy = { id: "legacy", date: "2026-01-01", category: "fuel", amountCents: 2300 };
  const tracked = fill("2026-02-03", 100, 42, 7157, true);
  const service = { date: "2026-02-04", amountCents: 1500 };
  const expenses = [legacy, tracked];

  assert.deepEqual(fuelIntervals(expenses), []);
  const { totals } = annualExpenses(expenses, [service], "2026");
  assert.deepEqual(totals, { fuel: 9457, service: 1500, other: 0, total: 10957 });
});
