import { useEffect, useRef, useState } from "react";
import { BOOKS } from "./books";
import { useStored, type GoTo, type Marks } from "./store";
import Hymns from "./Hymns";
import Dictionary from "./Dictionary";
import Journal from "./Journal";
import Quiz from "./Quiz";
import Devotional from "./Devotional";
import Maps from "./Maps";
import BugReport from "./BugReport";
import { syncDevotionals } from "./devoSync";
import Listen from "./Listen";
import PlayerBar from "./PlayerBar";
import { getState, play as playAudio, setBible as setPlayerBible, usePlayer } from "./player";
import Downloads from "./Downloads";
import Picker from "./Picker";
import Search from "./Search";
import Saved from "./Saved";
import Plans from "./Plans";
import VerseSheet from "./VerseSheet";
import { setDaily } from "./daily";
import { askExactTiming } from "./exact";
import { PALETTES, swatch, applyPalette } from "./palettes";
import FabMenu, { type Screen } from "./FabMenu";
import AskLamp from "./AskLamp";


type Theme = "system" | "light" | "dark";
type RedRange = [number, number];

function VerseWords({ text, ranges }: { text: string; ranges: RedRange[] }) {
  if (!ranges.length) return <>{text}</>;
  const parts: JSX.Element[] = [];
  let cursor = 0;
  ranges.forEach(([start, end], index) => {
    if (start < cursor || start < 0 || end > text.length || end <= start) return;
    if (start > cursor) parts.push(<span key={`plain-${index}`}>{text.slice(cursor, start)}</span>);
    parts.push(<span key={`red-${index}`} className="jesus-words">{text.slice(start, end)}</span>);
    cursor = end;
  });
  if (cursor < text.length) parts.push(<span key="plain-end">{text.slice(cursor)}</span>);
  return <>{parts}</>;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("bible");
  const [theme, setTheme] = useStored<Theme>("theme", "system");
  const [size, setSize] = useStored("size", 19);
  const [place, setPlace] = useStored("place", { book: 0, chapter: 0 });
  const [bible, setBible] = useState<string[][][] | null>(null);
  const [redLetter, setRedLetter] = useState<Record<string, RedRange[]>>({});
  const [error, setError] = useState(false);
  const [showLaunchScreen, setShowLaunchScreen] = useState(true);
  const [launchMinimumElapsed, setLaunchMinimumElapsed] = useState(false);
  const [verse, setVerse] = useState(0);
  const [picking, setPicking] = useState(false);
  const [marks, setMarks] = useStored<Marks>("marks", {});
  const [daily, setDailyOn] = useStored("daily", false);
  const [selected, setSelected] = useState(0);
  const pending = useRef(0);
  const [palette, setPalette] = useStored("palette", "Emerald");
  useEffect(() => { applyPalette(palette); }, [palette]);
  useEffect(() => {
    const check = () => { syncDevotionals(); };
    const visible = () => { if (document.visibilityState === "visible") check(); };
    check();
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", visible);
    return () => { window.removeEventListener("online", check); document.removeEventListener("visibilitychange", visible); };
  }, []);
  const [photo, setPhoto] = useStored("photo", true);
  useEffect(() => { document.documentElement.dataset.photo = photo ? "on" : "off"; }, [photo]);

  useEffect(() => {
    const timer = window.setTimeout(() => setLaunchMinimumElapsed(true), 10_000);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (launchMinimumElapsed && (bible || error)) setShowLaunchScreen(false);
  }, [launchMinimumElapsed, bible, error]);
  useEffect(() => {
    fetch("/kjv.json").then((r) => r.json()).then(setBible).catch(() => setError(true));
  }, []);
  useEffect(() => {
    fetch("/red-letter.json").then((r) => r.json()).then(setRedLetter).catch(() => setRedLetter({}));
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    setSelected(0);
    const n = pending.current;
    if (n && bible) { pending.current = 0; setTimeout(() => goToVerse(n), 50); }
    else { setVerse(0); window.scrollTo(0, 0); }
  }, [place, screen]);
  // Top up the next 30 days of notifications each time the app opens
  useEffect(() => { if (bible && daily) setDaily(true, bible); }, [bible]);

  const { book, chapter } = place;

  const goToVerse = (n: number) => {
    setVerse(n);
    document.getElementById(`v${n}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const goTo: GoTo = (b, c, v = 0) => {
    pending.current = v;
    setPlace({ book: b, chapter: c });
    setScreen("bible");
  };

  const toggleDaily = async () => {
    if (!daily) await askExactTiming();
    if (bible && (await setDaily(!daily, bible))) setDailyOn(!daily);
  };

  useEffect(() => { if (bible) setPlayerBible(bible); }, [bible]);
  const playing = usePlayer((s) => s.mode !== "idle");
  useEffect(() => { document.documentElement.dataset.player = playing ? "on" : "off"; }, [playing]);

  // Follow the reading: highlight each verse, and turn the page when a chapter ends
  const pKey = usePlayer((s) => (s.mode === "idle" ? "idle" : `${s.book}.${s.chapter}.${s.verse}`));
  const lastChapter = useRef<[number, number] | null>(null);
  useEffect(() => {
    if (pKey === "idle") { lastChapter.current = null; return; }
    const [b, c, v] = pKey.split(".").map(Number);
    const prev = lastChapter.current;
    lastChapter.current = [b, c];
    if (screen !== "bible") return;
    if (place.book === b && place.chapter === c) goToVerse(v);
    else if (prev && place.book === prev[0] && place.chapter === prev[1]) goTo(b, c, v);
  }, [pKey]);

  const step = (d: 1 | -1) => {
    if (!bible) return;
    let b = book, c = chapter + d;
    if (c < 0) { if (b === 0) return; b--; c = bible[b].length - 1; }
    else if (c >= bible[b].length) { if (b === 65) return; b++; c = 0; }
    setPlace({ book: b, chapter: c });
  };

  return (
    <>
    {showLaunchScreen && <div className="launch-screen" role="status" aria-label="Lampstand is loading"><img src="/launch-screen.jpg" alt="Lampstand — The Word. The Worship. The Walk." /></div>}
    <div className="top">
      <img src="/crest.png" alt="" />
      <span>Lampstand</span>
      <button aria-label="Search" onClick={() => setScreen("search")}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </button>
    </div>
    <main>
      {screen === "bible" && (
        <>
          <header>
            <button className="loc" onClick={() => setPicking(true)}>
              {BOOKS[book]} {chapter + 1}{verse ? `:${verse}` : ""} ▾
            </button>
          </header>
          {picking && bible && (
            <Picker bible={bible} onClose={() => setPicking(false)}
              onPick={(b, c, v) => { setPicking(false); goTo(b, c, v); }} />
          )}
          {error && <p>The Bible text didn’t load. Close the app and open it again.</p>}
          {bible && <Listen book={book} chapter={chapter} />}
          <article style={{ fontSize: size }}>
            {bible?.[book][chapter].map((v, i) => <p key={i} id={`v${i + 1}`} onClick={() => setSelected(i + 1)}
              className={[verse === i + 1 || selected === i + 1 ? "picked" : "", marks[`${book}.${chapter}.${i + 1}`]?.hl ? "hl" : ""].join(" ")}><sup>{i + 1}</sup> <VerseWords text={v} ranges={redLetter[`${BOOKS[book]} ${chapter + 1}:${i + 1}`] ?? []} /></p>)}
          </article>
          <nav>
            <button onClick={() => step(-1)}>Previous</button>
            <button onClick={() => step(1)}>Next</button>
          </nav>
          {selected > 0 && bible && (
            <VerseSheet key={selected} id={`${book}.${chapter}.${selected}`} text={bible[book][chapter][selected - 1]}
              marks={marks} setMarks={setMarks} bible={bible} goTo={goTo}
              onPlay={() => { playAudio(book, chapter, selected); setSelected(0); }} onClose={() => setSelected(0)} />
          )}
        </>
      )}

      {screen === "ask-lamp" && bible && <AskLamp bible={bible} goTo={goTo} onNavigate={setScreen} onClose={() => setScreen("bible")} />}

      {screen === "settings" && (
        <section>
          <h1>Settings</h1>
          <h2>Theme</h2>
          {(["system", "light", "dark"] as Theme[]).map((t) => (
            <button key={t} aria-pressed={theme === t} onClick={() => setTheme(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
          <h2>Color</h2>
          <div className="palettes">
            {PALETTES.map((p) => (
              <button key={p} aria-pressed={palette === p} onClick={() => setPalette(p)}>
                <span style={{ background: swatch(p) }} />{p}
              </button>
            ))}
          </div>
          <h2>Background picture</h2>
          <button aria-pressed={photo} onClick={() => setPhoto(!photo)}>{photo ? "On" : "Off"}</button>
          <h2>Text size</h2>
          <input type="range" min={15} max={30} value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Text size" />
          <p style={{ fontSize: size }}>Thy word is a lamp unto my feet.</p>
          <h2>Daily verse at 6:00 am</h2>
          <button aria-pressed={daily} onClick={toggleDaily}>{daily ? "On" : "Off"}</button>
          <BugReport />
          <p><small>Lampstand version {__APP_VERSION__}</small></p>
        </section>
      )}

      {screen === "dictionary" && <Dictionary size={size} />}
      {screen === "devotional" && bible && <Devotional bible={bible} goTo={goTo} size={size} />}
      {screen === "downloads" && <Downloads />}
      {screen === "maps" && <Maps goTo={goTo} />}
      {screen === "prayer" && <Journal />}
      {screen === "quiz" && <Quiz />}
      {screen === "hymns" && <Hymns size={size} />}
      {screen === "search" && bible && <Search bible={bible} goTo={goTo} />}
      {screen === "saved" && bible && <Saved bible={bible} marks={marks} goTo={goTo} />}
      {screen === "plans" && bible && <Plans bible={bible} goTo={goTo} />}

      <PlayerBar open={() => { const p = getState(); goTo(p.book, p.chapter, p.verse); }} />
      <FabMenu active={screen} onSelect={setScreen} onAskLamp={() => setScreen("ask-lamp")} lift={playing} />
    </main>
    </>
  );
}
