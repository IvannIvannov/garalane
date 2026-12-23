"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";

import type { Locale } from "@/i18n/config";
import { garageBackupText } from "@/i18n/garage-backup";

import GarageIcon from "./GarageIcon";
import styles from "./garage.module.css";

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

  async function download() {
    if (pending || disabled) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const { downloadGarageBackup } = await import("./garage-backup");
      await downloadGarageBackup();
    } catch {
      setError(t.exportError);
    } finally {
      setPending(false);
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
      const { readBackup, restoreGarage } = await import("./garage-backup");
      let incoming;
      try {
        incoming = await readBackup(await file.text());
      } catch {
        setError(t.invalid);
        return;
      }

      await restoreGarage(incoming);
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
          onClick={() => picker.current?.click()}>{t.import}</button>
        <input ref={picker} type="file" accept=".json,application/json" hidden onChange={importFile} />
      </div>
      {pending && <p role="status">{t.working}</p>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </details>
  );
}
