"use client";

import { useState, type FormEvent } from "react";

import type { Locale } from "@/i18n/config";
import { fuelText } from "@/i18n/fuel-tracker";
import { serviceHistoryText } from "@/i18n/service-history";
import { expenseText } from "@/i18n/vehicle-expenses";
import { vehicleText } from "@/i18n/vehicles";

import { isExpenseRecord, type ExpenseRecord } from "./expense-record";
import { fuelPriceMillis, fuelTotalCents, parseFuelDecimal } from "./fuel-calculations";
import GarageDate from "./GarageDate";
import GarageDialog from "./GarageDialog";
import GarageDropdown from "./GarageDropdown";
import styles from "./garage.module.css";
import { parseServiceAmount } from "./service-record";
import { updateVehicles } from "./vehicle-storage";

export default function ExpenseEditor({ locale, vehicleId, existing, fuelOnly, onSaved, onClose }: {
  locale: Locale;
  vehicleId: string;
  existing: ExpenseRecord | null;
  fuelOnly?: boolean;
  onSaved: (expense: ExpenseRecord) => void;
  onClose: () => void;
}) {
  const t = expenseText[locale];
  const fuel = fuelText[locale];
  const fields = serviceHistoryText[locale];
  const common = vehicleText[locale];
  const savedFuel = existing?.category === "fuel" ? existing : null;
  const [category, setCategory] = useState(existing?.category ?? "fuel");
  const [quantity, setQuantity] = useState(savedFuel?.quantityMl === undefined ? "" : String(savedFuel.quantityMl / 1000));
  const [price, setPrice] = useState(savedFuel?.priceMillis === undefined ? "" : String(savedFuel.priceMillis / 1000));
  const [amount, setAmount] = useState(existing ? (existing.amountCents / 100).toFixed(2) : "");
  const [basis, setBasis] = useState<"price" | "amount" | null>(null);
  const [tank, setTank] = useState(savedFuel?.fullTank === undefined ? "" : savedFuel.fullTank ? "full" : "partial");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const isFuel = category === "fuel";
  const quantityMl = quantity.trim() ? parseFuelDecimal(quantity.trim()) : undefined;
  const calculatedAmount = isFuel && basis === "price" && quantityMl !== undefined && price.trim() !== "";
  const calculatedPrice = isFuel && basis === "amount" && quantityMl !== undefined;
  const nextAmount = calculatedAmount ? fuelTotalCents(quantityMl, parseFuelDecimal(price.trim())) : null;
  const nextPrice = calculatedPrice ? fuelPriceMillis(quantityMl, parseServiceAmount(amount.trim())) : null;
  const visibleAmount = calculatedAmount ? (nextAmount === null ? "" : (nextAmount / 100).toFixed(2)) : amount;
  const visiblePrice = calculatedPrice ? (nextPrice === null ? "" : (nextPrice / 1000).toFixed(3)) : price;
  const title = fuelOnly ? (existing ? fuel.edit : fuel.add) : (existing ? t.edit : t.add);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const mileage = field("mileage");
    const amountCents = parseServiceAmount(visibleAmount.trim());
    const priceMillis = visiblePrice.trim()
      ? parseFuelDecimal(visiblePrice.trim())
      : quantityMl === undefined ? undefined : fuelPriceMillis(quantityMl, amountCents) ?? NaN;
    const expense = {
      id: existing?.id ?? crypto.randomUUID(),
      category,
      date: field("date"),
      kind: field("kind") || undefined,
      mileage: mileage ? Number(mileage) : undefined,
      amountCents,
      note: field("note") || undefined,
      ...(isFuel && {
        quantityMl,
        priceMillis,
        fullTank: tank === "" ? undefined : tank === "full",
      }),
    };

    if (!isExpenseRecord(expense)) {
      setError(isFuel ? fuel.invalid : t.invalid);
      return;
    }

    setPending(true);
    setError("");
    try {
      const saved = await updateVehicles((current) => {
        const car = current.find(({ id }) => id === vehicleId);
        const expenses = car?.expenses ?? [];
        if (!car || (existing && !expenses.some(({ id }) => id === expense.id))) return null;

        const updated = existing
          ? expenses.map((record) => record.id === expense.id ? expense : record)
          : [...expenses, expense];
        return current.map((entry) => entry.id === car.id ? { ...entry, expenses: updated } : entry);
      });
      if (saved) onSaved(expense);
      else setError(t.missing);
    } catch {
      setError(common.saveError);
    } finally {
      setPending(false);
    }
  }

  return (
    <GarageDialog title={title} pending={pending} onClose={onClose}>
      <form className={styles.editor} onSubmit={save} aria-label={title}>
        <div className={styles.fields}>
          {!fuelOnly && (
            <GarageDropdown label={t.category} placeholder={t.category} noResults={common.noMatches}
              value={category} disabled={pending} onChange={(value) => {
                if (value === category) return;
                setAmount(visibleAmount);
                setCategory(value === "other" ? "other" : "fuel");
                setBasis("amount");
              }}
              groups={[{ options: [{ value: "fuel", label: t.fuel }, { value: "other", label: t.other }] }]} />
          )}
          <GarageDate label={fields.date} name="date" locale={locale} defaultValue={existing?.date} required disabled={pending} />
          <label>{isFuel ? fuel.odometer : fields.mileage} · {t.optional}
            <input name="mileage" type="number" min={0} step={1} defaultValue={existing?.mileage} disabled={pending} />
          </label>
          {isFuel && (
            <>
              <label>{fuel.quantity} · {t.optional}
                <input name="quantity" inputMode="decimal" value={quantity} disabled={pending} onChange={(event) => {
                  setQuantity(event.target.value);
                  if (!basis) setBasis(price ? "price" : "amount");
                }} />
              </label>
              <label>{fuel.unitPrice} · {t.optional}
                <input name="unitPrice" inputMode="decimal" value={visiblePrice} disabled={pending} onChange={(event) => {
                  setPrice(event.target.value);
                  setBasis("price");
                }} />
              </label>
            </>
          )}
          <label>{isFuel ? fuel.cost : fields.amount}
            <input name="amount" inputMode="decimal" value={visibleAmount} required disabled={pending}
              onChange={(event) => { setAmount(event.target.value); setBasis("amount"); }} />
          </label>
          {isFuel && (
            <GarageDropdown label={fuel.tank} placeholder={fuel.notRecorded} noResults={common.noMatches}
              value={tank} disabled={pending} onChange={setTank}
              groups={[{ options: [
                { value: "", label: fuel.notRecorded }, { value: "full", label: fuel.full }, { value: "partial", label: fuel.partial },
              ] }]} />
          )}
          {isFuel && (
            <p className={styles.historyNote}><small>{fuel.calculation}</small></p>
          )}
          <label>{t.description} ({t.optional})
            <input name="kind" defaultValue={existing?.kind} maxLength={120} disabled={pending} />
          </label>
          <label className={styles.historyNote}>{fields.note}
            <textarea name="note" defaultValue={existing?.note} maxLength={1000} rows={3} disabled={pending} />
          </label>
        </div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} disabled={pending} onClick={onClose}>{common.cancel}</button>
          <button className={styles.primary} disabled={pending}>{common.save}</button>
        </div>
      </form>
    </GarageDialog>
  );
}
