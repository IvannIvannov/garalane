import { isCalendarDate } from "./service-record";

export type VehicleDocument = {
  id: string;
  title: string;
  reference: string;
  expiresOn: string | null;
  note: string;
};

export function isVehicleDocument(value: unknown): value is VehicleDocument {
  if (!value || typeof value !== "object") return false;
  const { id, title, reference, expiresOn, note } = value as Partial<VehicleDocument>;

  return typeof id === "string" && id.length > 0 &&
    typeof title === "string" && title.trim().length > 0 && title.length <= 120 &&
    typeof reference === "string" && reference.length <= 100 &&
    (expiresOn === null || isCalendarDate(expiresOn)) &&
    typeof note === "string" && note.length <= 1000;
}

export function documentStatus(expiresOn: string | null, today: string) {
  if (expiresOn === null) return "noExpiry";
  const days = (Date.parse(expiresOn) - Date.parse(today)) / 86_400_000;
  if (days < 0) return "expired";
  if (days <= 30) return "expiring";
  return "valid";
}
