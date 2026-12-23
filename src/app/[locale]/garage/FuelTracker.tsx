"use client";

import { Fragment, useMemo, useRef, useState } from "react";

import type { Locale } from "@/i18n/config";
import { fuelText } from "@/i18n/fuel-tracker";
import { serviceHistoryText } from "@/i18n/service-history";
import { vehicleText } from "@/i18n/vehicles";

import ExpenseEditor from "./ExpenseEditor";
import type { FuelExpense } from "./expense-record";
import { fuelIntervals, summarizeIntervals, type FuelInterval } from "./fuel-calculations";
import GarageDialog from "./GarageDialog";
import GarageDropdown from "./GarageDropdown";
import GarageIcon from "./GarageIcon";
import { GarageEmpty, RecordTable } from "./GarageRecords";
import styles from "./garage.module.css";
import fuelStyles from "./fuel-tracker.module.css";
import { localDate } from "./service-record";
import { updateVehicles, type Vehicle } from "./vehicle-storage";

function FuelChart({ intervals, year, period, locale, onPeriod }: {
  intervals: FuelInterval[];
  year: string;
  period: string;
  locale: Locale;
  onPeriod: (period: string) => void;
}) {
  const t = fuelText[locale];
  const unit = locale === "bg" ? "л/100 км" : "L/100 km";
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const shortMonth = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const yearIntervals = intervals.filter((interval) => interval.endDate.startsWith(year));
  const monthlyIntervals: FuelInterval[][] = Array.from({ length: 12 }, () => []);
  for (const interval of yearIntervals) monthlyIntervals[Number(interval.endDate.slice(5, 7)) - 1].push(interval);

  const months = monthlyIntervals.map((items, index) => {
    const key = year + "-" + String(index + 1).padStart(2, "0");
    const date = new Date(key + "-01");
    return { key, date, usage: summarizeIntervals(items).litersPer100Km };
  });
  const scale = Math.max(1, ...months.map(({ usage }) => usage ?? 0));
  const current = period
    ? months.find(({ key }) => key === period)?.usage ?? null
    : summarizeIntervals(yearIntervals).litersPer100Km;
  const format = (usage: number | null) => usage === null ? "—" : number.format(usage) + " " + unit;

  return (
    <div className={styles.spendingChart}>
      <div className={styles.chartHeader}>
        <div>{t.consumption} · {period ? monthLabel.format(new Date(period + "-01")) : year}
          <strong aria-live="polite">{format(current)}</strong>
        </div>
      </div>
      <div className={styles.chartMonths} role="group" aria-label={t.consumption}>
        {months.map(({ key, date, usage }) => {
          const caption = shortMonth.format(date).replace(/\.$/, "");
          const label = monthLabel.format(date) + " · " + format(usage);
          return (
            <button type="button" key={key} aria-label={caption + " · " + label} title={label} aria-pressed={period === key}
              onClick={() => onPeriod(period === key ? "" : key)}>
              <span className={styles.chartTrack} aria-hidden="true">
                <span className={styles.fuel} style={{ height: ((usage ?? 0) / scale) * 100 + "%" }} />
              </span>
              {caption}
            </button>
          );
        })}
      </div>
      <p>{yearIntervals.length ? t.chartHelp : t.chartEmpty}</p>
    </div>
  );
}

export default function FuelTracker({ vehicle, locale }: { vehicle: Vehicle; locale: Locale }) {
  const t = fuelText[locale];
  const common = vehicleText[locale];
  const addButton = useRef<HTMLButtonElement>(null);
  const [period, setPeriod] = useState("");
  const [chartYear, setChartYear] = useState("");
  const [editor, setEditor] = useState<FuelExpense | "new" | null>(null);
  const [deleting, setDeleting] = useState<FuelExpense | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const fuel = useMemo(() => (vehicle.expenses ?? []).filter((expense) => expense.category === "fuel"), [vehicle.expenses]);
  const intervals = useMemo(() => fuelIntervals(fuel), [fuel]);
  const months = [...new Set(fuel.map(({ date }) => date.slice(0, 7)))].sort().reverse();
  const years = [...new Set([localDate().slice(0, 4), ...months.map((month) => month.slice(0, 4))])].sort().reverse();
  const year = chartYear || months[0]?.slice(0, 4) || years[0];
  const history = fuel.filter(({ date }) => !period || date.startsWith(period))
    .toReversed().sort((a, b) => b.date.localeCompare(a.date));
  const spent = history.reduce((sum, item) => sum + item.amountCents, 0);
  const { distanceKm, litersPer100Km, costPerKm } = summarizeIntervals(
    intervals.filter(({ endDate }) => !period || endDate.startsWith(period)),
  );

  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const liters = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const unitCost = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 3 });
  const unit = locale === "bg" ? "л" : "L";

  function selectPeriod(next: string) {
    setPeriod(next);
    if (next) setChartYear(next.slice(0, 4));
  }

  async function remove() {
    if (!deleting || pending) return;
    setError("");
    setPending(true);
    try {
      const removed = await updateVehicles((vehicles) => {
        const car = vehicles.find(({ id }) => id === vehicle.id);
        if (!car || !car.expenses?.some(({ id, category }) => id === deleting.id && category === "fuel")) return null;
        return vehicles.map((entry) => entry.id === car.id
          ? { ...car, expenses: car.expenses?.filter(({ id }) => id !== deleting.id) }
          : entry);
      });
      if (removed) {
        setDeleting(null);
        requestAnimationFrame(() => addButton.current?.focus());
      } else setError(common.missing);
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
        <button type="button" className={styles.primary} ref={addButton} onClick={() => setEditor("new")}>
          <GarageIcon name="plus" />{t.add}
        </button>
      </div>
      <div className={styles.historyBody}>
        <dl className={`${styles.expenseTotals} ${fuelStyles.metrics}`} aria-live="polite" aria-atomic="true">
          <div><dt>{t.average}</dt><dd>{litersPer100Km === null ? "—" : number.format(litersPer100Km) + " " + unit + "/100 " + common.kilometers}</dd></div>
          <div><dt>{t.spent}</dt><dd>{currency.format(spent / 100)}</dd></div>
          <div><dt>{t.perKm}</dt><dd>{costPerKm === null ? "—" : unitCost.format(costPerKm) + "/" + common.kilometers}</dd></div>
          <div><dt>{t.measured}</dt><dd>{distanceKm ? number.format(distanceKm) + " " + common.kilometers : "—"}</dd></div>
        </dl>
        <p className={fuelStyles.help}>{intervals.length ? t.method : t.noIntervals}</p>
        <div className={fuelStyles.controls}>
          <GarageDropdown label={t.period} placeholder={t.all} noResults={common.noMatches}
            value={period} onChange={selectPeriod}
            groups={[{ options: [{ value: "", label: t.all }, ...[...new Set(period ? [period, ...months] : months)].sort().reverse()
              .map((key) => ({ value: key, label: monthLabel.format(new Date(key + "-01")) }))] }]} />
          <GarageDropdown label={t.year} placeholder={t.year} noResults={common.noMatches}
            value={year} onChange={(next) => {
              setChartYear(next);
              if (period && !period.startsWith(next)) setPeriod("");
            }}
            groups={[{ options: [...new Set([year, ...years])].sort().reverse().map((key) => ({ value: key, label: key })) }]} />
        </div>
        <FuelChart intervals={intervals} year={year} period={period} locale={locale} onPeriod={selectPeriod} />
        <h4 className={fuelStyles.heading}>{t.history}</h4>
        {!history.length ? <GarageEmpty icon="fuel">{t.empty}</GarageEmpty> : (
          <RecordTable name={t.history} headers={[serviceHistoryText[locale].date, t.odometer, t.quantity, t.cost]}
            rows={history.map((item) => {
              const caption = date.format(new Date(item.date));
              const tank = item.fullTank === undefined ? t.notRecorded : item.fullTank ? t.full : t.partial;
              return {
                key: item.id,
                cells: [
                  <Fragment key="date">
                    <strong><time dateTime={item.date}>{caption}</time></strong>
                    <p className={styles.recordCategory}>{tank}{item.kind ? " · " + item.kind : ""}</p>
                    {item.note && <p className={styles.serviceNote}>{item.note}</p>}
                  </Fragment>,
                  item.mileage === undefined ? "—" : number.format(item.mileage) + " " + common.kilometers,
                  <Fragment key="quantity">
                    {item.quantityMl === undefined ? "—" : liters.format(item.quantityMl / 1000) + " " + unit}
                    {item.priceMillis !== undefined && <span className={fuelStyles.unitPrice}>{unitCost.format(item.priceMillis / 1000)}/{unit}</span>}
                  </Fragment>,
                  currency.format(item.amountCents / 100),
                ],
                action: (
                  <span className={fuelStyles.recordActions}>
                    <button className={styles.textAction} type="button" onClick={() => setEditor(item)}
                      aria-label={t.edit + " — " + caption}>{common.edit}</button>
                    <button className={`${styles.textAction} ${fuelStyles.remove}`} type="button"
                      onClick={() => { setError(""); setDeleting(item); }}
                      aria-label={t.remove + " — " + caption}>{t.remove}</button>
                  </span>
                ),
              };
            })} />
        )}
      </div>
      {editor !== null && (
        <ExpenseEditor locale={locale} vehicleId={vehicle.id} existing={editor === "new" ? null : editor}
          fuelOnly onClose={() => setEditor(null)} onSaved={(item) => {
            if (period) selectPeriod(item.date.slice(0, 7));
            else setChartYear(item.date.slice(0, 4));
            setEditor(null);
          }} />
      )}
      {deleting && (
        <GarageDialog title={t.remove} compact pending={pending} onClose={() => setDeleting(null)}>
          <div className={styles.editor}>
            <p>{t.confirm}</p>
            <p>{date.format(new Date(deleting.date))} · {currency.format(deleting.amountCents / 100)}</p>
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} disabled={pending} onClick={() => setDeleting(null)}>{common.cancel}</button>
              <button type="button" className={styles.danger} disabled={pending} onClick={() => void remove()}>{t.remove}</button>
            </div>
          </div>
        </GarageDialog>
      )}
    </section>
  );
}
