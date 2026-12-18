export function localDate() {
  const now = new Date();
  const year = String(now.getFullYear()).padStart(4, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return [year, month, day].join("-");
}

export function isCalendarDate(date: unknown): date is string {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000")) return false;
  const timestamp = Date.parse(date);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === date;
}

export type ServiceRecord = {
  id: string;
  date: string;
  kind: string;
  mileage: number;
  amountCents: number;
  note: string;
};

export type CostRecord = Pick<ServiceRecord, "id" | "date" | "amountCents"> &
  Partial<Pick<ServiceRecord, "kind" | "mileage" | "note">>;

export function isCostRecord(value: unknown): value is CostRecord {
  if (!value || typeof value !== "object") return false;
  const { id, date, kind, mileage, amountCents, note } = value as Partial<ServiceRecord>;

  return isCalendarDate(date) &&
    typeof id === "string" && id.length > 0 &&
    (kind === undefined || (typeof kind === "string" && kind.length <= 120)) &&
    (mileage === undefined || (typeof mileage === "number" && Number.isSafeInteger(mileage) && mileage >= 0)) &&
    typeof amountCents === "number" && Number.isSafeInteger(amountCents) && amountCents >= 0 &&
    (note === undefined || (typeof note === "string" && note.length <= 1000));
}

export function isServiceRecord(value: unknown): value is ServiceRecord {
  return isCostRecord(value) && !!value.kind?.trim() &&
    value.mileage !== undefined && value.note !== undefined;
}

export function parseServiceAmount(value: string) {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value)) return NaN;
  const [whole, fraction = ""] = value.split(/[.,]/);
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
