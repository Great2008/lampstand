import { useEffect, useState } from "react";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { downloadBook, getManifest, removeBook, type Entry } from "./audioLib";
import { play, setRate, toggle, usePlayer } from "./player";
import { useStored, type Bible, type GoTo } from "./store";

type Voice = { voiceURI: string; name: string; lang: string };
const PLACES: Record<string, string> = { "en-US": "US", "en-GB": "UK", "en-NG": "Nigeria", "en-AU": "Australia", "en-IN": "India", "en-ZA": "South Africa", "en-CA": "Canada" };
const label = (v: Voice, n: number) => {
  const gender = v.name.match(/(fe)?male/i)?.[0];
  const place = PLACES[v.lang.replace("_", "-")] ?? v.lang;
  return `${place}${gender ? ` · ${gender[0].toUpperCase()}${gender.slice(1).toLowerCase()}` : ""} ${n}`;
};

type Props = { book: number; chapter: number };

export default function Listen({ book, chapter }: Props) {
  const mode = usePlayer((s) => s.mode);
  const rate = usePlayer((s) => s.rate);
  const here = usePlayer((s) => s.book === book && s.chapter === chapter);
  const [voice, setVoice] = useStored("voice", "");
  const [voices, setVoices] = useState<Voice[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [saved, setSaved] = useStored<Record<string, true>>("audioDl", {});
  const [progress, setProgress] = useState("");
  const [note, setNote] = useState("");

  const hasRecording = entries.some((e) => e.chapter === chapter + 1);
  const bookSaved = entries.length > 0 && entries.every((e) => saved[`${book}.${e.chapter}`]);
  const megabytes = Math.round(entries.reduce((n, e) => n + e.bytes, 0) / 1048576);

  useEffect(() => {
    TextToSpeech.getSupportedVoices()
      .then((r) => setVoices((r.voices as Voice[]).filter((v) => v.lang.toLowerCase().startsWith("en"))))
      .catch(() => {});
  }, []);
  useEffect(() => { setEntries([]); getManifest(book).then(setEntries); }, [book]);

  const choose = async (id: string) => {
    setVoice(id);
    if (mode !== "idle") return;
    try {
      const all = (await TextToSpeech.getSupportedVoices()).voices as Voice[];
      const i = all.findIndex((v) => v.voiceURI === id);
      await TextToSpeech.speak({ text: "Thy word is a lamp unto my feet.", lang: "en-US", rate, ...(i >= 0 ? { voice: i } : {}) });
    } catch { /* ignore */ }
  };

  const download = async () => {
    setNote(""); let done = 0;
    setProgress(`0 of ${entries.length}`);
    try {
      await downloadBook(book, entries, (c) => {
        done++; setProgress(`${done} of ${entries.length}`);
        setSaved((s) => ({ ...s, [`${book}.${c}`]: true }));
      });
    } catch (e) { setNote(`The download stopped (${(e as Error).message}). Check your connection and try again.`); }
    setProgress("");
  };
  const remove = async () => {
    await removeBook(book);
    setSaved(Object.fromEntries(Object.entries(saved).filter(([k]) => !k.startsWith(`${book}.`))) as Record<string, true>);
  };

  return (
    <div>
      <div className="bar">
        <button aria-pressed={here && mode !== "idle"} onClick={() => (here && mode !== "idle" ? toggle() : play(book, chapter, 1))}>
          {here && mode === "playing" ? "❚❚ Pause" : here && mode === "paused" ? "▶ Resume" : here && mode === "tts" ? "■ Stop" : "▶ Listen"}
        </button>
        <select aria-label="Speed" value={rate} onChange={(e) => setRate(+e.target.value)}>
          {[0.75, 1, 1.25, 1.5].map((r) => <option key={r} value={r}>{r}x</option>)}
        </select>
        {!hasRecording && (
          <select aria-label="Voice" value={voice} onChange={(e) => choose(e.target.value)} style={{ flex: 1, minWidth: 0 }}>
            <option value="">Default voice</option>
            {voices.map((v, i) => <option key={v.voiceURI} value={v.voiceURI}>{label(v, i + 1)}</option>)}
          </select>
        )}
      </div>
      {entries.length > 0 && (
        <div className="bar">
          {progress ? <button disabled>Saving {progress}</button>
            : bookSaved ? <button onClick={remove}>✓ Saved offline · Remove</button>
            : <button onClick={download}>⬇ Save book offline ({megabytes} MB)</button>}
        </div>
      )}
      {note && <p><small>{note}</small></p>}
    </div>
  );
}
