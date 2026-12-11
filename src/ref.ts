import { BOOKS } from "./books";
import type { Bible } from "./store";

// "John 15:12" -> [book, chapter, verse]
export function parseRef(bible: Bible, text: string): [number, number, number] | null {
  const m = text.trim().toLowerCase().match(/^(\d?\s?[a-z ]+?)\s*(\d+)(?::(\d+))?/);
  if (!m) return null;
  const b = BOOKS.findIndex((n) => n.toLowerCase().startsWith(m[1].trim()));
  const c = Number(m[2]) - 1;
  return b >= 0 && bible[b][c] ? [b, c, Number(m[3] ?? 0)] : null;
}
