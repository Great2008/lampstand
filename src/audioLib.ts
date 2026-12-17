import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";

const BASE = "https://github.com/Great2008/lampstand-audio/releases/download";
export type Entry = { chapter: number; file: string; seconds: number; bytes: number; starts: number[] };

const tag = (b: number) => `book-${String(b).padStart(2, "0")}`;
export const remoteUrl = (b: number, file: string) => `${BASE}/${tag(b)}/${file}`;
const localPath = (b: number, c: number) => `audio/${b}/${c}.mp3`;

// Which chapters of a book have recordings. Saved on the phone so it works offline.
const cache = new Map<number, Promise<Entry[]>>();
export function getManifest(b: number): Promise<Entry[]> {
  if (!cache.has(b)) {
    cache.set(b, (async () => {
      try {
        const r = await CapacitorHttp.get({ url: remoteUrl(b, "manifest.json"), responseType: "json" });
        const data = typeof r.data === "string" ? JSON.parse(r.data) : r.data;
        if (r.status === 200 && Array.isArray(data?.chapters)) {
          localStorage.setItem(`am${b}`, JSON.stringify(data.chapters));
          return data.chapters as Entry[];
        }
      } catch { /* offline or no audio for this book */ }
      try { return (JSON.parse(localStorage.getItem(`am${b}`)!) ?? []) as Entry[]; } catch { return []; }
    })().then((list) => { if (!list.length) cache.delete(b); return list; }));
  }
  return cache.get(b)!;
}

export async function localSrc(b: number, c: number) {
  const r = await Filesystem.getUri({ path: localPath(b, c), directory: Directory.Data });
  return Capacitor.convertFileSrc(r.uri);
}

// Saves a whole book, three chapters at a time
export async function downloadBook(b: number, entries: Entry[], onChapter: (chapter: number) => void) {
  let next = 0;
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (next < entries.length) {
      const e = entries[next++];
      await Filesystem.downloadFile({ url: remoteUrl(b, e.file), path: localPath(b, e.chapter), directory: Directory.Data, recursive: true });
      onChapter(e.chapter);
    }
  }));
}

export const removeBook = (b: number) =>
  Filesystem.rmdir({ path: `audio/${b}`, directory: Directory.Data, recursive: true }).catch(() => {});
