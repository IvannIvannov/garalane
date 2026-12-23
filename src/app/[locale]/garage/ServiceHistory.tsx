"use client";

import { lazy, Suspense, useMemo, useState, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { serviceHistoryText } from "@/i18n/service-history";
import { vehicleText } from "@/i18n/vehicles";

import GarageDialog from "./GarageDialog";
import GarageIcon from "./GarageIcon";
import { GarageEmpty, RecordTable } from "./GarageRecords";
import styles from "./garage.module.css";
import { isServiceRecord, parseServiceAmount, type ServiceRecord } from "./service-record";
import { updateVehicles, type Vehicle } from "./vehicle-storage";

const GarageDate = lazy(() => import("./GarageDate"));

export default function ServiceHistory({ vehicle, locale }: { vehicle: Vehicle; locale: Locale }) {
  const t = serviceHistoryText[locale];
  const common = vehicleText[locale];
  const [editor, setEditor] = useState<ServiceRecord | "new" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const existing = editor === "new" ? null : editor;
  const records = useMemo(() =>
    (vehicle.serviceHistory ?? []).toSorted((a, b) => b.date.localeCompare(a.date)),
  [vehicle.serviceHistory]);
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
      <div className={styles.panelBar}>
        <h3 className={styles.panelHeading}>{t.title}</h3>
        <button type="button" className={styles.primary} onClick={() => openEditor("new")} disabled={pending}>
          <GarageIcon name="plus" />{t.add}
        </button>
      </div>
      <div className={styles.historyBody}>
        {editor !== null && (
          <GarageDialog title={existing ? t.edit : t.add} pending={pending} onClose={() => openEditor(null)}>
            <Suspense fallback={<p className={styles.formLoading} role="status">{common.loading}</p>}>
              <form className={styles.editor} onSubmit={save} aria-label={existing ? t.edit : t.add}>
                <div className={styles.fields}>
                  <GarageDate label={t.date} name="date" locale={locale} defaultValue={existing?.date} required disabled={pending} />
                  <label>{t.kind}<input name="kind" defaultValue={existing?.kind} maxLength={120} required disabled={pending} /></label>
                  <label>{t.mileage}<input name="mileage" type="number" min={0} step={1} defaultValue={existing?.mileage} required disabled={pending} /></label>
                  <label>{t.amount}<input name="amount" inputMode="decimal" defaultValue={existing ? (existing.amountCents / 100).toFixed(2) : ""} required disabled={pending} /></label>
                  <label className={styles.historyNote}>{t.note}<textarea name="note" defaultValue={existing?.note} maxLength={1000} rows={3} disabled={pending} /></label>
                </div>
                {error && <p role="alert" className={styles.error}>{error}</p>}
                <div className={styles.actions}>
                  <button type="button" className={styles.secondary} disabled={pending} onClick={() => openEditor(null)}>{common.cancel}</button>
                  <button className={styles.primary} disabled={pending}>{common.save}</button>
                </div>
              </form>
            </Suspense>
          </GarageDialog>
        )}
        {editor === null && error && <p role="alert" className={styles.error}>{error}</p>}
        {records.length === 0 ? <GarageEmpty icon="service">{t.empty}</GarageEmpty> : (
          <RecordTable name={t.title} headers={[t.kind, t.date, t.mileage, t.amount]}
            rows={records.map((record) => ({
              key: record.id,
              cells: [
                <><strong>{record.kind}</strong>{record.note && <p className={styles.serviceNote}>{record.note}</p>}</>,
                <time key="date" dateTime={record.date}>{date.format(new Date(record.date))}</time>,
                number.format(record.mileage) + " " + common.kilometers,
                currency.format(record.amountCents / 100),
              ],
              action: <button type="button" className={styles.textAction}
                aria-label={t.edit + " — " + record.kind} disabled={pending}
                onClick={() => openEditor(record)}>{common.edit}</button>,
            }))} />
        )}
      </div>
    </section>
  );
}
