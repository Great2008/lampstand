// Collects errors on the phone so they can be sent together when the user taps Submit
export type BugEntry = { t: string; kind: string; msg: string; stack?: string; n: number };

const KEY = "bugLog";
const MAX = 50;
let entries: BugEntry[] = (() => { try { return JSON.parse(localStorage.getItem(KEY)!) ?? []; } catch { return []; } })();
const listeners = new Set<() => void>();

const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(entries)); } catch { /* storage full */ }
  listeners.forEach((l) => l());
};

const text = (v: unknown): string => {
  if (v instanceof Error) return v.message;
  if (typeof v === "string") return v;
  try { return JSON.stringify(v) ?? String(v); } catch { return String(v); }
};

export function logError(kind: string, err: unknown, extra?: string) {
  const msg = (text(err) + (extra ? ` ${extra}` : "")).slice(0, 300);
  if (!msg) return;
  const last = entries[entries.length - 1];
  if (last && last.kind === kind && last.msg === msg) { last.n++; last.t = new Date().toISOString(); }
  else {
    entries.push({ t: new Date().toISOString(), kind, msg, stack: err instanceof Error ? err.stack?.slice(0, 600) : undefined, n: 1 });
    if (entries.length > MAX) entries = entries.slice(-MAX);
  }
  save();
}

export const getLog = () => entries;
export const clearLog = () => { entries = []; save(); };
export const subscribeLog = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

let installed = false;
export function installBugLog() {
  if (installed) return;
  installed = true;
  window.addEventListener("error", (e) => logError("error", e.error ?? e.message, e.filename ? `(${e.filename.split("/").pop()}:${e.lineno})` : ""));
  window.addEventListener("unhandledrejection", (e) => logError("promise", e.reason));
  const original = console.error;
  console.error = (...args: unknown[]) => {
    original.apply(console, args);
    try { logError("console", args.map(text).join(" ")); } catch { /* never break the app */ }
  };
}
