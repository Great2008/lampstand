import { LocalNotifications } from "@capacitor/local-notifications";

// Opens the "Alarms & reminders" setting if exact timing isn't allowed yet
export async function askExactTiming() {
  try {
    if ((await LocalNotifications.checkExactNotificationSetting()).exact_alarm !== "granted")
      await LocalNotifications.changeExactNotificationSetting();
  } catch { /* older phones don't need this */ }
}
