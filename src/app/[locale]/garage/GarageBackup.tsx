"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";

import type { Locale } from "@/i18n/config";
import { garageBackupText } from "@/i18n/garage-backup";

import GarageIcon from "./GarageIcon";
import { createBackup, mergeBackup, readBackup } from "./garage-backup";
import styles from "./garage.module.css";
import { localDate } from "./service-record";
import { getVehicleSnapshot, parseVehicles, updateVehicles } from "./vehicle-storage";

export default function GarageBackup({
  locale, hasVehicles, disabled,
}: {
  locale: Locale;
  hasVehicles: boolean;
  disabled: boolean;
}) {
  const t = garageBackupText[locale];
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function download() {
    setError("");
    setMessage("");
    try {
      const raw = getVehicleSnapshot();
      if (raw === null) throw new Error("Storage unavailable");
      const content = createBackup(parseVehicles(raw));
      const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "garalane-garage-" + localDate() + ".json";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(t.exportError);
    }
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || pending || disabled) return;

    setPending(true);
    setError("");
    setMessage("");
    try {
      let incoming;
      try {
        incoming = readBackup(await file.text());
      } catch {
        setError(t.invalid);
        return;
      }

      await updateVehicles((current) => mergeBackup(current, incoming));
      setMessage(t.imported);
    } catch {
      setError(t.importError);
    } finally {
      setPending(false);
    }
  }

  return (
    <details className={styles.backup}>
      <summary><GarageIcon name="archive" />{t.title}<GarageIcon name="chevron" /></summary>
      <p id={id}>{t.description}</p>
      <div className={styles.actions} aria-busy={pending}>
        <button type="button" className={styles.secondary} disabled={disabled || pending || !hasVehicles} onClick={download}>{t.export}</button>
        <button type="button" className={styles.secondary} disabled={disabled || pending} aria-describedby={id}
          onClick={() => picker.current?.click()}>{pending ? t.importing : t.import}</button>
        <input ref={picker} type="file" accept=".json,application/json" hidden onChange={importFile} />
      </div>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </details>
  );
}
