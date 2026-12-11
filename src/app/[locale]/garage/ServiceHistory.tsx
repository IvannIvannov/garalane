"use client";

import { useState, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { serviceHistoryText } from "@/i18n/service-history";
import { vehicleText } from "@/i18n/vehicles";

import styles from "./garage.module.css";
import { isServiceRecord, parseServiceAmount, type ServiceRecord } from "./service-record";
import { updateVehicles, type Vehicle } from "./vehicle-storage";

export default function ServiceHistory({ vehicle, locale }: { vehicle: Vehicle; locale: Locale }) {
  const t = serviceHistoryText[locale];
  const common = vehicleText[locale];
  const [editor, setEditor] = useState<ServiceRecord | "new" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const existing = editor === "new" ? null : editor;
  const records = (vehicle.serviceHistory ?? []).toSorted((a, b) => b.date.localeCompare(a.date));
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const number = new Intl.NumberFormat(locale);
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });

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
    const record = {
      id: existing?.id ?? crypto.randomUUID(),
      date: field("date"),
      kind: field("kind"),
      mileage: mileage ? Number(mileage) : NaN,
      amountCents: parseServiceAmount(field("amount")),
      note: field("note"),
    };
    if (!isServiceRecord(record)) {
      setError(t.invalid);
      return;
    }

    setPending(true);
    setError("");
    try {
      const saved = await updateVehicles((current) => {
        const car = current.find(({ id }) => id === vehicle.id);
        const history = car?.serviceHistory ?? [];
        if (!car || (existing && !history.some(({ id }) => id === record.id))) return null;

        const serviceHistory = existing
          ? history.map((entry) => entry.id === record.id ? record : entry)
          : [...history, record];
        return current.map((entry) => entry.id === car.id ? { ...entry, serviceHistory } : entry);
      });
      if (saved) setEditor(null);
      else setError(t.missing);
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
        {editor === null ? (
          <button type="button" className={styles.primary} onClick={() => openEditor("new")}>{t.add}</button>
        ) : (
          <form className={styles.editor} onSubmit={save} aria-label={existing ? t.edit : t.add}>
            <div className={styles.fields}>
              <label>{t.date}<input name="date" type="date" defaultValue={existing?.date} required disabled={pending} /></label>
              <label>{t.kind}<input name="kind" defaultValue={existing?.kind} maxLength={120} required disabled={pending} /></label>
              <label>{t.mileage}<input name="mileage" type="number" min={0} step={1} defaultValue={existing?.mileage} required disabled={pending} /></label>
              <label>{t.amount}<input name="amount" inputMode="decimal" defaultValue={existing ? (existing.amountCents / 100).toFixed(2) : ""} required disabled={pending} /></label>
              <label className={styles.historyNote}>{t.note}<textarea name="note" defaultValue={existing?.note} maxLength={1000} rows={3} disabled={pending} /></label>
            </div>
            <div className={styles.actions}>
              <button className={styles.primary} disabled={pending}>{common.save}</button>
              <button type="button" className={styles.secondary} disabled={pending} onClick={() => openEditor(null)}>{common.cancel}</button>
            </div>
          </form>
        )}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {records.length === 0 ? <p>{t.empty}</p> : (
          <ul className={styles.list}>
            {records.map((record) => (
              <li key={record.id} className={styles.serviceRecord}>
                <div>
                  <h3>{record.kind}</h3>
                  <p><time dateTime={record.date}>{date.format(new Date(record.date))}</time> · {number.format(record.mileage)} {common.kilometers} · {currency.format(record.amountCents / 100)}</p>
                  {record.note && <p className={styles.serviceNote}>{record.note}</p>}
                </div>
                <button type="button" className={styles.secondary} aria-label={t.edit + " — " + record.kind}
                  disabled={editor !== null} onClick={() => openEditor(record)}>{common.edit}</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
