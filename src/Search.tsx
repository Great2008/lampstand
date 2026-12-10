import { useState } from "react";
import { BOOKS } from "./books";
import type { Bible, GoTo } from "./store";

export default function Search({ bible, goTo }: { bible: Bible; goTo: GoTo }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<[number, number, number][] | null>(null);

  const run = () => {
    const q = query.trim().toLowerCase();
    const ref = q.match(/^(\d?\s?[a-z ]+?)\s*(\d+)(?:[:. ](\d+))?$/);
    if (ref) {
      const b = BOOKS.findIndex((n) => n.toLowerCase().startsWith(ref[1]));
      const c = Number(ref[2]) - 1;
      if (b >= 0 && bible[b][c]) return goTo(b, c, Number(ref[3] ?? 0));
    }
    if (q.length < 3) return;
    const found: [number, number, number][] = [];
    bible.forEach((book, b) => book.forEach((ch, c) => ch.forEach((t, v) => {
      if (t.toLowerCase().includes(q)) found.push([b, c, v]);
    })));
    setHits(found);
  };

  return (
    <section>
      <h1>Search</h1>
      <input type="search" placeholder="A word, or John 3:16" value={query}
        onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run()} />
      <button onClick={run}>Search</button>
      {hits && <p>{hits.length} verses found{hits.length > 100 ? ", showing the first 100" : ""}</p>}
      {hits?.slice(0, 100).map(([b, c, v]) => (
        <button className="row" key={`${b}.${c}.${v}`} onClick={() => goTo(b, c, v + 1)}>
          <strong>{BOOKS[b]} {c + 1}:{v + 1}</strong><br />{bible[b][c][v]}
        </button>
      ))}
    </section>
  );
}
