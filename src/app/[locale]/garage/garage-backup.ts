import {
  attachmentName,
  deleteAttachments,
  downloadLocalFile,
  maxAttachmentBytes,
  readAllAttachments,
  restoreMissingAttachments,
  validateAttachment,
  type DocumentAttachment,
} from "./document-attachments";
import { notifyVehiclesChanged, validateVehicles, withVehicleStorage, type Vehicle } from "./vehicle-storage";

import { localDate } from "./service-record";

const format = "garalane-garage";

function documentLocations(vehicles: Vehicle[]) {
  return new Map(vehicles.map(({ id, documents }) => [id, new Set(documents?.map((document) => document.id))]));
}

function base64(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",", 2)[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function exportGarage() {
  const { vehicles, attachments } = await withVehicleStorage(async (vehicles) => {
    const locations = documentLocations(vehicles);
    const files = vehicles.some((vehicle) => vehicle.documents?.length) ? await readAllAttachments() : [];
    return { vehicles, attachments: files.filter(({ vehicleId, documentId }) => locations.get(vehicleId)?.has(documentId)) };
  });

  const metadata = { format, version: attachments.length ? 2 : 1, exportedAt: new Date().toISOString(), vehicles };
  const mime = { type: "application/json" };
  if (!attachments.length) return new Blob([JSON.stringify(metadata, null, 2)], mime);

  const parts: BlobPart[] = [JSON.stringify(metadata).slice(0, -1), ',"attachments":['];
  for (const { file, ...attachment } of attachments) {
    if (parts.length > 2) parts.push(",");
    parts.push(JSON.stringify({ ...attachment, data: await base64(file) }));
  }
  parts.push("]}");
  return new Blob(parts, mime);
}

export async function downloadGarageBackup() {
  downloadLocalFile(await exportGarage(), "garalane-garage-" + localDate() + ".json");
}

export async function readBackup(source: string) {
  const data: unknown = JSON.parse(source.replace(/^\uFEFF/, ""));
  if (!data || typeof data !== "object" || !("format" in data) ||
      !("version" in data) || !("vehicles" in data) ||
      data.format !== format || (data.version !== 1 && data.version !== 2)) {
    throw new Error("Unsupported garage backup");
  }
  const vehicles = validateVehicles(data.vehicles);
  const attachments: DocumentAttachment[] = [];
  if (data.version === 1) return { vehicles, attachments };
  if (!("attachments" in data) || !Array.isArray(data.attachments)) throw new Error("Missing attachments");
  const locations = documentLocations(vehicles);
  const identities = new Set<string>();

  for (const candidate of data.attachments as unknown[]) {
    if (!candidate || typeof candidate !== "object") throw new Error("Invalid attachment");
    const { vehicleId, documentId, id, name, data: encoded } = candidate as Record<string, unknown>;
    if (typeof vehicleId !== "string" || typeof documentId !== "string" ||
        typeof id !== "string" || !id || id.length > 255 || typeof name !== "string" || !name.trim() ||
        typeof encoded !== "string" || encoded.length > Math.ceil(maxAttachmentBytes / 3) * 4 ||
        !locations.get(vehicleId)?.has(documentId)) throw new Error("Invalid attachment");

    const key = JSON.stringify([vehicleId, documentId, id]);
    if (identities.has(key)) throw new Error("Duplicate attachment");
    identities.add(key);
    const decoded = atob(encoded);
    const bytes = new Uint8Array(decoded.length);
    for (let index = 0; index < decoded.length; index++) bytes[index] = decoded.charCodeAt(index);
    const file = await validateAttachment(new Blob([bytes]));
    attachments.push({ vehicleId, documentId, id, name: attachmentName(name, file.type), file });
  }
  return { vehicles, attachments };
}

export async function restoreGarage(backup: Awaited<ReturnType<typeof readBackup>>) {
  return withVehicleStorage(async (current, save) => {
    const merged = mergeBackup(current, backup.vehicles);
    const additions = backup.attachments.length
      ? (await restoreMissingAttachments(backup.attachments)).filter((item) => item !== null)
      : [];

    try {
      save(merged);
    } catch (error) {
      await deleteAttachments(additions);
      throw error;
    }
    notifyVehiclesChanged();
  });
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
