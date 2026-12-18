"use client";

import { useState } from "react";

import type { Locale } from "@/i18n/config";
import { garageDashboard } from "@/i18n/garage-dashboard";
import { vehicleText } from "@/i18n/vehicles";

import Image from "next/image";
import MaintenanceReminders from "./MaintenanceReminders";
import ServiceHistory from "./ServiceHistory";
import VehicleDocuments from "./VehicleDocuments";
import VehicleExpenses from "./VehicleExpenses";
import { getMonthlyExpenses } from "./expense-record";
import styles from "./garage.module.css";
import { reminderStatus } from "./maintenance-reminder";
import { localDate } from "./service-record";
import { recordedMileage, type Vehicle } from "./vehicle-storage";

const sections = [
  ["service", ServiceHistory],
  ["expenses", VehicleExpenses],
  ["reminders", MaintenanceReminders],
  ["documents", VehicleDocuments],
] as const;

export default function GarageDashboard({
  vehicle, locale, locked, edit, remove,
}: {
  vehicle: Vehicle;
  locale: Locale;
  locked: boolean;
  edit: () => void;
  remove: () => void;
}) {
  const [section, setSection] = useState<(typeof sections)[number][0]>("service");
  const t = garageDashboard[locale];
  const common = vehicleText[locale];
  const today = localDate();
  const mileage = recordedMileage(vehicle);
  const number = new Intl.NumberFormat(locale);
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
  const monthly = getMonthlyExpenses(vehicle.expenses ?? [], vehicle.serviceHistory ?? [], today.slice(0, 7));
  const pendingReminders = (vehicle.reminders ?? []).filter((reminder) => !reminder.completed);
  const attention = pendingReminders.filter((reminder) => {
    const status = reminderStatus(reminder, today, mileage);
    return status === "due" || status === "overdue";
  });
  const name = vehicle.make + " " + vehicle.model;

  return (
    <div className={styles.dashboard}>
      <div className={styles.stage}>
        <div className={styles.stageText}>
          <p className={styles.vehicleSpecs}>{vehicle.year}{vehicle.fuel && " · " + common.fuels[vehicle.fuel]}</p>
          <h2>{name}</h2>
          {vehicle.engine && <p className={styles.engineName}>{vehicle.engine.replace(/ · US EPA$/, " · " + common.usMarket)}</p>}
        </div>
        <Image src="/detail.webp" alt="" fill sizes="(max-width: 800px) 100vw, 75vw" />
      </div>
      <dl className={styles.dashboardMetrics}>
        <div><dt>{t.mileage}</dt><dd>{mileage === null ? "—" : number.format(mileage) + " " + common.kilometers}</dd></div>
        <div><dt>{t.spending}</dt><dd>{currency.format(monthly.total / 100)}</dd></div>
        <div data-attention={attention.length > 0}><dt>{t.attention}</dt><dd>{attention.length}</dd></div>
      </dl>
      <div className={styles.dashboardActions}>
        {pendingReminders.length ? (
          <button type="button" className={styles.nextTask} onClick={() => setSection("reminders")}>
            {t.reminders} · {attention[0]?.title ?? pendingReminders[0].title} →
          </button>
        ) : <p>{t.none}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} disabled={locked} aria-label={common.edit + " — " + name} onClick={edit}>{common.edit}</button>
          <button type="button" className={styles.remove} disabled={locked} aria-label={common.remove + " — " + name} onClick={remove}>{common.remove}</button>
        </div>
      </div>
      <div className={styles.dashboardSections}>
        <div className={styles.sectionPicker} role="group" aria-label={t.sections}>
          {sections.map(([key]) => (
            <button type="button" key={key} aria-pressed={section === key} onClick={() => setSection(key)}>
              {t[key]}
            </button>
          ))}
        </div>
        {sections.map(([key, Panel]) => (
          <div key={key} hidden={section !== key} className={styles.dashboardPanel}>
            <Panel vehicle={vehicle} locale={locale} />
          </div>
        ))}
      </div>
    </div>
  );
}
