import { isVehicleDocument, type VehicleDocument } from "./vehicle-document";
import { isMaintenanceReminder, type MaintenanceReminder } from "./maintenance-reminder";
import { isExpenseRecord, type ExpenseRecord } from "./expense-record";
import { isServiceRecord, type ServiceRecord } from "./service-record";

export const fuelTypes = [
  "petrol", "diesel", "electric", "hybrid", "plugInHybrid", "lpg", "cng", "ethanol", "hydrogen", "other",
] as const;

export type FuelType = (typeof fuelTypes)[number];

export function isFuelType(value: unknown): value is FuelType {
  return fuelTypes.some((fuel) => fuel === value);
}

export type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  mileage: number | null;
  fuel?: FuelType;
  engine?: string;
  serviceHistory?: ServiceRecord[];
  expenses?: ExpenseRecord[];
  reminders?: MaintenanceReminder[];
  documents?: VehicleDocument[];
};

const key = "garalane.vehicles.v1";
const changeEvent = "garalane:vehicles-changed";

export const latestYear = () => new Date().getFullYear() + 1;

function isVehicle(value: unknown): value is Vehicle {
  if (!value || typeof value !== "object") return false;
  const { id, make, model, year, mileage, fuel, engine, serviceHistory, expenses, reminders, documents } = value as Partial<Vehicle>;
  return (
    typeof id === "string" && id.length > 0 &&
    typeof make === "string" && make.trim().length > 0 && make.length <= 60 &&
    typeof model === "string" && model.trim().length > 0 && model.length <= 80 &&
    typeof year === "number" && Number.isInteger(year) && year >= 1886 &&
    (fuel === undefined || isFuelType(fuel)) &&
    (engine === undefined || (typeof engine === "string" && engine.trim().length > 0 && engine.length <= 160)) &&
    (serviceHistory === undefined || (Array.isArray(serviceHistory) && serviceHistory.every(isServiceRecord) &&
      new Set(serviceHistory.map(({ id }) => id)).size === serviceHistory.length)) &&
    (expenses === undefined || (Array.isArray(expenses) && expenses.every(isExpenseRecord) &&
      new Set(expenses.map(({ id }) => id)).size === expenses.length)) &&
    (reminders === undefined || (Array.isArray(reminders) && reminders.every(isMaintenanceReminder) &&
      new Set(reminders.map(({ id }) => id)).size === reminders.length)) &&
    (documents === undefined || (Array.isArray(documents) && documents.every(isVehicleDocument) &&
      new Set(documents.map(({ id }) => id)).size === documents.length)) &&
    (mileage === null || (typeof mileage === "number" && Number.isSafeInteger(mileage) && mileage >= 0))
  );
}

export function parseVehicles(serialized: string): Vehicle[] {
  return validateVehicles(JSON.parse(serialized));
}

export function validateVehicles(vehicles: unknown): Vehicle[] {
  if (!Array.isArray(vehicles) || !vehicles.every(isVehicle) ||
      new Set(vehicles.map((vehicle) => vehicle.id)).size !== vehicles.length) {
    throw new Error("Invalid garage data");
  }
  return vehicles;
}

export function getVehicleSnapshot() {
  try {
    return localStorage.getItem(key) ?? "[]";
  } catch {
    return null;
  }
}

export function subscribeToVehicles(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) listener();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, listener);
  };
}

export async function updateVehicles(update: (vehicles: Vehicle[]) => Vehicle[] | null) {
  const write = () => {
    const current = parseVehicles(localStorage.getItem(key) ?? "[]");
    const next = update(current);
    if (!next) return false;
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(changeEvent));
    return true;
  };

  return navigator.locks ? navigator.locks.request(key, write) : write();
}

export function recordedMileage(vehicle: Vehicle) {
  let highest = vehicle.mileage;
  for (const record of [...(vehicle.serviceHistory ?? []), ...(vehicle.expenses ?? [])]) {
    if (record.mileage !== undefined) highest = Math.max(highest ?? 0, record.mileage);
  }
  return highest;
}
