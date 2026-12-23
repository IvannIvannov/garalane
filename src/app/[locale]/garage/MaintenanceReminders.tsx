"use client";

import { useState, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { reminderText } from "@/i18n/maintenance-reminders";
import { vehicleText } from "@/i18n/vehicles";

import GarageDate from "./GarageDate";
import GarageDialog from "./GarageDialog";
import GarageIcon from "./GarageIcon";
import { GarageEmpty } from "./GarageRecords";
import styles from "./garage.module.css";
import { isMaintenanceReminder, reminderStatus, type MaintenanceReminder } from "./maintenance-reminder";
import { localDate } from "./service-record";
import { recordedMileage, updateVehicles, type Vehicle } from "./vehicle-storage";

export default function MaintenanceReminders({ vehicle, locale }: { vehicle: Vehicle; locale: Locale }) {
  const t = reminderText[locale];
  const common = vehicleText[locale];
  const [editor, setEditor] = useState<MaintenanceReminder | "new" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const existing = editor === "new" ? null : editor;
  const today = localDate();
  const mileage = recordedMileage(vehicle);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const number = new Intl.NumberFormat(locale);
  const reminders = vehicle.reminders ?? [];

  function openEditor(next: typeof editor) {
    setError("");
    setEditor(next);
  }

  async function apply(id: string | null, change: (previous?: MaintenanceReminder) => MaintenanceReminder) {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const updated = await updateVehicles((current) => {
        const car = current.find((entry) => entry.id === vehicle.id);
        const records = car?.reminders ?? [];
        const previous = records.find((entry) => entry.id === id);
        if (!car || (id && !previous)) return null;

        const next = change(previous);
        const reminders = previous
          ? records.map((entry) => entry.id === previous.id ? next : entry)
          : [...records, next];
        return current.map((entry) => entry.id === car.id ? { ...entry, reminders } : entry);
      });
      if (updated) setEditor(null);
      else setError(t.missing);
    } catch {
      setError(common.saveError);
    } finally {
      setPending(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const dueMileage = field("dueMileage");
    const reminder = {
      id: existing?.id ?? crypto.randomUUID(),
      title: field("title"),
      dueDate: field("dueDate") || null,
      dueMileage: dueMileage ? Number(dueMileage) : null,
      completed: existing?.completed ?? false,
    };
    if (!isMaintenanceReminder(reminder)) {
      setError(t.invalid);
      return;
    }

    void apply(existing?.id ?? null, (previous) => ({
      ...reminder, completed: previous?.completed ?? false,
    }));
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
            <form className={styles.editor} onSubmit={save} aria-label={existing ? t.edit : t.add}>
              <p>{t.help}</p>
              <div className={styles.fields}>
                <label className={styles.historyNote}>{t.task}<input name="title" defaultValue={existing?.title} maxLength={120} required disabled={pending} /></label>
                <GarageDate label={t.date} name="dueDate" locale={locale} defaultValue={existing?.dueDate ?? ""} disabled={pending} />
                <label>{t.mileage}<input name="dueMileage" type="number" min={0} step={1} defaultValue={existing?.dueMileage ?? ""} disabled={pending} /></label>
              </div>
              {error && <p role="alert" className={styles.error}>{error}</p>}
              <div className={styles.actions}>
                <button type="button" className={styles.secondary} disabled={pending} onClick={() => openEditor(null)}>{common.cancel}</button>
                <button className={styles.primary} disabled={pending}>{common.save}</button>
              </div>
            </form>
          </GarageDialog>
        )}
        {editor === null && error && <p role="alert" className={styles.error}>{error}</p>}
        {reminders.length === 0 ? <GarageEmpty icon="reminders">{t.empty}</GarageEmpty> : (
          <ul className={styles.list}>
            {reminders.map((reminder) => {
              const status = reminderStatus(reminder, today, mileage);
              return (
                <li key={reminder.id} className={styles.serviceRecord}>
                  <div>
                    <h3>{reminder.title}</h3>
                    <p className={styles.reminderStatus} data-status={status}>{t.status[status]}</p>
                    {reminder.dueDate && <p><time dateTime={reminder.dueDate}>{date.format(new Date(reminder.dueDate))}</time></p>}
                    {reminder.dueMileage !== null && <p>{number.format(reminder.dueMileage)} {common.kilometers}</p>}
                  </div>
                  <div className={styles.actions}>
                    <button type="button" className={styles.secondary} disabled={pending}
                      aria-label={t.edit + " — " + reminder.title} onClick={() => openEditor(reminder)}>{common.edit}</button>
                    <button type="button" className={styles.secondary} disabled={pending}
                      onClick={() => void apply(reminder.id, (current = reminder) => ({ ...current, completed: !reminder.completed }))}>
                      {reminder.completed ? t.reopen : t.complete}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
