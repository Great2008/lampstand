import { useEffect, useState } from "react";
import { loadDictionary, type Entry } from "./dictionary";

export default function Dictionary({ size }: { size: number }) {
  const [all, setAll] = useState<Entry[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Entry | null>(null);
  useEffect(() => { loadDictionary().then(setAll); }, []);
  const q = query.trim().toLowerCase();

  if (open) return (
    <section>
      <button onClick={() => setOpen(null)}>Back</button>
      <h1>{open[0]}</h1>
      <p style={{ fontSize: size, whiteSpace: "pre-line", lineHeight: 1.7 }}>{open[1]}</p>
    </section>
  );
  return (
    <section>
      <h1>Dictionary</h1>
      <input type="search" placeholder="Look up a word or name" value={query} onChange={(e) => setQuery(e.target.value)} />
      {all.filter((e) => e[0].toLowerCase().startsWith(q)).slice(0, 80)
        .map((e) => <button className="row" key={e[0]} onClick={() => setOpen(e)}>{e[0]}</button>)}
      <p>Easton’s Bible Dictionary (1897)</p>
    </section>
  );
}
