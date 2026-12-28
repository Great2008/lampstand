export type AskLampRole = "user" | "assistant";
export type AskLampMessage = {
  id: string;
  role: AskLampRole;
  text: string;
  createdAt: number;
  passages?: { reference: string; text: string }[];
  dictionary?: { term: string; definition: string };
  hymns?: { number: number; title: string }[];
  action?: { label: string; screen: string; book?: number; chapter?: number; verse?: number };
  needsConnection?: boolean;
};

const DB_NAME = "lampstand-ask-lamp";
const STORE = "messages";
const FALLBACK_KEY = "askLampHistory";
const MAX_MESSAGES = 250;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local history"));
  });
}

export async function loadAskLampHistory(): Promise<AskLampMessage[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<AskLampMessage[]>((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      request.onsuccess = () => resolve((request.result as AskLampMessage[]).sort((a, b) => a.createdAt - b.createdAt));
      request.onerror = () => reject(request.error);
    });
    db.close();
    return rows.slice(-MAX_MESSAGES);
  } catch {
    try { return (JSON.parse(localStorage.getItem(FALLBACK_KEY) || "[]") as AskLampMessage[]).slice(-MAX_MESSAGES); }
    catch { return []; }
  }
}

export async function saveAskLampMessage(message: AskLampMessage): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(message);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    const all = await loadAskLampHistory();
    if (all.length > MAX_MESSAGES) {
      const remove = all.slice(0, all.length - MAX_MESSAGES);
      const cleanup = await openDb();
      await new Promise<void>((resolve) => {
        const tx = cleanup.transaction(STORE, "readwrite");
        remove.forEach((item) => tx.objectStore(STORE).delete(item.id));
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      cleanup.close();
    }
  } catch {
    const all = await loadAskLampHistory();
    localStorage.setItem(FALLBACK_KEY, JSON.stringify([...all, message].slice(-MAX_MESSAGES)));
  }
}

export async function clearAskLampHistory(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch { /* local fallback below */ }
  localStorage.removeItem(FALLBACK_KEY);
}
