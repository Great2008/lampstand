import { useState } from "react";
import { loadDictionary, type Entry } from "./dictionary";
import { shareImage } from "./verseImage";
import { Share } from "@capacitor/share";
import { BOOKS } from "./books";
import type { Bible, GoTo, Mark, Marks } from "./store";

type Props = { id: string; text: string; marks: Marks; setMarks: (m: Marks) => void; onClose: () => void; bible: Bible; goTo: GoTo; onPlay: () => void };

export default function VerseSheet({ id, text, marks, setMarks, onClose, bible, goTo, onPlay }: Props) {
  const [refs, setRefs] = useState<number[][] | null>(null);
  const [words, setWords] = useState<Entry[] | null>(null);
  const [meaning, setMeaning] = useState("");
  const related = async () => {
    setWords(null);
    const data = await fetch(`/xref/${b}.json`).then((r) => r.json()).catch(() => ({}));
    setRefs(data[`${c}.${v}`] ?? []);
  };
  const lookUp = async () => {
    setRefs(null); setMeaning("");
    const found = new Set(text.toLowerCase().match(/[a-z][a-z-]+/g));
    setWords((await loadDictionary()).filter((e) => found.has(e[0].toLowerCase())));
  };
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
        <button onClick={() => shareImage(text, `${BOOKS[b]} ${c + 1}:${v}`).catch(() => {})}>Image</button>
        <button onClick={onPlay}>▶ Play from here</button>
        <button onClick={related}>Related</button>
        <button onClick={lookUp}>Words</button>
      </div>
      {refs && (
        <div className="panel">
          {!refs.length && <p>No related verses found.</p>}
          {refs.map(([rb, rc, rv]) => (
            <button className="row" key={`${rb}.${rc}.${rv}`} onClick={() => { onClose(); goTo(rb, rc, rv); }}>
              <strong>{BOOKS[rb]} {rc + 1}:{rv}</strong><br />{bible[rb]?.[rc]?.[rv - 1]}
            </button>
          ))}
          <small>Cross-references: OpenBible.info (CC BY)</small>
        </div>
      )}
      {words && (
        <div className="panel">
          {!words.length && <p>No dictionary words in this verse.</p>}
          {words.map((e) => <button key={e[0]} onClick={() => setMeaning(e[1])}>{e[0]}</button>)}
          {meaning && <p style={{ whiteSpace: "pre-line" }}>{meaning}</p>}
        </div>
      )}
      <textarea rows={2} placeholder="Write a note" value={note}
        onChange={(e) => { setNote(e.target.value); save({ note: e.target.value }); }} />
      <button onClick={onClose}>Done</button>
    </div>
  );
}
