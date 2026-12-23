import { isCostRecord, type CostRecord, type ServiceRecord } from "./service-record";

export type FuelExpense = CostRecord & {
  category: "fuel";
  quantityMl?: number;
  priceMillis?: number;
  fullTank?: boolean;
};

export type ExpenseRecord = FuelExpense | (CostRecord & { category: "other" });

export function isExpenseRecord(value: unknown): value is ExpenseRecord {
  if (!isCostRecord(value) || !("category" in value)) return false;
  if (value.category === "other") return true;
  if (value.category !== "fuel") return false;
  const { quantityMl, priceMillis, fullTank } = value as Partial<FuelExpense>;
  return (quantityMl === undefined || (Number.isSafeInteger(quantityMl) && quantityMl > 0)) &&
    (priceMillis === undefined || (Number.isSafeInteger(priceMillis) && priceMillis >= 0)) &&
    (fullTank === undefined || typeof fullTank === "boolean");
}

export function getMonthlyExpenses(
  expenses: ExpenseRecord[],
  services: ServiceRecord[],
  month: string,
  { includeEntries = true } = {},
) {
  const entries: (ExpenseRecord | (ServiceRecord & { category: "service" }))[] = [];
  const totals = { fuel: 0, service: 0, other: 0 };

  for (const expense of expenses) {
    if (expense.date.slice(0, 7) !== month) continue;
    totals[expense.category] += expense.amountCents;
    if (includeEntries) entries.push(expense);
  }
  for (const record of services) {
    if (record.date.slice(0, 7) !== month) continue;
    totals.service += record.amountCents;
    if (includeEntries) entries.push({ ...record, category: "service" });
  }
  if (includeEntries) entries.sort((a, b) => b.date.localeCompare(a.date));
  return { entries, totals, total: totals.fuel + totals.service + totals.other };
}
