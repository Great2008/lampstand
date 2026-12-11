import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

const KEYS = ["marks", "journal", "favHymns", "plans", "quizBest"];

export async function backUp() {
  const data = Object.fromEntries(KEYS.map((k) => [k, localStorage.getItem(k)]));
  const file = await Filesystem.writeFile({
    path: "lampstand-backup.json", directory: Directory.Cache, encoding: Encoding.UTF8,
    data: JSON.stringify({ app: "lampstand", data }),
  });
  await Share.share({ files: [file.uri] });
}

export async function restore(file: File) {
  const backup = JSON.parse(await file.text());
  if (backup.app !== "lampstand") throw new Error("Not a backup");
  if (!window.confirm("Replace what is on this phone with the backup?")) return;
  KEYS.forEach((k) => backup.data[k] && localStorage.setItem(k, backup.data[k]));
  location.reload();
}
