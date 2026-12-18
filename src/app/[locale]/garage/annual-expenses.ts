import type { ExpenseRecord } from "./expense-record";
import type { ServiceRecord } from "./service-record";

export const categories = ["fuel", "service", "other"] as const;

export function annualExpenses(expenses: ExpenseRecord[], services: ServiceRecord[], year: string) {
  const months = Array.from({ length: 12 }, (_, index) => ({
    key: year + "-" + String(index + 1).padStart(2, "0"),
    fuel: 0, service: 0, other: 0, total: 0,
  }));
  const totals = { fuel: 0, service: 0, other: 0, total: 0 };

  function add(record: Pick<ServiceRecord, "date" | "amountCents">, category: typeof categories[number]) {
    if (record.date.slice(0, 4) !== year) return;
    const month = months[Number(record.date.slice(5, 7)) - 1];
    month[category] += record.amountCents;
    month.total += record.amountCents;
    totals[category] += record.amountCents;
    totals.total += record.amountCents;
  }

  for (const expense of expenses) add(expense, expense.category);
  for (const service of services) add(service, "service");
  return { months, totals };
}
