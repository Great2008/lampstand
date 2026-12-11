import { LocalNotifications } from "@capacitor/local-notifications";

// Opens the "Alarms & reminders" setting if exact timing isn't allowed yet
export async function askExactTiming() {
  try {
    if ((await LocalNotifications.checkExactNotificationSetting()).exact_alarm !== "granted")
      await LocalNotifications.changeExactNotificationSetting();
  } catch { /* older phones don't need this */ }
}

export async function scheduleDaily(id: number, title: string, body: string, time: string) {
  await LocalNotifications.cancel({ notifications: [{ id }] });
  if (!time) return true;
  if ((await LocalNotifications.requestPermissions()).display !== "granted") return false;
  await askExactTiming();
  const [hour, minute] = time.split(":").map(Number);
  await LocalNotifications.schedule({ notifications: [{ id, title, body, schedule: { on: { hour, minute }, allowWhileIdle: true } }] });
  return true;
}
