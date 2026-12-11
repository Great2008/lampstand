import { useState } from "react";
import { LocalNotifications } from "@capacitor/local-notifications";
import { useStored } from "./store";
import { backUp, restore } from "./backup";
import { askExactTiming } from "./exact";

type Prayer = { id: number; text: string; answered?: number };
const day = (t: number) => new Date(t).toLocaleDateString();

export default function Journal() {
  const [list, setList] = useStored<Prayer[]>("journal", []);
  const [reminder, setReminder] = useStored("prayerTime", "");
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");

  const add = () => {
    if (!text.trim()) return;
    setList([{ id: Date.now(), text: text.trim() }, ...list]);
    setText("");
  };
  const remind = async (time: string) => {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: 100 }] });
      if (time) {
        if ((await LocalNotifications.requestPermissions()).display !== "granted") return setMessage("Notifications are turned off for Lampstand.");
        await askExactTiming();
        const [hour, minute] = time.split(":").map(Number);
        await LocalNotifications.schedule({ notifications: [{ id: 100, title: "Time to pray", body: "Your prayer journal is waiting.", schedule: { on: { hour, minute }, allowWhileIdle: true } }] });
      }
      setReminder(time); setMessage(time ? `Reminder set for ${time} every day.` : "");
    } catch { setMessage("The reminder could not be set."); }
  };

  return (
    <section>
      <h1>Prayer journal</h1>
      <textarea rows={3} placeholder="What are you praying about?" value={text} onChange={(e) => setText(e.target.value)} />
      <button onClick={add}>Add prayer</button>
      {list.map((p) => (
        <div className="card" key={p.id}>
          <small>{day(p.id)}{p.answered ? ` · Answered ${day(p.answered)}` : ""}</small>
          <p>{p.text}</p>
          <button aria-pressed={!!p.answered} onClick={() => setList(list.map((x) => (x.id === p.id ? { ...x, answered: x.answered ? undefined : Date.now() } : x)))}>Answered</button>
          <button onClick={() => window.confirm("Delete this prayer?") && setList(list.filter((x) => x.id !== p.id))}>Delete</button>
        </div>
      ))}
      <h2>Daily reminder</h2>
      <input type="time" value={reminder} onChange={(e) => remind(e.target.value)} />
      {reminder && <button onClick={() => remind("")}>Turn off</button>}
      <h2>Backup</h2>
      <p>Saves your prayers, notes, highlights and favourites to a file. Keep it private.</p>
      <button onClick={() => backUp().catch(() => setMessage("Backup was not completed."))}>Back up</button>
      <label className="file">Restore<input type="file" accept=".json,application/json" hidden
        onChange={(e) => e.target.files?.[0] && restore(e.target.files[0]).catch(() => setMessage("That is not a Lampstand backup."))} /></label>
      {message && <p>{message}</p>}
    </section>
  );
}
