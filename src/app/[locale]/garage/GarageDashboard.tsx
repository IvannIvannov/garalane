"use client";

import { lazy, memo, Suspense, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";

import type { Locale } from "@/i18n/config";
import { garageDashboard } from "@/i18n/garage-dashboard";
import { vehicleText } from "@/i18n/vehicles";

import GarageIcon from "./GarageIcon";
import ServiceHistory from "./ServiceHistory";
import { getMonthlyExpenses } from "./expense-record";
import styles from "./garage.module.css";
import { reminderStatus } from "./maintenance-reminder";
import { localDate } from "./service-record";
import { recordedMileage, type Vehicle } from "./vehicle-storage";

const sections = [
  ["service", memo(ServiceHistory)],
  ["expenses", memo(lazy(() => import("./VehicleExpenses")))],
  ["fuel", memo(lazy(() => import("./FuelTracker")))],
  ["reminders", memo(lazy(() => import("./MaintenanceReminders")))],
  ["documents", memo(lazy(() => import("./VehicleDocuments")))],
] as const;
type Section = (typeof sections)[number][0];

export default memo(function GarageDashboard({
  vehicle, locale, locked, edit, remove,
}: {
  vehicle: Vehicle;
  locale: Locale;
  locked: boolean;
  edit: (vehicle: Vehicle) => void;
  remove: (vehicle: Vehicle) => void;
}) {
  const [{ section, visited, vehicleId }, setTabs] = useState(() => ({
    section: "service" as Section,
    visited: new Set<Section>(["service"]),
    vehicleId: vehicle.id,
  }));
  const tabsId = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const t = garageDashboard[locale];
  const common = vehicleText[locale];
  const today = localDate();
  const { mileage, monthly, pendingReminders, attention } = useMemo(() => {
    const mileage = recordedMileage(vehicle);
    const monthly = getMonthlyExpenses(vehicle.expenses ?? [], vehicle.serviceHistory ?? [], today.slice(0, 7), { includeEntries: false });
    const pendingReminders = (vehicle.reminders ?? []).filter((reminder) => !reminder.completed);
    const attention = pendingReminders.filter((reminder) => {
      const status = reminderStatus(reminder, today, mileage);
      return status === "due" || status === "overdue";
    });
    return { mileage, monthly, pendingReminders, attention };
  }, [vehicle, today]);
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const currency = useMemo(() => new Intl.NumberFormat(locale, {
    style: "currency", currency: "EUR", maximumFractionDigits: 2,
  }), [locale]);
  const name = vehicle.make + " " + vehicle.model;

  function selectTab(next: Section) {
    setTabs((previous) => {
      if (previous.section === next && previous.vehicleId === vehicle.id) return previous;
      const visited = previous.vehicleId === vehicle.id ? new Set(previous.visited) : new Set([previous.section]);
      visited.add(next);
      return { section: next, visited, vehicleId: vehicle.id };
    });
    tabs.current[sections.findIndex(([key]) => key === next)]?.focus();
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
    selectTab(sections[directions[event.key]][0]);
  }

  return (
    <div className={styles.dashboard}>
      <section className={styles.overview} aria-label={name}>
        <div className={styles.overviewHeader}>
          <div className={styles.vehicleInfo}>
            <h2>{name}</h2>
            <p className={styles.vehicleSpecs}>{vehicle.year}{vehicle.fuel && " · " + common.fuels[vehicle.fuel]}</p>
            {vehicle.engine && <p className={styles.engineName}>{vehicle.engine.replace(/ · US EPA$/, " · " + common.usMarket)}</p>}
          </div>
          <div className={styles.overviewActions}>
            <button type="button" className={styles.secondary} disabled={locked} aria-label={common.edit + " — " + name}
              onClick={() => edit(vehicle)}>
              <GarageIcon name="edit" />{common.edit}
            </button>
            <button type="button" className={styles.remove} disabled={locked} aria-label={common.remove + " — " + name}
              onClick={() => remove(vehicle)}>
              {common.remove}
            </button>
          </div>
        </div>
        <dl className={styles.dashboardMetrics}>
          <div><dt>{t.mileage}</dt><dd>{mileage === null ? "—" : number.format(mileage) + " " + common.kilometers}</dd></div>
          <div><dt>{t.spending}</dt><dd>{currency.format(monthly.total / 100)}</dd></div>
          <div data-attention={attention.length > 0}><dt>{t.attention}</dt><dd>{attention.length}</dd></div>
        </dl>
      </section>
      <div className={styles.dashboardActions}>
        {pendingReminders.length ? (
          <button type="button" className={styles.nextTask} onClick={() => selectTab("reminders")}>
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
              onClick={() => selectTab(key)} onKeyDown={(event) => navigateTabs(event, index)}>
              <GarageIcon name={key} />{t[key]}
            </button>
          ))}
        </div>
        {sections.map(([key, Panel]) => (
          <div key={key + "-" + vehicle.id} role="tabpanel" id={tabsId + "-panel-" + key}
            aria-labelledby={tabsId + "-" + key} hidden={section !== key} className={styles.dashboardPanel}>
            {(section === key || (vehicleId === vehicle.id && visited.has(key))) && (
              <Suspense fallback={<p className={styles.panelLoading} role="status">{common.loading}</p>}>
                <Panel vehicle={vehicle} locale={locale} />
              </Suspense>
            )}
          </div>
        ))}
      </div>
    </div>
  );
});
