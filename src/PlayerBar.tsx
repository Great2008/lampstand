import { BOOKS } from "./books";
import { jump, nextVerse, prevVerse, seek, setRate, stop, toggle, usePlayer } from "./player";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export default function PlayerBar({ open }: { open: () => void }) {
  const s = usePlayer((x) => x);
  if (s.mode === "idle") return null;
  return (
    <div className="player">
      <div className="player-top">
        <button className="link" onClick={open}>{BOOKS[s.book]} {s.chapter + 1}:{s.verse}</button>
        <small>{s.recorded ? `${clock(s.time)} / ${clock(s.duration)}` : "Phone voice"}</small>
        <button aria-label="Close player" onClick={stop}>✕</button>
      </div>
      {s.recorded
        ? <input type="range" aria-label="Progress" min={0} max={s.duration || 1} step={0.5} value={s.time} onChange={(e) => seek(+e.target.value)} />
        : <input type="range" aria-label="Verse" min={1} max={s.verses || 1} value={s.verse} onChange={(e) => jump(+e.target.value)} />}
      <div className="player-controls">
        <button aria-label="Previous verse" onClick={prevVerse}>⏮</button>
        <button className="big" aria-label="Play or pause" onClick={toggle}>{s.mode === "paused" ? "▶" : s.mode === "tts" ? "■" : "❚❚"}</button>
        <button aria-label="Next verse" onClick={nextVerse}>⏭</button>
        <select aria-label="Speed" value={s.rate} onChange={(e) => setRate(+e.target.value)}>
          {[0.75, 1, 1.25, 1.5].map((r) => <option key={r} value={r}>{r}x</option>)}
        </select>
      </div>
    </div>
  );
}
