"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import type { Locale } from "@/i18n/config";

import GarageIcon from "./GarageIcon";
import { isCalendarDate, localDate } from "./service-record";
import styles from "./garage.module.css";

const dayMs = 86400000;
const copy = {
  en: { open: "Choose a date", previous: "Previous month", next: "Next month" },
  bg: { open: "Избери дата", previous: "Предишен месец", next: "Следващ месец" },
};

function dateAt(year: number, month: number, day: number) {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  return date;
}

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

function weekIndex(date: Date) {
  return (date.getUTCDay() + 6) % 7;
}

function moveMonth(date: Date, delta: number) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + delta;
  return dateAt(year, month, Math.min(date.getUTCDate(), dateAt(year, month + 1, 0).getUTCDate()));
}

export default function GarageDate({ label, name, locale, defaultValue = "", disabled, required }: {
  label: string;
  name: string;
  locale: Locale;
  defaultValue?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLTableElement>(null);
  const focusDay = useRef(false);
  const [value, setValue] = useState(defaultValue);
  const [active, setActive] = useState("");
  const today = localDate();
  const open = active !== "" && !disabled;
  const t = copy[locale];
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const fullDay = new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" });
  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const date = new Date(active || value || today);
  const first = dateAt(date.getUTCFullYear(), date.getUTCMonth(), 1);
  const last = dateAt(date.getUTCFullYear(), date.getUTCMonth() + 1, 0);
  const weekStart = first.getTime() - weekIndex(first) * dayMs;
  const weeks = Math.ceil((weekIndex(first) + last.getUTCDate()) / 7);
  const previous = moveMonth(date, -1);
  const next = moveMonth(date, 1);

  useEffect(() => {
    if (!focusDay.current || !open) return;
    focusDay.current = false;
    grid.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
  }, [active, open]);

  function close(restoreFocus: boolean) {
    setActive("");
    if (restoreFocus) toggle.current?.focus();
  }

  function show() {
    focusDay.current = true;
    setActive(value || today);
  }

  function moveFocus(event: KeyboardEvent<HTMLTableElement>) {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const offsets: Record<string, number> = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
      Home: -weekIndex(date), End: 6 - weekIndex(date),
    };
    let destination: Date;
    if (event.key in offsets) destination = new Date(date.getTime() + offsets[event.key] * dayMs);
    else if (event.key === "PageUp" || event.key === "PageDown") {
      destination = moveMonth(date, (event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1));
    } else return;
    event.preventDefault();
    const day = iso(destination);
    if (!isCalendarDate(day)) return;
    focusDay.current = true;
    if (day === active) focusDay.current = false;
    setActive(day);
  }

  return (
    <div className={styles.dateField} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) close(false);
    }} onKeyDown={(event) => {
      if (event.key !== "Escape" || !open) return;
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.dateControl}>
        <input id={id} name={name} type="date" lang={locale} value={value}
          onChange={(event) => setValue(event.target.value)} min="0001-01-01" max="9999-12-31"
          disabled={disabled} required={required} />
        <button ref={toggle} type="button" className={styles.calendarToggle} aria-label={t.open + " — " + label}
          aria-expanded={open} aria-controls={open ? id + "-calendar" : undefined} disabled={disabled}
          onClick={() => open ? close(false) : show()}>
          <GarageIcon name="calendar" />
        </button>
      </div>
      {open && (
        <div className={styles.calendar} id={id + "-calendar"}>
          <div className={styles.calendarHeading}>
            <button type="button" aria-label={t.previous} disabled={!isCalendarDate(iso(previous))}
              onClick={() => setActive(iso(previous))}><GarageIcon name="chevron" /></button>
            <p id={id + "-month"} aria-live="polite">{monthLabel.format(first)}</p>
            <button type="button" aria-label={t.next} disabled={!isCalendarDate(iso(next))}
              onClick={() => setActive(iso(next))}><GarageIcon name="chevron" /></button>
          </div>
          <table ref={grid} role="grid" aria-labelledby={id + "-month"} onKeyDown={moveFocus}>
            <thead>
              <tr>{Array.from({ length: 7 }, (_, index) => (
                <th scope="col" key={index}>{shortDay.format(dateAt(2026, 0, 5 + index))}</th>
              ))}</tr>
            </thead>
            <tbody>
              {Array.from({ length: weeks }, (_, week) => (
                <tr key={week}>
                  {Array.from({ length: 7 }, (_, weekday) => {
                    const day = new Date(weekStart + (week * 7 + weekday) * dayMs);
                    const current = iso(day);
                    if (day.getUTCMonth() !== first.getUTCMonth()) return <td key={weekday} />;
                    return (
                      <td key={weekday} aria-selected={value === current}>
                        <button type="button" tabIndex={active === current ? 0 : -1}
                          aria-label={fullDay.format(day)} aria-current={today === current ? "date" : undefined}
                          onClick={() => { setValue(current); close(true); }}>{day.getUTCDate()}</button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
