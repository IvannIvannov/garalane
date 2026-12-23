"use client";

import { lazy, Suspense, useCallback, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { garageDashboard } from "@/i18n/garage-dashboard";
import { vehicleText } from "@/i18n/vehicles";

import styles from "./garage.module.css";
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
const VehicleFields = lazy(() => import("./VehicleFields"));

function GarageSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <span className={styles.skeletonLabel}>{label}</span>
      <div className={styles.garageLayout} aria-hidden="true">
        <div className={styles.fleetSkeleton}>
          <span className={styles.skeletonLine} />
          <span className={styles.skeletonVehicle} />
        </div>
        <div className={styles.dashboard}>
          <div className={styles.overview}>
            <div className={styles.overviewHeader}>
              <div className={styles.skeletonName}>
                <span className={styles.skeletonLine} />
                <span className={styles.skeletonLine} />
              </div>
              <span className={styles.skeletonButton} />
            </div>
            <div className={styles.dashboardMetrics}>
              {[0, 1, 2].map((metric) => (
                <div className={styles.skeletonMetric} key={metric}>
                  <span className={styles.skeletonLine} />
                  <span className={styles.skeletonLine} />
                </div>
              ))}
            </div>
          </div>
          <div className={styles.dashboardActions}><span className={styles.skeletonLine} /></div>
          <div className={styles.dashboardSections}>
            <div className={styles.sectionPicker}>
              {[0, 1, 2, 3, 4].map((tab) => <div className={styles.skeletonTab} key={tab}><span className={styles.skeletonLine} /></div>)}
            </div>
            <div className={styles.dashboardPanel}>
              <div className={styles.skeletonRecords}>
                <span className={styles.skeletonLine} />
                <span className={styles.skeletonLine} />
                <span className={styles.skeletonLine} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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

  const vehicles = useMemo(() => {
    if (snapshot == null) return [];
    try {
      return parseVehicles(snapshot);
    } catch {
      return null;
    }
  }, [snapshot]);

  const loading = snapshot === undefined;
  const unavailable = snapshot === null || vehicles === null;
  const availableVehicles = vehicles ?? [];

  const existing = editor === "new" ? null : editor;
  const selected = availableVehicles.find(({ id }) => id === selectedId) ?? availableVehicles[0];

  const openEditor = useCallback((target: Vehicle | "new" | null) => {
    setError("");
    setAnnouncement("");
    setEditor(target);
  }, []);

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

  const remove = useCallback((vehicle: Vehicle) => {
    setAnnouncement("");
    setRemoving(vehicle);
    setError("");
  }, []);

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
        <button id="garage-add" className={styles.primary} type="button" onClick={() => openEditor("new")} disabled={pending || loading || unavailable}>
          <GarageIcon name="plus" />{t.add}
        </button>
      </div>
      {editor !== null && (
        <GarageDialog title={existing ? t.edit : t.add} pending={pending} onClose={() => openEditor(null)}>
          <Suspense fallback={<p className={styles.formLoading} role="status">{t.loading}</p>}>
            <form className={styles.editor} onSubmit={save}>
              <VehicleFields existing={existing} locale={locale} pending={pending} />
              {error && <p role="alert" className={styles.error}>{error}</p>}
              <div className={styles.actions}>
                <button type="button" className={styles.secondary} disabled={pending} onClick={() => openEditor(null)}>{t.cancel}</button>
                <button className={styles.primary} disabled={pending}>{t.save}</button>
              </div>
            </form>
          </Suspense>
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
      {loading ? <GarageSkeleton label={t.loading} /> : unavailable ? (
        <p className={styles.unavailable} role="alert">{t.unavailable}</p>
      ) : selected ? (
        <div className={styles.garageLayout}>
          <aside className={styles.fleet}>
            <div className={styles.fleetList}>
              <h2>{dashboard.fleet}<span>{availableVehicles.length}</span></h2>
              <ul>
                {availableVehicles.map((vehicle) => (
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
                groups={[{ options: availableVehicles.map(({ id, make, model, year }) => ({ value: id, label: `${make} ${model} · ${year}` })) }]}
                onChange={(id) => { setSelectedId(id); setAnnouncement(""); }} />
            </div>
          </aside>
          <GarageDashboard vehicle={selected} locale={locale} locked={pending}
            edit={openEditor} remove={remove} />
        </div>
      ) : (
        <div className={styles.garageEmpty}>
          <div className={styles.emptyCopy}><h2>{dashboard.emptyTitle}</h2><p>{dashboard.emptyCopy}</p></div>
        </div>
      )}
      {!loading && !unavailable && (
        <div>
          <GarageBackup locale={locale} hasVehicles={availableVehicles.length > 0} disabled={pending || editor !== null} />
          <p className={styles.storage}>{t.storage}</p>
        </div>
      )}
    </section>
  );
}
