"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { garageDashboard } from "@/i18n/garage-dashboard";
import { vehicleText } from "@/i18n/vehicles";

import styles from "./garage.module.css";
import VehicleFields from "./VehicleFields";
import Image from "next/image";
import GarageDashboard from "./GarageDashboard";
import GarageBackup from "./GarageBackup";
import {
  getVehicleSnapshot,
  isFuelType,
  latestYear,
  parseVehicles,
  subscribeToVehicles,
  updateVehicles,
  type Vehicle,
} from "./vehicle-storage";

const serverSnapshot = () => undefined;

export default function VehicleGarage({ locale }: { locale: Locale }) {
  const t = vehicleText[locale];
  const dashboard = garageDashboard[locale];
  const snapshot = useSyncExternalStore(subscribeToVehicles, getVehicleSnapshot, serverSnapshot);
  const [editor, setEditor] = useState<Vehicle | "new" | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  if (snapshot === undefined) return <p role="status">{t.loading}</p>;
  let vehicles: Vehicle[];

  try {
    if (snapshot === null) throw new Error("Storage unavailable");
    vehicles = parseVehicles(snapshot);
  } catch {
    return <p role="alert">{t.unavailable}</p>;
  }

  const existing = editor === "new" ? null : editor;
  const selected = vehicles.find(({ id }) => id === selectedId) ?? vehicles[0];

  function openEditor(target: typeof editor) {
    setError("");
    setAnnouncement("");
    setEditor(target);
  }

  async function apply(update: Parameters<typeof updateVehicles>[0], onSuccess?: () => void) {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      if (!(await updateVehicles(update))) {
        setError(t.missing);
      } else {
        onSuccess?.();
      }
    } catch {
      setError(t.saveError);
    } finally {
      setPending(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const make = String(form.get("make") ?? "").trim();
    const model = String(form.get("model") ?? "").trim();
    const year = Number(form.get("year"));
    const fuelInput = form.get("fuel");
    const engine = String(form.get("engine") ?? "").trim() || undefined;
    const fuel = isFuelType(fuelInput) ? fuelInput : undefined;
    const mileageInput = String(form.get("mileage") ?? "").trim();
    const mileage = mileageInput === "" ? null : Number(mileageInput);

    if (!make || make.length > 60 || !model || model.length > 80 ||
        (!fuel && Boolean(fuelInput)) || (engine && (!fuel || engine.length > 160)) ||
        !Number.isInteger(year) || year < 1886 || year > latestYear() ||
        (mileage !== null && (!Number.isSafeInteger(mileage) || mileage < 0))) {
      setError(t.invalid);
      return;
    }

    const id = existing?.id ?? crypto.randomUUID();
    void apply((current) => {
      if (!existing) return [...current, { id, make, model, year, mileage, fuel, engine }];
      if (!current.some(({ id }) => id === existing.id)) return null;
      return current.map((car) => car.id === existing.id ? { ...car, make, model, year, mileage, fuel, engine } : car);
    }, () => {
      setEditor(null);
      setSelectedId(id);
      if (!existing) setAnnouncement(dashboard.added.replace("{vehicle}", () => make + " " + model));
    });
  }

  function remove(vehicle: Vehicle) {
    if (!window.confirm(t.confirm.replace("{vehicle}", () => `${vehicle.make} ${vehicle.model}`))) return;
    setAnnouncement("");
    void apply((current) => current.some(({ id }) => id === vehicle.id)
      ? current.filter(({ id }) => id !== vehicle.id)
      : null);
  }

  return (
    <section className={styles.workspace} aria-label={t.title} aria-busy={pending}>
      <div className={styles.garageToolbar}>
        <h1>{t.title}</h1>
        {editor === null && (
          <button className="action" type="button" onClick={() => openEditor("new")} disabled={pending}>
            <span aria-hidden="true">+</span> {t.add}
          </button>
        )}
      </div>
      {editor !== null && (
        <form className={styles.editor} onSubmit={save}>
          <h2>{existing ? t.edit : t.add}</h2>
          <VehicleFields existing={existing} locale={locale} pending={pending} />
          <div className={styles.actions}>
            <button className={styles.primary} disabled={pending}>{t.save}</button>
            <button className={styles.secondary} type="button" disabled={pending} onClick={() => openEditor(null)}>{t.cancel}</button>
          </div>
        </form>
      )}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {announcement && <p className={styles.garageWelcome} role="status">{announcement}</p>}
      {selected ? (
        <div className={styles.garageLayout}>
          <aside className={styles.fleet}>
            <h2>{dashboard.fleet}<span>{vehicles.length}</span></h2>
            <ul>
              {vehicles.map((vehicle) => (
                <li key={vehicle.id}>
                  <button type="button" aria-pressed={selected.id === vehicle.id} disabled={editor !== null || pending}
                    onClick={() => { setSelectedId(vehicle.id); setAnnouncement(""); }}>
                    <strong>{vehicle.make} {vehicle.model}</strong>
                    <span>{vehicle.year}{vehicle.fuel && " · " + t.fuels[vehicle.fuel]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
          <GarageDashboard key={selected.id} vehicle={selected} locale={locale} locked={pending || editor !== null}
            edit={() => openEditor(selected)} remove={() => remove(selected)} />
        </div>
      ) : !editor && (
        <div className={styles.garageEmpty}>
          <div className={styles.emptyCopy}><h2>{dashboard.emptyTitle}</h2><p>{dashboard.emptyCopy}</p></div>
          <Image src="/hero.webp" alt="" fill sizes="(max-width: 620px) 155vw, 100vw" />
        </div>
      )}
      <GarageBackup locale={locale} hasVehicles={vehicles.length > 0} disabled={pending || editor !== null} />
    </section>
  );
}
