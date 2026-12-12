import { CapacitorHttp } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { askExactTiming } from "./exact";

export type Post = { id: string; title: string; date: string; excerpt: string; body: string; tags: string[]; read_time: string; published?: boolean };

const URL = "https://www.ccgworld.org/data/devotionals.json";
const KEEP = 90;
const read = <T,>(key: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(key)!) ?? fallback; } catch { return fallback; } };
const ymd = (d: Date) => d.toLocaleDateString("en-CA");

// Downloads the devotional file when online; skips if checked in the last 30 minutes unless forced
export async function syncDevotionals(force = false) {
  if (!navigator.onLine) return false;
  if (!force && Date.now() - read("devosChecked", 0) < 30 * 60 * 1000) return false;
  try {
    const res = await CapacitorHttp.get({ url: URL, responseType: "json" });
    const data: Post[] = typeof res.data === "string" ? JSON.parse(res.data) : res.data;
    if (res.status !== 200 || !Array.isArray(data)) return false;
    const posts = data.filter((p) => p.published !== false && p.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, KEEP);
    localStorage.setItem("devos", JSON.stringify(posts));
    localStorage.setItem("devosChecked", String(Date.now()));
    localStorage.setItem("devosSynced", new Date().toLocaleString());
    window.dispatchEvent(new Event("devos-updated"));
    await rescheduleDevos();
    return true;
  } catch { return false; }
}

// One reminder per upcoming day, so each can carry that day's real title
export async function rescheduleDevos() {
  const time = read<string>("devoTime", "");
  try {
    const ids = Array.from({ length: 7 }, (_, i) => ({ id: 101 + i }));
    await LocalNotifications.cancel({ notifications: ids });
    if (!time) return;
    const posts = read<Post[]>("devos", []);
    const [h, m] = time.split(":").map(Number);
    const list = ids.flatMap(({ id }, i) => {
      const at = new Date(); at.setDate(at.getDate() + i); at.setHours(h, m, 0, 0);
      if (at.getTime() <= Date.now()) return [];
      const p = posts.find((x) => x.date === ymd(at));
      return [{ id, title: p?.title ?? "Today's devotional", body: p ? p.excerpt.slice(0, 120) : "Your devotional is ready.", schedule: { at, allowWhileIdle: true } }];
    });
    if (list.length) await LocalNotifications.schedule({ notifications: list });
  } catch { /* reminders are best effort */ }
}

export async function setDevoReminder(time: string) {
  localStorage.setItem("devoTime", JSON.stringify(time));
  if (time) {
    if ((await LocalNotifications.requestPermissions()).display !== "granted") return false;
    await askExactTiming();
  }
  await rescheduleDevos();
  return true;
}
