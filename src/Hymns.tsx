import { useEffect, useState } from "react";

type Hymn = { number: number; title: string; chorus?: string; verses: { verse: number | string; text: string }[] };

export default function Hymns({ size }: { size: number }) {
  const [hymns, setHymns] = useState<Hymn[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Hymn | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch("/hymns.json").then((r) => r.json()).then(setHymns).catch(() => setFailed(true));
  }, []);

  if (open) return (
    <section>
      <button onClick={() => setOpen(null)}>All hymns</button>
      <h1>{open.number}. {open.title}</h1>
      {open.chorus && <p style={{ fontSize: size, whiteSpace: "pre-line", fontWeight: 600 }}>Chorus{"\n"}{open.chorus}</p>}
      {open.verses.map((v, i) => <p key={i} style={{ fontSize: size, whiteSpace: "pre-line", lineHeight: 1.7 }}><sup>{v.verse}</sup> {v.text}</p>)}
    </section>
  );
  const q = query.trim().toLowerCase();
  return (
    <section>
      <h1>Hymns</h1>
      <input type="search" placeholder="Number or title" value={query} onChange={(e) => setQuery(e.target.value)} />
      {failed && <p>No hymns yet. Add public/hymns.json and build again.</p>}
      {hymns.filter((h) => String(h.number).startsWith(q) || h.title.toLowerCase().includes(q))
        .map((h) => <button className="row" key={h.number} onClick={() => setOpen(h)}>{h.number}. {h.title}</button>)}
    </section>
  );
}
