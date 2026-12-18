import type { Locale } from "./config";

const bg = {
  garage: {
    myVehicle: "МОЯТ АВТОМОБИЛ",
    diesel: "дизел",
    automatic: "Автоматик",
    active: "Активен",
    mileage: "ПРОБЕГ",
    kilometers: "км",
    digitalGarage: "Дигитален гараж",
    expenses: "Разходи",
    history: "Сервизна история",
    expensesMonth: "Разходи за ноември",
    exampleData: "Примерни данни",
    fuel: "Гориво",
    service: "Обслужване",
    other: "Други",
    oil: "Масло и филтри",
    brakes: "Предни спирачни накладки",
    inspection: "Годишен технически преглед",
    sep: "12 сеп 2026",
    jun: "04 юни 2026",
    mar: "18 мар 2026",
    historyNote: "Примерни данни за представяне на функцията.",
    openTab: "Преглед на гаража",
  },
  metadata: {
    title: "GARALANE — Всичко за автомобила ти",
    description:
      "Следи разходи, ремонти, документи и предстоящи обслужвания в личния си гараж. Подготвяме и каталог на автомобилни услуги.",
  },
};

export type Dictionary = typeof bg;

const en: Dictionary = {
  garage: {
    myVehicle: "MY VEHICLE",
    diesel: "diesel",
    automatic: "Automatic",
    active: "Active",
    mileage: "MILEAGE",
    kilometers: "km",
    digitalGarage: "Digital garage",
    expenses: "Expenses",
    history: "Service history",
    expensesMonth: "Expenses in November",
    exampleData: "Sample data",
    fuel: "Fuel",
    service: "Maintenance",
    other: "Other",
    oil: "Oil and filters",
    brakes: "Front brake pads",
    inspection: "Annual vehicle inspection",
    sep: "12 Sep 2026",
    jun: "04 Jun 2026",
    mar: "18 Mar 2026",
    historyNote: "Sample records used to demonstrate this feature.",
    openTab: "Garage overview",
  },
  metadata: {
    title: "GARALANE — Everything about your car",
    description:
      "Track vehicle expenses, service history, documents and maintenance reminders in your digital garage. A directory of automotive services is in development.",
  },
};

const dictionaries: Record<Locale, Dictionary> = { bg, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
