const storeName = "attachments";
const database = "garalane.document-files";
export const maxAttachmentBytes = 10 * 1024 * 1024;
export const photoAccept = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
export const attachmentAccept = photoAccept + ",application/pdf,.pdf";

export type DocumentLocation = { vehicleId: string; documentId: string };
export type DocumentAttachment = DocumentLocation & {
  id: string;
  name: string;
  file: Blob;
};

export class InvalidAttachment extends Error {
  constructor(public readonly reason: "type" | "size") {
    super("Invalid attachment " + reason);
  }
}

function fileKey({ vehicleId, documentId, id }: DocumentAttachment): [string, string, string] {
  return [vehicleId, documentId, id];
}

function documentKey({ vehicleId, documentId }: DocumentLocation): [string, string] {
  return [vehicleId, documentId];
}

function detectedType(bytes: Uint8Array) {
  const startsWith = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  const characters = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (characters(0, 4) === "RIFF" && characters(8, 12) === "WEBP") return "image/webp";
  if (characters(0, 5) === "%PDF-") return "application/pdf";
  if (characters(4, 8) === "ftyp") {
    const brands = [characters(8, 12)];
    // The four bytes after the major brand contain a version, followed by compatible brands.
    const boxSize = new DataView(bytes.buffer).getUint32(0);
    for (let index = 16; index + 4 <= Math.min(boxSize, bytes.length); index += 4) {
      brands.push(characters(index, index + 4));
    }
    if (brands.some((brand) => ["heic", "heix", "hevc", "hevx"].includes(brand))) return "image/heic";
    if (brands.some((brand) => ["mif1", "msf1"].includes(brand))) return "image/heif";
  }
  return null;
}

export async function validateAttachment(file: Blob, photoOnly = false) {
  if (file.size === 0 || file.size > maxAttachmentBytes) throw new InvalidAttachment("size");
  const type = detectedType(new Uint8Array(await file.slice(0, 64).arrayBuffer()));
  if (!type || (photoOnly && type === "application/pdf")) throw new InvalidAttachment("type");
  return file.slice(0, file.size, type);
}

const fileExtensions: Record<string, readonly string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/heic": [".heic"],
  "image/heif": [".heif"],
  "application/pdf": [".pdf"],
};

export function attachmentName(name: string, type: string) {
  const cleaned = name.replace(/[\u0000-\u001f\u007f/\\]/g, "_").trim();
  const extensions = fileExtensions[type];
  if (!extensions) throw new InvalidAttachment("type");
  const lower = cleaned.toLowerCase();
  const matched = extensions.find((extension) => lower.endsWith(extension));
  const ending = matched ?? extensions[0];
  const stem = matched ? cleaned.slice(0, -matched.length) : cleaned.replace(/\.[^.]*$/, "");
  return (stem.slice(0, 255 - ending.length).trim() || "document") + ending;
}

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => T | Promise<T>,
): Promise<T> {
  const request = indexedDB.open(database, 1);
  request.onupgradeneeded = () => {
    const store = request.result.createObjectStore(storeName, { keyPath: ["vehicleId", "documentId", "id"] });
    store.createIndex("document", ["vehicleId", "documentId"]);
  };
  const db = await requestResult(request);
  try {
    const tx = db.transaction(storeName, mode);
    const completion = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error("Attachment transaction aborted"));
    });
    try {
      const [result] = await Promise.all([work(tx.objectStore(storeName)), completion]);
      return result;
    } catch (error) {
      try { tx.abort(); } catch { /* The browser may have already aborted the transaction. */ }
      await completion.catch(() => undefined);
      throw error;
    }
  } finally {
    db.close();
  }
}

export function readDocumentAttachments(location: DocumentLocation) {
  return transaction("readonly", (store) =>
    requestResult<DocumentAttachment[]>(store.index("document").getAll(documentKey(location))));
}

export function readAllAttachments() {
  if (!window.indexedDB) return Promise.resolve([]);
  return transaction("readonly", (store) => requestResult<DocumentAttachment[]>(store.getAll()));
}

export function writeDocumentAttachments(attachments: DocumentAttachment[]) {
  return transaction("readwrite", (store) =>
    Promise.all(attachments.map((attachment) => requestResult(store.put(attachment)))));
}

export function restoreMissingAttachments(attachments: DocumentAttachment[]) {
  return transaction("readwrite", (store) => Promise.all(attachments.map(async (attachment) => {
    const existing = await requestResult(store.getKey(fileKey(attachment)));
    if (existing !== undefined) return null;
    await requestResult(store.add(attachment));
    return attachment;
  })));
}

export function deleteAttachments(attachments: DocumentAttachment[]) {
  if (!attachments.length) return Promise.resolve();
  return transaction("readwrite", (store) => {
    return Promise.all(attachments.map((attachment) => requestResult(store.delete(fileKey(attachment)))));
  });
}

export function deleteDocumentAttachments(locations: DocumentLocation[]) {
  if (!locations.length || !window.indexedDB) return Promise.resolve();
  return transaction("readwrite", (store) => Promise.all(locations.map(async (location) => {
    const keys = await requestResult(store.index("document").getAllKeys(documentKey(location)));
    await Promise.all(keys.map((key) => requestResult(store.delete(key))));
  })));
}

export function downloadLocalFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to consume the URL, including on mobile Safari.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
