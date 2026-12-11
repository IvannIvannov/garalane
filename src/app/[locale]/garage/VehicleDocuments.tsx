"use client";

import { useState, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { documentText } from "@/i18n/vehicle-documents";
import { vehicleText } from "@/i18n/vehicles";

import styles from "./garage.module.css";
import { localDate } from "./service-record";
import { documentStatus, isVehicleDocument, type VehicleDocument } from "./vehicle-document";
import { updateVehicles, type Vehicle } from "./vehicle-storage";

export default function VehicleDocuments({ vehicle, locale }: { vehicle: Vehicle; locale: Locale }) {
  const t = documentText[locale];
  const common = vehicleText[locale];
  const [editor, setEditor] = useState<VehicleDocument | "new" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const existing = editor === "new" ? null : editor;
  const today = localDate();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const documents = [...(vehicle.documents ?? [])].sort((a, b) =>
    (a.expiresOn ?? "9999-12-31").localeCompare(b.expiresOn ?? "9999-12-31"));

  function openEditor(next: typeof editor) {
    setError("");
    setEditor(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const document = {
      id: existing?.id ?? crypto.randomUUID(),
      title: field("title"),
      reference: field("reference"),
      expiresOn: field("expiresOn") || null,
      note: field("note"),
    };
    if (!isVehicleDocument(document)) {
      setError(t.invalid);
      return;
    }

    setPending(true);
    setError("");
    try {
      const updated = await updateVehicles((current) => {
        const car = current.find(({ id }) => id === vehicle.id);
        const records = car?.documents ?? [];
        if (!car || (existing && !records.some(({ id }) => id === document.id))) return null;

        const documents = existing
          ? records.map((entry) => entry.id === document.id ? document : entry)
          : [...records, document];
        return current.map((entry) => entry.id === car.id ? { ...entry, documents } : entry);
      });
      if (updated) setEditor(null);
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
              <label>{t.name}<input name="title" defaultValue={existing?.title} maxLength={120} required disabled={pending} /></label>
              <label>{t.expiry}<input name="expiresOn" type="date" defaultValue={existing?.expiresOn ?? ""} disabled={pending} /></label>
              <label>{t.reference}<input name="reference" defaultValue={existing?.reference} maxLength={100} disabled={pending} /></label>
              <label className={styles.historyNote}>{t.note}<textarea name="note" defaultValue={existing?.note} maxLength={1000} rows={3} disabled={pending} /></label>
            </div>
            <div className={styles.actions}>
              <button className={styles.primary} disabled={pending}>{common.save}</button>
              <button type="button" className={styles.secondary} disabled={pending} onClick={() => openEditor(null)}>{common.cancel}</button>
            </div>
          </form>
        )}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {documents.length === 0 ? <p>{t.empty}</p> : (
          <ul className={styles.list}>
            {documents.map((document) => {
              const status = documentStatus(document.expiresOn, today);
              return (
                <li key={document.id} className={styles.serviceRecord}>
                  <div>
                    <h3>{document.title}</h3>
                    <p className={styles.reminderStatus} data-status={status}>
                      {t.status[status]}
                      {document.expiresOn && <> · <time dateTime={document.expiresOn}>{date.format(new Date(document.expiresOn))}</time></>}
                    </p>
                    {document.reference && <p>№ {document.reference}</p>}
                    {document.note && <p className={styles.serviceNote}>{document.note}</p>}
                  </div>
                  <button type="button" className={styles.secondary} disabled={editor !== null}
                    aria-label={t.edit + " — " + document.title} onClick={() => openEditor(document)}>{common.edit}</button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
