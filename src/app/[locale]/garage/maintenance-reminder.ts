import { isCalendarDate } from "./service-record";

export type MaintenanceReminder = {
  id: string;
  title: string;
  dueDate: string | null;
  dueMileage: number | null;
  completed: boolean;
};

export function isMaintenanceReminder(value: unknown): value is MaintenanceReminder {
  if (!value || typeof value !== "object") return false;
  const { id, title, dueDate, dueMileage, completed } = value as Partial<MaintenanceReminder>;

  return typeof id === "string" && id.length > 0 &&
    typeof title === "string" && title.trim().length > 0 && title.length <= 120 &&
    (dueDate === null || isCalendarDate(dueDate)) &&
    (dueMileage === null || (typeof dueMileage === "number" && Number.isSafeInteger(dueMileage) && dueMileage >= 0)) &&
    (dueDate !== null || dueMileage !== null) && typeof completed === "boolean";
}

export function reminderStatus(reminder: MaintenanceReminder, today: string, mileage: number | null) {
  if (reminder.completed) return "completed";
  const { dueDate, dueMileage } = reminder;
  if ((dueDate !== null && dueDate < today) ||
      (dueMileage !== null && mileage !== null && dueMileage < mileage)) return "overdue";
  if (dueDate === today || (dueMileage !== null && dueMileage === mileage)) return "due";
  if (dueDate === null && mileage === null) return "unknownMileage";
  return "upcoming";
}
