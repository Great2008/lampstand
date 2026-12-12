import { useEffect, useState, type ReactNode } from "react";
import { Share } from "@capacitor/share";
import { rescheduleDevos, setDevoReminder, syncDevotionals, type Post } from "./devoSync";
import { parseRef } from "./ref";
import { useStored, type Bible, type GoTo } from "./store";

const inline = (t: string): ReactNode[] =>
  t.split(/(\*\*[^*]+\*\*)/).map((s, i) => (s.startsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong> : s));
const saved = (): Post[] => { try { return JSON.parse(localStorage.getItem("devos")!) ?? []; } catch { return []; } };

export default function Devotional({ bible, goTo, size }: { bible: Bible; goTo: GoTo; size: number }) {
  const [posts, setPosts] = useState<Post[]>(saved);
  const [open, setOpen] = useState<Post | null>(null);
  const [time, setTime] = useStored("devoTime", "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const today = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    const reload = () => setPosts(saved());
    window.addEventListener("devos-updated", reload);
    return () => window.removeEventListener("devos-updated", reload);
  }, []);

  const check = async () => {
    setBusy(true);
    setNote((await syncDevotionals(true)) ? "Up to date." : navigator.onLine ? "Could not check for updates." : "You are offline.");
    setBusy(false);
  };
  const remind = async (t: string) => {
    try {
      if (await setDevoReminder(t)) { setTime(t); setNote(t ? `Reminder set for ${t} every day.` : ""); }
      else setNote("Notifications are turned off for Lampstand.");
    } catch { setNote("The reminder could not be set."); }
  };
  useEffect(() => { rescheduleDevos(); }, []);

  const shown = posts.filter((p) => p.date <= today);
  if (open) return (
    <section style={{ fontSize: size }}>
      <button onClick={() => setOpen(null)}>Back</button>
      <button onClick={() => Share.share({ text: `${open.title}\n\n${open.excerpt}` }).catch(() => {})}>Share</button>
      <h1>{open.title}</h1>
      <small>{open.date} · {open.read_time}</small>
      {open.body.split(/\n{2,}/).map((block, i) => {
        const h = block.match(/^#+\s*(.*)/);
        return h ? <h2 key={i}>{h[1]}</h2> : <p key={i} style={{ lineHeight: 1.7 }}>{inline(block)}</p>;
      })}
      {open.tags?.map((t) => {
        const r = parseRef(bible, t);
        return r && <button key={t} onClick={() => goTo(...r)}>Read {t}</button>;
      })}
    </section>
  );
  return (
    <section>
      <h1>Devotional</h1>
      {!shown.length && <p>No devotionals yet. They download when you are online.</p>}
      {shown.map((p, i) => (
        <button className="row" key={p.id} onClick={() => setOpen(p)}>
          <small>{p.date === today ? "Today" : p.date}</small><br /><strong>{p.title}</strong><br />{p.excerpt}
        </button>
      ))}
      <button disabled={busy} onClick={check}>{busy ? "Checking…" : "Check for new devotionals"}</button>
      <p><small>Last updated: {localStorage.getItem("devosSynced") ?? "never"}</small></p>
      <h2>Daily reminder</h2>
      <input type="time" value={time} onChange={(e) => remind(e.target.value)} />
      {time && <button onClick={() => remind("")}>Turn off</button>}
      {note && <p>{note}</p>}
    </section>
  );
}
