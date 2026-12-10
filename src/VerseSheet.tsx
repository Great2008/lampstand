import { useState } from "react";
import { Share } from "@capacitor/share";
import { BOOKS } from "./books";
import type { Mark, Marks } from "./store";

type Props = { id: string; text: string; marks: Marks; setMarks: (m: Marks) => void; onClose: () => void };

export default function VerseSheet({ id, text, marks, setMarks, onClose }: Props) {
  const [b, c, v] = id.split(".").map(Number);
  const m = marks[id] ?? {};
  const [note, setNote] = useState(m.note ?? "");
  const quote = `“${text}” (${BOOKS[b]} ${c + 1}:${v}, KJV)`;
  const save = (change: Mark) => {
    const next = { ...m, ...change };
    const all = { ...marks, [id]: next };
    if (!next.hl && !next.mark && !next.note) delete all[id];
    setMarks(all);
  };
  return (
    <div className="sheet">
      <strong>{BOOKS[b]} {c + 1}:{v}</strong>
      <div>
        <button aria-pressed={!!m.hl} onClick={() => save({ hl: !m.hl })}>Highlight</button>
        <button aria-pressed={!!m.mark} onClick={() => save({ mark: !m.mark })}>Bookmark</button>
        <button onClick={() => navigator.clipboard.writeText(quote)}>Copy</button>
        <button onClick={() => Share.share({ text: quote }).catch(() => {})}>Share</button>
      </div>
      <textarea rows={2} placeholder="Write a note" value={note}
        onChange={(e) => { setNote(e.target.value); save({ note: e.target.value }); }} />
      <button onClick={onClose}>Done</button>
    </div>
  );
}
