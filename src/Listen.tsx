import { useEffect, useRef, useState } from "react";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { useStored, type Bible, type GoTo } from "./store";

type Voice = { voiceURI: string; name: string; lang: string };
const PLACES: Record<string, string> = { "en-US": "US", "en-GB": "UK", "en-NG": "Nigeria", "en-AU": "Australia", "en-IN": "India", "en-ZA": "South Africa", "en-CA": "Canada" };
const label = (v: Voice, n: number) => {
  const gender = v.name.match(/(fe)?male/i)?.[0];
  const place = PLACES[v.lang.replace("_", "-")] ?? v.lang;
  return `${place}${gender ? ` · ${gender[0].toUpperCase()}${gender.slice(1).toLowerCase()}` : ""} ${n}`;
};

type Props = { bible: Bible; book: number; chapter: number; show: GoTo; follow: (verse: number) => void };

export default function Listen({ bible, book, chapter, show, follow }: Props) {
  const [on, setOn] = useState(false);
  const [rate, setRate] = useStored("rate", 1);
  const [voice, setVoice] = useStored("voice", "");
  const [voices, setVoices] = useState<Voice[]>([]);
  const run = useRef(0);

  useEffect(() => {
    TextToSpeech.getSupportedVoices()
      .then((r) => setVoices((r.voices as Voice[]).filter((v) => v.lang.toLowerCase().startsWith("en"))))
      .catch(() => {});
  }, []);
  const voiceIndex = async () => {
    const all = (await TextToSpeech.getSupportedVoices()).voices as Voice[];
    return all.findIndex((v) => v.voiceURI === voice);
  };
  const choose = async (id: string) => {
    setVoice(id);
    if (on) return;
    try {
      const all = (await TextToSpeech.getSupportedVoices()).voices as Voice[];
      const i = all.findIndex((v) => v.voiceURI === id);
      await TextToSpeech.speak({ text: "Thy word is a lamp unto my feet.", lang: "en-US", rate, ...(i >= 0 ? { voice: i } : {}) });
    } catch { /* ignore */ }
  };

  const stop = () => { run.current++; setOn(false); TextToSpeech.stop().catch(() => {}); };
  useEffect(() => () => { run.current++; TextToSpeech.stop().catch(() => {}); }, []);

  const play = async () => {
    const id = ++run.current;
    setOn(true);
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
        show(b, c, 1);
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch { /* no voice available */ }
    if (run.current === id) setOn(false);
  };

  return (
    <div className="bar">
      <button aria-pressed={on} onClick={on ? stop : play}>{on ? "■ Stop" : "▶ Listen"}</button>
      <select aria-label="Speed" value={rate} onChange={(e) => setRate(+e.target.value)}>
        {[0.75, 1, 1.25, 1.5].map((r) => <option key={r} value={r}>{r}x</option>)}
      </select>
      <select aria-label="Voice" value={voice} onChange={(e) => choose(e.target.value)} style={{ flex: 1, minWidth: 0 }}>
        <option value="">Default voice</option>
        {voices.map((v, i) => <option key={v.voiceURI} value={v.voiceURI}>{label(v, i + 1)}</option>)}
      </select>
    </div>
  );
}
