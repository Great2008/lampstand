import { useEffect, useState } from "react";

export type Bible = string[][][];
export type Mark = { hl?: boolean; mark?: boolean; note?: string };
export type Marks = Record<string, Mark>; // key: book.chapter.verse
export type GoTo = (book: number, chapter: number, verse?: number) => void;

export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try { return JSON.parse(localStorage.getItem(key)!) ?? initial; } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue] as const;
}
