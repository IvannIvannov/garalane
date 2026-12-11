import { validateVehicles, type Vehicle } from "./vehicle-storage";

const format = "garalane-garage";
const version = 1;

export function createBackup(vehicles: Vehicle[]) {
  return JSON.stringify({ format, version, exportedAt: new Date().toISOString(), vehicles }, null, 2);
}

export function readBackup(source: string) {
  const data: unknown = JSON.parse(source.replace(/^\uFEFF/, ""));
  if (!data || typeof data !== "object" || !("format" in data) ||
      !("version" in data) || !("vehicles" in data) ||
      data.format !== format || data.version !== version) {
    throw new Error("Unsupported garage backup");
  }
  return validateVehicles(data.vehicles);
}

function mergeById<T extends { id: string }>(current?: T[], incoming?: T[]) {
  const known = new Set(current?.map(({ id }) => id));
  const additions = incoming?.filter(({ id }) => !known.has(id));
  return additions?.length ? [...(current ?? []), ...additions] : current;
}

export function mergeBackup(current: Vehicle[], incoming: Vehicle[]) {
  const imported = new Map(incoming.map((vehicle) => [vehicle.id, vehicle]));
  const updated = current.map((vehicle) => {
    const backup = imported.get(vehicle.id);
    if (!backup) return vehicle;

    imported.delete(vehicle.id);
    const serviceHistory = mergeById(vehicle.serviceHistory, backup.serviceHistory);
    const expenses = mergeById(vehicle.expenses, backup.expenses);
    const reminders = mergeById(vehicle.reminders, backup.reminders);
    const documents = mergeById(vehicle.documents, backup.documents);
    return {
      ...vehicle,
      ...(serviceHistory && { serviceHistory }),
      ...(expenses && { expenses }),
      ...(reminders && { reminders }),
      ...(documents && { documents }),
    };
  });

  return [...updated, ...imported.values()];
}
