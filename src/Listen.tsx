import { useEffect, useRef, useState } from "react";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { useStored, type Bible, type GoTo } from "./store";

type Props = { bible: Bible; book: number; chapter: number; show: GoTo; follow: (verse: number) => void };

export default function Listen({ bible, book, chapter, show, follow }: Props) {
  const [on, setOn] = useState(false);
  const [rate, setRate] = useStored("rate", 1);
  const run = useRef(0);

  const stop = () => { run.current++; setOn(false); TextToSpeech.stop().catch(() => {}); };
  useEffect(() => () => { run.current++; TextToSpeech.stop().catch(() => {}); }, []);

  const play = async () => {
    const id = ++run.current;
    setOn(true);
    let b = book, c = chapter;
    try {
      while (run.current === id) {
        for (let v = 1; v <= bible[b][c].length; v++) {
          if (run.current !== id) return;
          follow(v);
          await TextToSpeech.speak({ text: bible[b][c][v - 1], lang: "en-US", rate });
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
    </div>
  );
}
