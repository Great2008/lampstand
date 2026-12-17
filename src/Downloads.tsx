import { useEffect, useRef, useState } from "react";
import { BOOKS } from "./books";
import { downloadBook, getManifest, removeBook, type Entry } from "./audioLib";
import { useStored } from "./store";

const mb = (bytes: number) => (bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0);

export default function Downloads() {
  const [lists, setLists] = useState<Record<number, Entry[]>>({});
  const [saved, setSaved] = useStored<Record<string, true>>("audioDl", {});
  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const stop = useRef(false);

  // Find which books have recordings, six at a time
  useEffect(() => {
    let next = 0, alive = true;
    Promise.all(Array.from({ length: 6 }, async () => {
      while (alive && next < 66) {
        const b = next++;
        const list = await getManifest(b);
        if (alive && list.length) setLists((x) => ({ ...x, [b]: list }));
      }
    }));
    return () => { alive = false; };
  }, []);

  const books = Object.keys(lists).map(Number).sort((a, b) => a - b);
  const done = (b: number) => lists[b].filter((e) => saved[`${b}.${e.chapter}`]).length;
  const size = (b: number) => lists[b].reduce((n, e) => n + e.bytes, 0);
  const used = books.reduce((n, b) => n + lists[b].filter((e) => saved[`${b}.${e.chapter}`]).reduce((m, e) => m + e.bytes, 0), 0);
  const toGet = picked.filter((b) => lists[b] && done(b) < lists[b].length);
  const toGetSize = toGet.reduce((n, b) => n + size(b), 0);
  const toggle = (b: number) => setPicked(picked.includes(b) ? picked.filter((x) => x !== b) : [...picked, b]);
  const group = (from: number, to: number) => books.filter((b) => b >= from && b <= to);

  const download = async () => {
    stop.current = false; setBusy(true);
    try {
      for (const b of toGet) {
        if (stop.current) break;
        const missing = lists[b].filter((e) => !saved[`${b}.${e.chapter}`]);
        let n = 0;
        setStatus(`${BOOKS[b]}: 0 of ${missing.length}`);
        await downloadBook(b, missing, (c) => {
          n++; setStatus(`${BOOKS[b]}: ${n} of ${missing.length}`);
          setSaved((s) => ({ ...s, [`${b}.${c}`]: true }));
        }, () => stop.current);
      }
      setStatus(stop.current ? "Stopped." : "Finished. Your books are saved on this phone.");
    } catch (e) { setStatus(`The download stopped (${(e as Error).message}). Check your connection and try again.`); }
    setBusy(false);
  };
  const remove = async () => {
    const gone = picked.filter((b) => lists[b] && done(b) > 0);
    if (!gone.length || !window.confirm(`Remove the saved audio for ${gone.length} book(s)?`)) return;
    for (const b of gone) await removeBook(b);
    setSaved(Object.fromEntries(Object.entries(saved).filter(([k]) => !gone.includes(Number(k.split(".")[0])))) as Record<string, true>);
    setStatus("Removed.");
  };

  const row = (b: number) => (
    <label className="row dl" key={b}>
      <input type="checkbox" checked={picked.includes(b)} onChange={() => toggle(b)} disabled={busy} />
      <span><strong>{BOOKS[b]}</strong><br /><small>
        {lists[b].length} chapters · {mb(size(b))} MB · {done(b) === lists[b].length ? "✓ Saved" : done(b) ? `${done(b)} saved` : "Not saved"}
      </small></span>
    </label>
  );
  const section = (title: string, from: number, to: number) => {
    const ids = group(from, to);
    return ids.length > 0 && (
      <div key={title}>
        <h2>{title}</h2>
        <button disabled={busy} onClick={() => setPicked([...new Set([...picked, ...ids])])}>Select all</button>
        <button disabled={busy} onClick={() => setPicked(picked.filter((b) => !ids.includes(b)))}>Clear</button>
        {ids.map(row)}
      </div>
    );
  };

  return (
    <section>
      <h1>Audio downloads</h1>
      <p>Choose the books to save on this phone and listen without internet. Using Wi-Fi is best.</p>
      {!books.length && <p>Looking for audio books…</p>}
      {section("Old Testament", 0, 38)}
      {section("New Testament", 39, 65)}
      {books.length > 0 && (
        <div className="dl-bar">
          <small>{picked.length} selected · {mb(toGetSize)} MB to download · {mb(used)} MB saved on this phone</small>
          {status && <div><small>{status}</small></div>}
          {busy
            ? <button onClick={() => { stop.current = true; }}>Stop</button>
            : <>
                <button disabled={!toGet.length} onClick={download}>Download selected</button>
                <button disabled={!picked.some((b) => lists[b] && done(b) > 0)} onClick={remove}>Remove selected</button>
              </>}
        </div>
      )}
    </section>
  );
}
