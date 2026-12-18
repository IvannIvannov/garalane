"use client";

import { useState, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { expenseText } from "@/i18n/vehicle-expenses";
import { serviceHistoryText } from "@/i18n/service-history";
import { vehicleText } from "@/i18n/vehicles";

import { getMonthlyExpenses, isExpenseRecord, type ExpenseRecord } from "./expense-record";
import { annualExpenses, categories } from "./annual-expenses";
import styles from "./garage.module.css";
import { parseServiceAmount } from "./service-record";
import { updateVehicles, type Vehicle } from "./vehicle-storage";

function currentMonth() {
  const now = new Date();
  return String(now.getFullYear()) + "-" + String(now.getMonth() + 1).padStart(2, "0");
}

export default function VehicleExpenses({ vehicle, locale }: { vehicle: Vehicle; locale: Locale }) {
  const t = expenseText[locale];
  const fields = serviceHistoryText[locale];
  const common = vehicleText[locale];
  const [month, setMonth] = useState(currentMonth);
  const [editor, setEditor] = useState<ExpenseRecord | "new" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const existing = editor === "new" ? null : editor;
  const { entries, totals, total } = getMonthlyExpenses(vehicle.expenses ?? [], vehicle.serviceHistory ?? [], month);
  const months = [...new Set([currentMonth(), month,
    ...(vehicle.expenses ?? []).map((record) => record.date.slice(0, 7)),
    ...(vehicle.serviceHistory ?? []).map((record) => record.date.slice(0, 7)),
  ])].sort().reverse();
  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const number = new Intl.NumberFormat(locale);
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const year = month.slice(0, 4);
  const annual = annualExpenses(vehicle.expenses ?? [], vehicle.serviceHistory ?? [], year);
  const peak = Math.max(1, ...annual.months.map((item) => item.total));
  const shortMonth = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });

  function openEditor(next: typeof editor) {
    setError("");
    setEditor(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const mileage = field("mileage");
    const expense = {
      id: existing?.id ?? crypto.randomUUID(),
      category: field("category"),
      date: field("date"),
      kind: field("kind") || undefined,
      mileage: mileage ? Number(mileage) : undefined,
      amountCents: parseServiceAmount(field("amount")),
      note: field("note") || undefined,
    };
    if (!isExpenseRecord(expense)) {
      setError(t.invalid);
      return;
    }

    setPending(true);
    setError("");
    try {
      const saved = await updateVehicles((current) => {
        const car = current.find(({ id }) => id === vehicle.id);
        const expenses = car?.expenses ?? [];
        if (!car || (existing && !expenses.some(({ id }) => id === expense.id))) return null;

        const updated = existing
          ? expenses.map((record) => record.id === expense.id ? expense : record)
          : [...expenses, expense];
        return current.map((entry) => entry.id === car.id ? { ...entry, expenses: updated } : entry);
      });
      if (saved) {
        setMonth(expense.date.slice(0, 7));
        setEditor(null);
      } else {
        setError(t.missing);
      }
    } catch {
      setError(common.saveError);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.history} aria-label={t.title}>
      <h3 className={styles.panelHeading}>{t.title}</h3>
      <div className={styles.historyBody}>
        <div className={styles.spendingChart}>
          <div className={styles.chartHeader}>
            <div>{t.annual} · {year}<strong>{currency.format(annual.totals.total / 100)}</strong></div>
            <dl>
              {categories.map((category) => (
                <div key={category}>
                  <dt><span className={styles[category]} />{t[category]}</dt>
                  <dd>{currency.format(annual.totals[category] / 100)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className={styles.chartMonths} role="group" aria-label={t.chart}>
            {annual.months.map((item) => {
              const start = new Date(item.key + "-01");
              const caption = shortMonth.format(start).replace(/\.$/, "");
              const label = monthLabel.format(start) + " · " + currency.format(item.total / 100);
              return (
                <button key={item.key} type="button" aria-label={caption + " · " + label} title={label}
                  aria-pressed={month === item.key} onClick={() => setMonth(item.key)}>
                  <span className={styles.chartTrack}>
                    {categories.map((category) => (
                      <span key={category} className={styles[category]}
                        style={{ height: (item[category] / peak) * 100 + "%" }} />
                    ))}
                  </span>
                  {caption}
                </button>
              );
            })}
          </div>
          <p>{t.chart}</p>
        </div>
        <div className={styles.expenseControls}>
          <div className={styles.expenseMonth}>
            <label>{t.month}
              <select value={month} onChange={(event) => setMonth(event.target.value)}>
                {months.map((value) => (
                  <option value={value} key={value}>{monthLabel.format(new Date(value + "-01"))}</option>
                ))}
              </select>
            </label>
          </div>
          {editor === null && <button type="button" className={styles.primary} onClick={() => openEditor("new")}>{t.add}</button>}
        </div>
        <dl className={styles.expenseTotals} aria-live="polite" aria-atomic="true">
          <div><dt>{t.total}</dt><dd>{currency.format(total / 100)}</dd></div>
          <div><dt>{t.fuel}</dt><dd>{currency.format(totals.fuel / 100)}</dd></div>
          <div><dt>{t.service}</dt><dd>{currency.format(totals.service / 100)}</dd></div>
          <div><dt>{t.other}</dt><dd>{currency.format(totals.other / 100)}</dd></div>
        </dl>
        {editor !== null && (
          <form className={styles.editor} onSubmit={save} aria-label={existing ? t.edit : t.add}>
            <div className={styles.fields}>
              <label>{t.category}<select name="category" defaultValue={existing?.category ?? "fuel"} disabled={pending}>
                <option value="fuel">{t.fuel}</option>
                <option value="other">{t.other}</option>
              </select></label>
              <label>{fields.date}<input name="date" type="date" defaultValue={existing?.date} required disabled={pending} /></label>
              <label>{t.description} ({t.optional})<input name="kind" defaultValue={existing?.kind} maxLength={120} disabled={pending} /></label>
              <label>{fields.mileage} · {t.optional}<input name="mileage" type="number" min={0} step={1} defaultValue={existing?.mileage} disabled={pending} /></label>
              <label>{fields.amount}<input name="amount" inputMode="decimal" defaultValue={existing ? (existing.amountCents / 100).toFixed(2) : ""} required disabled={pending} /></label>
              <label className={styles.historyNote}>{fields.note}<textarea name="note" defaultValue={existing?.note} maxLength={1000} rows={3} disabled={pending} /></label>
            </div>
            <div className={styles.actions}>
              <button className={styles.primary} disabled={pending}>{common.save}</button>
              <button type="button" className={styles.secondary} disabled={pending} onClick={() => openEditor(null)}>{common.cancel}</button>
            </div>
          </form>
        )}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {entries.length === 0 ? <p>{t.empty}</p> : (
          <ul className={styles.list}>
            {entries.map((entry) => (
              <li key={entry.category + "-" + entry.id} className={styles.serviceRecord}>
                <div>
                  <h3>{entry.kind || t[entry.category]}</h3>
                  <p>
                    {entry.kind && t[entry.category] + " · "}
                    <time dateTime={entry.date}>{date.format(new Date(entry.date))}</time>
                    {entry.mileage !== undefined && " · " + number.format(entry.mileage) + " " + common.kilometers}
                    {" · " + currency.format(entry.amountCents / 100)}
                  </p>
                  {entry.note && <p className={styles.serviceNote}>{entry.note}</p>}
                </div>
                {entry.category !== "service" && (
                  <button type="button" className={styles.secondary} aria-label={t.edit + " — " + (entry.kind || t[entry.category])}
                    disabled={editor !== null} onClick={() => openEditor(entry)}>{common.edit}</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
