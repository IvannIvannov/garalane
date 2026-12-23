import type { FuelExpense } from "./expense-record";

// Quantities are in mL, prices in thousandths of a euro, and totals in cents.
const moneyScale = BigInt(10_000);

export function parseFuelDecimal(value: string) {
  if (!/^\d+(?:[.,]\d{1,3})?$/.test(value)) return NaN;
  const [whole, fraction = ""] = value.split(/[.,]/);
  const number = Number(whole) * 1000 + Number(fraction.padEnd(3, "0"));
  return Number.isSafeInteger(number) ? number : NaN;
}

function safeInteger(value: number, min: number) {
  return Number.isSafeInteger(value) && value >= min;
}

function roundRatio(numerator: bigint, denominator: bigint) {
  const result = Number((numerator + denominator / BigInt(2)) / denominator);
  return Number.isSafeInteger(result) ? result : null;
}

export function fuelTotalCents(quantityMl: number, priceMillis: number) {
  if (!safeInteger(quantityMl, 1) || !safeInteger(priceMillis, 0)) return null;
  return roundRatio(BigInt(quantityMl) * BigInt(priceMillis), moneyScale);
}

export function fuelPriceMillis(quantityMl: number, amountCents: number) {
  if (!safeInteger(quantityMl, 1) || !safeInteger(amountCents, 0)) return null;
  return roundRatio(BigInt(amountCents) * moneyScale, BigInt(quantityMl));
}

export type FuelInterval = {
  startDate: string;
  endDate: string;
  distanceKm: number;
  quantityMl: number;
  amountCents: number;
};

export function fuelIntervals(records: FuelExpense[]): FuelInterval[] {
  // Use the odometer to order same-day refuels when all readings from that day are usable.
  // Otherwise preserve recorded order so missing-mileage entries still break the interval.
  const uncertainDays = new Set(records
    .filter(({ mileage }) => mileage === undefined || !safeInteger(mileage, 0))
    .map(({ date }) => date));
  const sorted = records.toSorted((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate || uncertainDays.has(a.date)) return byDate;
    return (a.mileage ?? 0) - (b.mileage ?? 0);
  });
  const intervals: FuelInterval[] = [];
  let previousMileage = -1;
  let start: { date: string; mileage: number } | null = null;
  let quantityMl = 0;
  let amountCents = 0;

  for (const record of sorted) {
    const mileage = record.mileage;
    if (mileage === undefined || !safeInteger(mileage, 0) || mileage <= previousMileage) {
      start = null;
      continue;
    }
    previousMileage = mileage;

    if (start && record.quantityMl !== undefined && safeInteger(record.quantityMl, 1)) {
      // Include every known fill after the start. Only a confirmed full tank closes the interval.
      quantityMl += record.quantityMl;
      amountCents += record.amountCents;
      if (record.fullTank === true) {
        intervals.push({
          startDate: start.date,
          endDate: record.date,
          distanceKm: mileage - start.mileage,
          quantityMl,
          amountCents,
        });
      }
    } else {
      start = null;
    }

    // A confirmed full tank can start the next interval even if its own quantity is unknown.
    if (record.fullTank === true) {
      start = { date: record.date, mileage };
      quantityMl = 0;
      amountCents = 0;
    }
  }

  return intervals;
}

export function summarizeIntervals(intervals: FuelInterval[]) {
  let distanceKm = 0;
  let quantityMl = 0;
  let amountCents = 0;
  for (const interval of intervals) {
    distanceKm += interval.distanceKm;
    quantityMl += interval.quantityMl;
    amountCents += interval.amountCents;
  }
  return {
    distanceKm,
    litersPer100Km: distanceKm ? quantityMl / (10 * distanceKm) : null,
    costPerKm: distanceKm ? amountCents / (100 * distanceKm) : null,
  };
}
