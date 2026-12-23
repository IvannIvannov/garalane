"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import type { Locale } from "@/i18n/config";
import { documentText } from "@/i18n/vehicle-documents";
import { vehicleText } from "@/i18n/vehicles";

import {
  attachmentAccept,
  attachmentName,
  deleteAttachments,
  downloadLocalFile,
  InvalidAttachment,
  photoAccept,
  readDocumentAttachments,
  validateAttachment,
  writeDocumentAttachments,
  type DocumentAttachment,
} from "./document-attachments";
import GarageDialog from "./GarageDialog";
import GarageIcon from "./GarageIcon";
import garage from "./garage.module.css";
import styles from "./document-attachments.module.css";
import type { VehicleDocument } from "./vehicle-document";
import { withVehicleStorage, type Vehicle } from "./vehicle-storage";

function FilePreview({ attachment, locale, onClose }: {
  attachment: DocumentAttachment;
  locale: Locale;
  onClose: () => void;
}) {
  const t = documentText[locale].files;
  const image = useRef<HTMLImageElement>(null);
  const pdfFrame = useRef<HTMLIFrameElement>(null);
  const pdfLink = useRef<HTMLAnchorElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const pdf = attachment.file.type === "application/pdf";
  const canEmbed = typeof navigator === "undefined" || navigator.pdfViewerEnabled !== false;

  useEffect(() => {
    const url = URL.createObjectURL(attachment.file);
    if (image.current) image.current.src = url;
    if (pdfFrame.current) pdfFrame.current.src = url;
    if (pdfLink.current) pdfLink.current.href = url;
    return () => URL.revokeObjectURL(url);
  }, [attachment.file]);

  return (
    <div className={styles.viewer}>
      <GarageDialog title={attachment.name} pending={false} onClose={onClose}>
        <div className={styles.viewerBody}>
          <div className={styles.viewerActions}>
            <button type="button" className={garage.secondary} onClick={onClose}>{t.close}</button>
            {pdf && <a className={garage.secondary} ref={pdfLink} target="_blank" rel="noopener noreferrer">{t.openPdf}</a>}
            <button type="button" className={garage.primary} onClick={() => downloadLocalFile(attachment.file, attachment.name)}>{t.download}</button>
          </div>
          {pdf && canEmbed ? (
            <iframe ref={pdfFrame} className={styles.pdf} title={attachment.name} />
          ) : unavailable || pdf ? (
            <p className={styles.previewMessage} role="status">{t.previewUnavailable}</p>
          ) : (
            // This local object URL never goes through the Next.js image optimizer.
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.image} ref={image} alt={attachment.name} onError={() => setUnavailable(true)} />
          )}
        </div>
      </GarageDialog>
    </div>
  );
}

export default function DocumentAttachments({ vehicleId, document, locale, onClose }: {
  vehicleId: string;
  document: VehicleDocument;
  locale: Locale;
  onClose: () => void;
}) {
  const t = documentText[locale].files;
  const common = vehicleText[locale];
  const [items, setItems] = useState<DocumentAttachment[] | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState<DocumentAttachment | null>(null);
  const [removing, setRemoving] = useState<DocumentAttachment | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const replacement = useRef<HTMLInputElement>(null);
  const replacingId = useRef<string | null>(null);
  const primaryAction = useRef<HTMLButtonElement>(null);
  const documentId = document.id;
  const formatSize = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const blocked = pending || items === null;

  useEffect(() => {
    let current = true;
    readDocumentAttachments({ vehicleId, documentId }).then((attachments) => {
      if (current) setItems(attachments);
    }).catch(() => {
      if (current) setError(t.unavailable);
    });
    return () => { current = false; };
  }, [vehicleId, documentId, t.unavailable]);

  async function changeFiles(update: (location: { vehicleId: string; documentId: string }) => Promise<unknown>) {
    if (blocked) return false;
    setError("");
    setPending(true);
    try {
      await withVehicleStorage(async (vehicles: Vehicle[]) => {
        if (!vehicles.some((vehicle) => vehicle.id === vehicleId &&
          vehicle.documents?.some((entry) => entry.id === documentId))) throw new Error("Missing document");
        const location = { vehicleId, documentId };
        await update(location);
        setItems(await readDocumentAttachments(location));
      });
      return true;
    } catch (problem) {
      setError(problem instanceof InvalidAttachment
        ? problem.reason === "size" ? t.invalidSize : t.invalidType
        : t.saveError);
      return false;
    } finally {
      setPending(false);
    }
  }

  async function attach(event: ChangeEvent<HTMLInputElement>, photoOnly: boolean, replacedId: string | null = null) {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!selected.length) return;
    await changeFiles(async (location) => {
      if (replacedId && !(await readDocumentAttachments(location)).some(({ id }) => id === replacedId)) {
        throw new Error("Missing attachment");
      }
      const attachments = await Promise.all(selected.map(async (selectedFile) => {
        const file = await validateAttachment(selectedFile, photoOnly);
        return {
          ...location,
          id: replacedId ?? crypto.randomUUID(),
          name: attachmentName(selectedFile.name, file.type),
          file,
        };
      }));
      await writeDocumentAttachments(attachments);
    });
  }

  function replace(attachment: DocumentAttachment) {
    replacingId.current = attachment.id;
    replacement.current?.click();
  }

  async function remove(attachment: DocumentAttachment) {
    if (await changeFiles(() => deleteAttachments([attachment]))) {
      setRemoving(null);
      requestAnimationFrame(() => primaryAction.current?.focus());
    }
  }

  return (
    <>
      <GarageDialog title={t.title + " · " + document.title} pending={false} onClose={() => {
        if (!pending) onClose();
      }}>
        <div className={styles.manager}>
          <p>{t.local}</p>
          <div className={styles.pickers}>
            <button type="button" className={garage.primary} disabled={blocked}
              onClick={() => camera.current?.click()}><GarageIcon name="plus" />{t.camera}</button>
            <button type="button" ref={primaryAction} className={garage.secondary} disabled={blocked}
              onClick={() => picker.current?.click()}>{t.pick}</button>
            <input ref={camera} aria-label={t.camera} type="file" accept={photoAccept} capture="environment" hidden
              onChange={(event) => void attach(event, true)} />
            <input ref={picker} aria-label={t.pick} type="file" accept={attachmentAccept} multiple hidden
              onChange={(event) => void attach(event, false)} />
            <input ref={replacement} aria-label={t.replace} type="file" accept={attachmentAccept} hidden
              onChange={(event) => void attach(event, false, replacingId.current)} />
          </div>
          <p className={styles.formats}>{t.formats}</p>
          {pending && !removing && <p role="status">{t.saving}</p>}
          {items === null && !error && <p role="status">{t.loading}</p>}
          {error && !removing && <p className={garage.error} role="alert">{error}</p>}
          {items?.length === 0 && <p className={styles.empty}>{t.empty}</p>}
          {!!items?.length && (
            <ul className={styles.files}>
              {items.map((attachment) => (
                <li key={attachment.id}>
                  <div className={styles.fileDetails}>
                    <span className={styles.fileIcon}><GarageIcon name="documents" /></span>
                    <span>
                      <strong>{attachment.name}</strong>
                      <small>{formatSize.format(attachment.file.size / 1024)} KB</small>
                    </span>
                  </div>
                  <div className={styles.fileActions}>
                    <button type="button" className={garage.secondary} aria-label={t.preview + " — " + attachment.name}
                      disabled={pending} onClick={() => setPreview(attachment)}>{t.preview}</button>
                    <button type="button" className={garage.secondary} aria-label={t.download + " — " + attachment.name}
                      disabled={pending} onClick={() => downloadLocalFile(attachment.file, attachment.name)}>{t.download}</button>
                    <button type="button" className={garage.secondary} aria-label={t.replace + " — " + attachment.name}
                      disabled={pending} onClick={() => replace(attachment)}>{t.replace}</button>
                    <button type="button" className={styles.delete} aria-label={t.remove + " — " + attachment.name}
                      disabled={pending} onClick={() => { setError(""); setRemoving(attachment); }}>{t.remove}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.managerFooter}>
            <button type="button" className={garage.secondary} disabled={pending} onClick={onClose}>{t.close}</button>
          </div>
        </div>
      </GarageDialog>
      {preview && <FilePreview attachment={preview} locale={locale} onClose={() => setPreview(null)} />}
      {removing && (
        <GarageDialog title={t.remove} compact pending={false} onClose={() => { if (!pending) setRemoving(null); }}>
          <div className={garage.editor}>
            <p>{t.confirm.replace("{file}", () => removing.name)}</p>
            {pending && <p role="status">{t.saving}</p>}
            {error && <p className={garage.error} role="alert">{error}</p>}
            <div className={garage.actions}>
              <button type="button" className={garage.secondary} disabled={pending} onClick={() => setRemoving(null)}>{common.cancel}</button>
              <button type="button" className={garage.danger} disabled={pending} onClick={() => void remove(removing)}>{t.remove}</button>
            </div>
          </div>
        </GarageDialog>
      )}
    </>
  );
}
