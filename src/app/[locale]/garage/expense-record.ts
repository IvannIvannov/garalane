import { isCostRecord, type CostRecord, type ServiceRecord } from "./service-record";

export type ExpenseRecord = CostRecord & { category: "fuel" | "other" };

export function isExpenseRecord(value: unknown): value is ExpenseRecord {
  if (!isCostRecord(value) || !("category" in value)) return false;
  return value.category === "fuel" || value.category === "other";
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
