export const expenseText = {
  bg: {
    annual: "Общо за годината", chart: "Избери месец за подробности",
    title: "Зареждания и разходи", add: "Добави разход", edit: "Редактирай разход",
    month: "Месец", category: "Категория", description: "Описание",
    fuel: "Зареждане", other: "Друг разход", service: "Обслужване",
    total: "Общо за месеца", empty: "Няма разходи за избрания месец.",
    optional: "по избор",
    invalid: "Въведи валидна дата и сума с до два десетични знака. Ако посочиш пробег, въведи цяло неотрицателно число.",
    missing: "Автомобилът или разходът вече липсва.",
  },
  en: {
    annual: "Annual total", chart: "Select a month for details",
    title: "Refuelling and expenses", add: "Add an expense", edit: "Edit expense",
    month: "Month", category: "Category", description: "Description",
    fuel: "Refuelling", other: "Other expense", service: "Service",
    total: "Monthly total", empty: "There are no expenses for the selected month.",
    optional: "optional",
    invalid: "Enter a valid date and amount with up to two decimal places. If provided, mileage must be a non-negative whole number.",
    missing: "The vehicle or expense no longer exists.",
  },
} as const;
