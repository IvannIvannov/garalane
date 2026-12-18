// Run with node --experimental-strip-types scripts/check-annual-expenses.mjs
import assert from "node:assert/strict";
import { annualExpenses } from "../src/app/[locale]/garage/annual-expenses.ts";

const expenses = [
  { date: "2023-12-31", category: "other", amountCents: 500 },
  { date: "2024-01-01", category: "fuel", amountCents: 125 },
  { date: "2024-01-31", category: "fuel", amountCents: 375 },
  { date: "2024-02-29", category: "other", amountCents: 99 },
];
const services = [
  { date: "2024-01-15", amountCents: 700 },
  { date: "2024-12-31", amountCents: 1900 },
  { date: "2025-01-01", amountCents: 100 },
];
const { months, totals } = annualExpenses(expenses, services, "2024");
assert.equal(months.length, 12);
assert.deepEqual(months[0], { key: "2024-01", fuel: 500, other: 0, service: 700, total: 1200 });
assert.equal(months[1].other, 99);
assert.equal(months[2].total, 0);
assert.equal(months[11].total, 1900);
assert.deepEqual(totals, { fuel: 500, service: 2600, other: 99, total: 3199 });
assert.equal(annualExpenses([], [], "2024").totals.total, 0);
