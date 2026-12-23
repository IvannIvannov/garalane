"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { garageDashboard } from "@/i18n/garage-dashboard";
import { vehicleText } from "@/i18n/vehicles";

import styles from "./garage.module.css";
import VehicleFields from "./VehicleFields";
import GarageConcept from "./GarageConcept";
import GarageDialog from "./GarageDialog";
import GarageDropdown from "./GarageDropdown";
import GarageIcon from "./GarageIcon";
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
  const [removing, setRemoving] = useState<Vehicle | null>(null);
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
    setAnnouncement("");
    setRemoving(vehicle);
    setError("");
  }

  function confirmRemoval(vehicle: Vehicle) {
    void apply((current) => current.some(({ id }) => id === vehicle.id)
      ? current.filter(({ id }) => id !== vehicle.id)
      : null, () => {
        setRemoving(null);
        requestAnimationFrame(() => document.getElementById("garage-add")?.focus());
      });
  }

  return (
    <section className={styles.workspace} aria-label={t.title} aria-busy={pending}>
      <div className={styles.garageToolbar}>
        <div><h1>{t.title}</h1><p>{t.description}</p></div>
        <button id="garage-add" className={styles.primary} type="button" onClick={() => openEditor("new")} disabled={pending}>
          <GarageIcon name="plus" />{t.add}
        </button>
      </div>
      {editor !== null && (
        <GarageDialog title={existing ? t.edit : t.add} pending={pending} onClose={() => openEditor(null)}>
          <form className={styles.editor} onSubmit={save}>
            <VehicleFields existing={existing} locale={locale} pending={pending} />
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} disabled={pending} onClick={() => openEditor(null)}>{t.cancel}</button>
              <button className={styles.primary} disabled={pending}>{t.save}</button>
            </div>
          </form>
        </GarageDialog>
      )}
      {removing && (
        <GarageDialog title={t.remove} pending={pending} compact onClose={() => setRemoving(null)}>
          <div className={styles.editor}>
            <p>{t.confirm.replace("{vehicle}", () => removing.make + " " + removing.model)}</p>
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} disabled={pending} onClick={() => setRemoving(null)}>{t.cancel}</button>
              <button type="button" className={styles.danger} disabled={pending} onClick={() => confirmRemoval(removing)}>{t.remove}</button>
            </div>
          </div>
        </GarageDialog>
      )}
      {announcement && <p className={styles.garageWelcome} role="status">{announcement}</p>}
      {selected ? (
        <div className={styles.garageLayout}>
          <aside className={styles.fleet}>
            <div className={styles.fleetList}>
              <h2>{dashboard.fleet}<span>{vehicles.length}</span></h2>
              <ul>
                {vehicles.map((vehicle) => (
                  <li key={vehicle.id}>
                    <button type="button" aria-pressed={selected.id === vehicle.id} disabled={pending}
                      onClick={() => { setSelectedId(vehicle.id); setAnnouncement(""); }}>
                      <GarageIcon name="car" />
                      <span>
                        <strong>{vehicle.make} {vehicle.model}</strong>
                        <small>{vehicle.year}{vehicle.fuel && " · " + t.fuels[vehicle.fuel]}</small>
                      </span>
                      <GarageIcon name="chevron" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.fleetDropdown}>
              <GarageDropdown label={dashboard.fleet} placeholder={dashboard.fleet} noResults={t.noMatches}
                value={selected.id} disabled={pending}
                groups={[{ options: vehicles.map(({ id, make, model, year }) => ({ value: id, label: `${make} ${model} · ${year}` })) }]}
                onChange={(id) => { setSelectedId(id); setAnnouncement(""); }} />
            </div>
          </aside>
          <GarageDashboard vehicle={selected} locale={locale} locked={pending}
            edit={() => openEditor(selected)} remove={() => remove(selected)} />
        </div>
      ) : (
        <div className={styles.garageEmpty}>
          <div className={styles.emptyCopy}><h2>{dashboard.emptyTitle}</h2><p>{dashboard.emptyCopy}</p></div>
          <GarageConcept caption={dashboard.concept} />
        </div>
      )}
      <div>
        <GarageBackup locale={locale} hasVehicles={vehicles.length > 0} disabled={pending || editor !== null} />
        <p className={styles.storage}>{t.storage}</p>
      </div>
    </section>
  );
}
