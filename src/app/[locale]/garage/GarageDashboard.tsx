"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

import type { Locale } from "@/i18n/config";
import { garageDashboard } from "@/i18n/garage-dashboard";
import { vehicleText } from "@/i18n/vehicles";

import GarageConcept from "./GarageConcept";
import GarageIcon from "./GarageIcon";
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
  const tabsId = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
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

  function selectTab(index: number) {
    setSection(sections[index][0]);
    tabs.current[index]?.focus();
  }

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = sections.length;
    const directions: Record<string, number> = {
      ArrowLeft: (index + count - 1) % count,
      ArrowRight: (index + 1) % count,
      Home: 0,
      End: count - 1,
    };
    if (!(event.key in directions)) return;
    event.preventDefault();
    selectTab(directions[event.key]);
  }

  return (
    <div className={styles.dashboard}>
      <section className={styles.overview} aria-label={name}>
      <div className={styles.stage}>
        <div className={styles.stageText}>
          <p className={styles.vehicleSpecs}>{vehicle.year}{vehicle.fuel && " · " + common.fuels[vehicle.fuel]}</p>
          <h2>{name}</h2>
          {vehicle.engine && <p className={styles.engineName}>{vehicle.engine.replace(/ · US EPA$/, " · " + common.usMarket)}</p>}
          <div className={styles.stageActions}>
            <button type="button" className={styles.secondary} disabled={locked} aria-label={common.edit + " — " + name} onClick={edit}>
              <GarageIcon name="edit" />{common.edit}
            </button>
            <button type="button" className={styles.remove} disabled={locked} aria-label={common.remove + " — " + name} onClick={remove}>
              {common.remove}
            </button>
          </div>
        </div>
        <GarageConcept caption={t.concept} />
      </div>
      <dl className={styles.dashboardMetrics}>
        <div><dt>{t.mileage}</dt><dd>{mileage === null ? "—" : number.format(mileage) + " " + common.kilometers}</dd></div>
        <div><dt>{t.spending}</dt><dd>{currency.format(monthly.total / 100)}</dd></div>
        <div data-attention={attention.length > 0}><dt>{t.attention}</dt><dd>{attention.length}</dd></div>
      </dl>
      </section>
      <div className={styles.dashboardActions}>
        {pendingReminders.length ? (
          <button type="button" className={styles.nextTask} onClick={() => selectTab(2)}>
            <GarageIcon name="reminders" />
            <span>{t.reminders} · {attention[0]?.title ?? pendingReminders[0].title}</span>
            <GarageIcon name="chevron" />
          </button>
        ) : <p><GarageIcon name="reminders" />{t.none}</p>}
      </div>
      <div className={styles.dashboardSections}>
        <div className={styles.sectionPicker} role="tablist" aria-label={t.sections}>
          {sections.map(([key], index) => (
            <button type="button" key={key} role="tab" id={tabsId + "-" + key}
              aria-selected={section === key} aria-controls={tabsId + "-panel-" + key}
              tabIndex={section === key ? 0 : -1}
              ref={(element) => { tabs.current[index] = element; }}
              onClick={() => setSection(key)} onKeyDown={(event) => navigateTabs(event, index)}>
              <GarageIcon name={key} />{t[key]}
            </button>
          ))}
        </div>
        {sections.map(([key, Panel]) => (
          <div key={key + "-" + vehicle.id} role="tabpanel" id={tabsId + "-panel-" + key}
            aria-labelledby={tabsId + "-" + key} hidden={section !== key} className={styles.dashboardPanel}>
            <Panel vehicle={vehicle} locale={locale} />
          </div>
        ))}
      </div>
    </div>
  );
}
