import { useEffect, useState, type ReactNode } from "react";
import { Share } from "@capacitor/share";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";
import { scheduleDaily } from "./exact";
import { parseRef } from "./ref";
import { useStored, type Bible, type GoTo } from "./store";

type Post = { id: string; title: string; date: string; excerpt: string; body: string; tags: string[]; read_time: string };

const inline = (t: string): ReactNode[] =>
  t.split(/(\*\*[^*]+\*\*)/).map((s, i) => (s.startsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong> : s));

export default function Devotional({ bible, goTo, size }: { bible: Bible; goTo: GoTo; size: number }) {
  const [posts, setPosts] = useStored<Post[]>("devos", []);
  const [open, setOpen] = useState<Post | null>(null);
  const [time, setTime] = useStored("devoTime", "");
  const [note, setNote] = useState("");
  const [offline, setOffline] = useState(false);
  const today = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    fetch(`${SUPABASE_URL}/rest/v1/posts?select=id,title,date,excerpt,body,tags,read_time&type=eq.devotional&published=eq.true&order=date.desc&limit=60`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Post[]) => { setPosts(d); setOffline(false); })
      .catch(() => setOffline(true));
  }, []);

  const shown = posts.filter((p) => p.date <= today);
  const remind = async (t: string) => {
    try {
      const ok = await scheduleDaily(101, "Today's devotional", "Your devotional is ready.", t);
      if (ok) { setTime(t); setNote(t ? `Reminder set for ${t} every day.` : ""); } else setNote("Notifications are turned off for Lampstand.");
    } catch { setNote("The reminder could not be set."); }
  };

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
      {offline && <p>You are offline. Showing saved devotionals.</p>}
      {!shown.length && !offline && <p>No devotionals yet.</p>}
      {shown.map((p, i) => (
        <button className="row" key={p.id} onClick={() => setOpen(p)}>
          <small>{i === 0 ? "Latest · " : ""}{p.date}</small><br /><strong>{p.title}</strong><br />{p.excerpt}
        </button>
      ))}
      <h2>Daily reminder</h2>
      <input type="time" value={time} onChange={(e) => remind(e.target.value)} />
      {time && <button onClick={() => remind("")}>Turn off</button>}
      {note && <p>{note}</p>}
    </section>
  );
}
