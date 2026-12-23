"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

import styles from "./garage.module.css";

export default function GarageDialog({ title, children, pending, onClose, compact }: {
  title: string;
  children: ReactNode;
  pending: boolean;
  onClose: () => void;
  compact?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      data-compact={compact || undefined}
      aria-labelledby={titleId}
      aria-busy={pending}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <div className={styles.dialogHeading}><h2 id={titleId}>{title}</h2></div>
      {children}
    </dialog>
  );
}
