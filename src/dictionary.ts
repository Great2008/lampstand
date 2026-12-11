export type Entry = [term: string, text: string];
let cache: Promise<Entry[]> | null = null;
export const loadDictionary = () =>
  (cache ??= fetch("/dictionary.json").then((r) => r.json()).catch(() => { cache = null; return []; }));
