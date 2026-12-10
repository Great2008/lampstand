import { LocalNotifications } from "@capacitor/local-notifications";
import { BOOKS } from "./books";
import type { Bible } from "./store";

// [book, chapter, verse], counted from 1
const VERSES = [[19,119,105],[43,3,16],[19,23,1],[20,3,5],[50,4,13],[23,40,31],[45,8,28],[24,29,11],[40,6,33],[6,1,9],[19,46,1],[40,11,28],[23,41,10],[19,27,1],[45,12,2]];

export async function setDaily(on: boolean, bible: Bible) {
  try {
    const ids = Array.from({ length: 30 }, (_, i) => ({ id: i + 1 }));
    await LocalNotifications.cancel({ notifications: ids });
    if (!on) return true;
    if ((await LocalNotifications.requestPermissions()).display !== "granted") return false;
    await LocalNotifications.schedule({
      notifications: ids.map(({ id }) => {
        const at = new Date();
        at.setDate(at.getDate() + id);
        at.setHours(6, 0, 0, 0);
        const [b, c, v] = VERSES[Math.floor(at.getTime() / 86400000) % VERSES.length];
        return { id, title: `${BOOKS[b - 1]} ${c}:${v}`, body: bible[b - 1][c - 1][v - 1], schedule: { at, allowWhileIdle: true } };
      }),
    });
    return true;
  } catch { return false; }
}
