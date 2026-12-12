import { useEffect, useState } from "react";
import { Browser } from "@capacitor/browser";
import { useStored } from "./store";

const newer = (a: string, b: string) => {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

export default function Update() {
  const [latest, setLatest] = useState("");
  const [skipped, setSkipped] = useStored("skipUpdate", "");

  useEffect(() => {
    fetch("https://api.github.com/repos/Great2008/lampstand/releases/latest")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((r) => setLatest(String(r.tag_name).replace(/^v/, "")))
      .catch(() => {}); // offline: stay quiet
  }, []);

  if (!latest || !newer(latest, __APP_VERSION__) || skipped === latest) return null;
  return (
    <div className="update">
      <span>Lampstand {latest} is available.</span>
      <button onClick={() => Browser.open({ url: "https://lampstand.ccgworld.org" })}>Update</button>
      <button onClick={() => setSkipped(latest)}>Later</button>
    </div>
  );
}
