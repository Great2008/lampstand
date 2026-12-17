import { useEffect, useRef, useState } from "react";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { downloadBook, getManifest, localSrc, remoteUrl, removeBook, type Entry } from "./audioLib";
import { useStored, type Bible, type GoTo } from "./store";

type Voice = { voiceURI: string; name: string; lang: string };
const PLACES: Record<string, string> = { "en-US": "US", "en-GB": "UK", "en-NG": "Nigeria", "en-AU": "Australia", "en-IN": "India", "en-ZA": "South Africa", "en-CA": "Canada" };
const label = (v: Voice, n: number) => {
  const gender = v.name.match(/(fe)?male/i)?.[0];
  const place = PLACES[v.lang.replace("_", "-")] ?? v.lang;
  return `${place}${gender ? ` · ${gender[0].toUpperCase()}${gender.slice(1).toLowerCase()}` : ""} ${n}`;
};

type Props = { bible: Bible; book: number; chapter: number; show: GoTo; follow: (verse: number) => void };
type Mode = "idle" | "playing" | "paused" | "tts";

export default function Listen({ bible, book, chapter, show, follow }: Props) {
  const [mode, setMode] = useState<Mode>("idle");
  const [rate, setRate] = useStored("rate", 1);
  const [voice, setVoice] = useStored("voice", "");
  const [voices, setVoices] = useState<Voice[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [saved, setSaved] = useStored<Record<string, true>>("audioDl", {});
  const [progress, setProgress] = useState("");
  const [note, setNote] = useState("");
  const run = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const moving = useRef(false);   // we changed chapter ourselves while playing
  const autoPlay = useRef(false); // start the next recording when the chapter changes

  const here = entries.find((e) => e.chapter === chapter + 1);
  const bookSaved = entries.length > 0 && entries.every((e) => saved[`${book}.${e.chapter}`]);
  const megabytes = Math.round(entries.reduce((n, e) => n + e.bytes, 0) / 1048576);

  useEffect(() => {
    TextToSpeech.getSupportedVoices()
      .then((r) => setVoices((r.voices as Voice[]).filter((v) => v.lang.toLowerCase().startsWith("en"))))
      .catch(() => {});
  }, []);
  useEffect(() => { setEntries([]); getManifest(book).then(setEntries); }, [book]);
  useEffect(() => { if (audio.current) audio.current.playbackRate = rate; }, [rate]);

  const stop = () => {
    run.current++;
    audio.current?.pause();
    TextToSpeech.stop().catch(() => {});
    setMode("idle");
  };
  useEffect(() => () => { run.current++; audio.current?.pause(); TextToSpeech.stop().catch(() => {}); }, []);

  // Opening another chapter stops playback, unless the player itself moved on
  useEffect(() => {
    if (moving.current) {
      moving.current = false;
      if (autoPlay.current) { autoPlay.current = false; play(); }
    } else if (mode !== "idle") stop();
  }, [book, chapter]);

  const voiceIndex = async () => ((await TextToSpeech.getSupportedVoices()).voices as Voice[]).findIndex((v) => v.voiceURI === voice);
  const choose = async (id: string) => {
    setVoice(id);
    if (mode !== "idle") return;
    try {
      const all = (await TextToSpeech.getSupportedVoices()).voices as Voice[];
      const i = all.findIndex((v) => v.voiceURI === id);
      await TextToSpeech.speak({ text: "Thy word is a lamp unto my feet.", lang: "en-US", rate, ...(i >= 0 ? { voice: i } : {}) });
    } catch { /* ignore */ }
  };

  const playRecording = async (e: Entry, id: number) => {
    const a = (audio.current ??= new Audio());
    a.src = saved[`${book}.${e.chapter}`] ? await localSrc(book, e.chapter) : remoteUrl(book, e.file);
    a.playbackRate = rate;
    let last = 0;
    a.ontimeupdate = () => {
      let v = 0;
      e.starts.forEach((s, i) => { if (a.currentTime >= s) v = i + 1; });
      if (v && v !== last) { last = v; follow(v); }
    };
    a.onended = () => {
      if (run.current !== id) return;
      const c = chapter + 1 < bible[book].length ? [book, chapter + 1] : book < 65 ? [book + 1, 0] : null;
      if (!c) return setMode("idle");
      moving.current = true; autoPlay.current = true;
      show(c[0], c[1], 1);
    };
    a.onerror = () => { if (run.current === id) { setMode("idle"); setNote("The recording could not play. Check your connection."); } };
    await a.play();
  };

  const play = async () => {
    const id = ++run.current;
    setNote("");
    const m = (await getManifest(book)).find((x) => x.chapter === chapter + 1);
    if (m) {
      setMode("playing");
      try { await playRecording(m, id); } catch { setMode("idle"); }
      return;
    }
    // No recording yet: read it with the phone's voice
    setMode("tts");
    let b = book, c = chapter;
    const vi = voice ? await voiceIndex() : -1;
    try {
      while (run.current === id) {
        for (let v = 1; v <= bible[b][c].length; v++) {
          if (run.current !== id) return;
          follow(v);
          await TextToSpeech.speak({ text: bible[b][c][v - 1], lang: "en-US", rate, ...(vi >= 0 ? { voice: vi } : {}) });
        }
        if (c + 1 < bible[b].length) c++; else if (b < 65) { b++; c = 0; } else break;
        moving.current = true;
        show(b, c, 1);
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch { /* no voice available */ }
    if (run.current === id) setMode("idle");
  };

  const toggle = () => {
    if (mode === "idle") play();
    else if (mode === "playing") { audio.current?.pause(); setMode("paused"); }
    else if (mode === "paused") { audio.current?.play(); setMode("playing"); }
    else stop();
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
        <button aria-pressed={mode !== "idle"} onClick={toggle}>
          {mode === "playing" ? "❚❚ Pause" : mode === "paused" ? "▶ Resume" : mode === "tts" ? "■ Stop" : "▶ Listen"}
        </button>
        <select aria-label="Speed" value={rate} onChange={(e) => setRate(+e.target.value)}>
          {[0.75, 1, 1.25, 1.5].map((r) => <option key={r} value={r}>{r}x</option>)}
        </select>
        {!here && (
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
