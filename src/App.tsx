import { useEffect, useRef, useState } from "react";
import { BOOKS } from "./books";
import { useStored, type GoTo, type Marks } from "./store";
import Hymns from "./Hymns";
import Dictionary from "./Dictionary";
import Journal from "./Journal";
import Quiz from "./Quiz";
import Devotional from "./Devotional";
import Maps from "./Maps";
import Update from "./Update";
import { syncDevotionals } from "./devoSync";
import Listen from "./Listen";
import Search from "./Search";
import Saved from "./Saved";
import Plans from "./Plans";
import VerseSheet from "./VerseSheet";
import { setDaily } from "./daily";
import { askExactTiming } from "./exact";
import { PALETTES, swatch, applyPalette } from "./palettes";
import FabMenu, { type Screen } from "./FabMenu";


type Theme = "system" | "light" | "dark";

export default function App() {
  const [screen, setScreen] = useState<Screen>("bible");
  const [theme, setTheme] = useStored<Theme>("theme", "system");
  const [size, setSize] = useStored("size", 19);
  const [place, setPlace] = useStored("place", { book: 0, chapter: 0 });
  const [bible, setBible] = useState<string[][][] | null>(null);
  const [error, setError] = useState(false);
  const [verse, setVerse] = useState(0);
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
    fetch("/kjv.json").then((r) => r.json()).then(setBible).catch(() => setError(true));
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

  const step = (d: 1 | -1) => {
    if (!bible) return;
    let b = book, c = chapter + d;
    if (c < 0) { if (b === 0) return; b--; c = bible[b].length - 1; }
    else if (c >= bible[b].length) { if (b === 65) return; b++; c = 0; }
    setPlace({ book: b, chapter: c });
  };

  return (
    <>
    <div className="top">
      <img src="/crest.png" alt="" />
      <span>Lampstand</span>
      <button aria-label="Search" onClick={() => setScreen("search")}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </button>
    </div>
    <Update />
    <main>
      {screen === "bible" && (
        <>
          <header>
            <select aria-label="Book" value={book} onChange={(e) => setPlace({ book: +e.target.value, chapter: 0 })}>
              {BOOKS.map((name, i) => <option key={name} value={i}>{name}</option>)}
            </select>
            <select aria-label="Chapter" value={chapter} onChange={(e) => setPlace({ book, chapter: +e.target.value })}>
              {bible?.[book].map((_, i) => <option key={i} value={i}>{i + 1}</option>)}
            </select>
            <select aria-label="Verse" value={verse} onChange={(e) => goToVerse(+e.target.value)}>
              <option value={0} disabled>Verse</option>
              {bible?.[book][chapter].map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </header>
          {error && <p>The Bible text didn’t load. Close the app and open it again.</p>}
          {bible && <Listen bible={bible} book={book} chapter={chapter} show={goTo} follow={goToVerse} />}
          <article style={{ fontSize: size }}>
            {bible?.[book][chapter].map((v, i) => <p key={i} id={`v${i + 1}`} onClick={() => setSelected(i + 1)}
              className={[verse === i + 1 || selected === i + 1 ? "picked" : "", marks[`${book}.${chapter}.${i + 1}`]?.hl ? "hl" : ""].join(" ")}><sup>{i + 1}</sup> {v}</p>)}
          </article>
          <nav>
            <button onClick={() => step(-1)}>Previous</button>
            <button onClick={() => step(1)}>Next</button>
          </nav>
          {selected > 0 && bible && (
            <VerseSheet key={selected} id={`${book}.${chapter}.${selected}`} text={bible[book][chapter][selected - 1]}
              marks={marks} setMarks={setMarks} bible={bible} goTo={goTo} onClose={() => setSelected(0)} />
          )}
        </>
      )}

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
          <p><small>Lampstand version {__APP_VERSION__}</small></p>
        </section>
      )}

      {screen === "dictionary" && <Dictionary size={size} />}
      {screen === "devotional" && bible && <Devotional bible={bible} goTo={goTo} size={size} />}
      {screen === "maps" && <Maps goTo={goTo} />}
      {screen === "prayer" && <Journal />}
      {screen === "quiz" && <Quiz />}
      {screen === "hymns" && <Hymns size={size} />}
      {screen === "search" && bible && <Search bible={bible} goTo={goTo} />}
      {screen === "saved" && bible && <Saved bible={bible} marks={marks} goTo={goTo} />}
      {screen === "plans" && bible && <Plans bible={bible} goTo={goTo} />}

      <FabMenu active={screen} onSelect={setScreen} />
    </main>
    </>
  );
}
