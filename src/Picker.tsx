import { useState } from "react";
import { BOOKS } from "./books";
import { parseRef } from "./ref";
import type { Bible } from "./store";

const GROUPS: [string, number, number][] = [
  ["Law", 0, 4], ["History", 5, 16], ["Poetry", 17, 21], ["Prophets", 22, 38],
  ["Gospels", 39, 42], ["Acts", 43, 43], ["Letters", 44, 64], ["Revelation", 65, 65],
];

type Props = { bible: Bible; onPick: (book: number, chapter: number, verse: number) => void; onClose: () => void };

export default function Picker({ bible, onPick, onClose }: Props) {
  const [step, setStep] = useState<"book" | "chapter" | "verse">("book");
  const [b, setB] = useState(0);
  const [c, setC] = useState(0);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const direct = q ? parseRef(bible, q) : null;
  const matches = BOOKS.map((name, i) => [name, i] as const).filter(([name]) => name.toLowerCase().includes(q));
  const bookButton = (name: string, i: number) => (
    <button className="row" key={i} onClick={() => { setB(i); setStep("chapter"); }}>{name}</button>
  );
  const back = () => (step === "verse" ? setStep("chapter") : setStep("book"));

  return (
    <div className="picker">
      <div className="picker-top">
        {step !== "book" && <button onClick={back}>← Back</button>}
        <strong>{step === "book" ? "Choose a book" : step === "chapter" ? BOOKS[b] : `${BOOKS[b]} ${c + 1}`}</strong>
        <button onClick={onClose}>Close</button>
      </div>

      {step === "book" && (
        <>
          <input type="search" placeholder="Search a book, or type John 3:16" value={query} onChange={(e) => setQuery(e.target.value)} />
          {direct && (
            <button className="row" onClick={() => onPick(...direct)}>
              Go to <strong>{BOOKS[direct[0]]} {direct[1] + 1}{direct[2] ? `:${direct[2]}` : ""}</strong>
            </button>
          )}
          {q
            ? (matches.length ? matches.map(([name, i]) => bookButton(name, i)) : !direct && <p>No book found.</p>)
            : GROUPS.map(([label, from, to]) => (
                <div key={label}>
                  <h2>{label}</h2>
                  {BOOKS.slice(from, to + 1).map((name, k) => bookButton(name, from + k))}
                </div>
              ))}
        </>
      )}

      {step === "chapter" && (
        <div className="grid">
          {bible[b].map((_, i) => <button key={i} onClick={() => { setC(i); setStep("verse"); }}>{i + 1}</button>)}
        </div>
      )}

      {step === "verse" && (
        <>
          <button className="row" onClick={() => onPick(b, c, 0)}>Whole chapter</button>
          <div className="grid">
            {bible[b][c].map((_, i) => <button key={i} onClick={() => onPick(b, c, i + 1)}>{i + 1}</button>)}
          </div>
        </>
      )}
    </div>
  );
}
