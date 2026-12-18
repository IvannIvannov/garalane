import { isCostRecord, type CostRecord, type ServiceRecord } from "./service-record";

export type ExpenseRecord = CostRecord & { category: "fuel" | "other" };

export function isExpenseRecord(value: unknown): value is ExpenseRecord {
  if (!isCostRecord(value) || !("category" in value)) return false;
  return value.category === "fuel" || value.category === "other";
}

export function getMonthlyExpenses(expenses: ExpenseRecord[], services: ServiceRecord[], month: string) {
  const entries = [
    ...expenses,
    ...services.map((record) => ({ ...record, category: "service" as const })),
  ].filter((record) => record.date.slice(0, 7) === month)
    .sort((a, b) => b.date.localeCompare(a.date));

  const totals = { fuel: 0, service: 0, other: 0 };
  for (const entry of entries) totals[entry.category] += entry.amountCents;
  return { entries, totals, total: totals.fuel + totals.service + totals.other };
}
