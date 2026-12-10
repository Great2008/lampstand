import { useEffect, useState } from "react";
import FabMenu, { type Screen } from "./FabMenu";

const BOOKS = "Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation".split(",");

type Theme = "system" | "light" | "dark";

function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try { return JSON.parse(localStorage.getItem(key)!) ?? initial; } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue] as const;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("bible");
  const [theme, setTheme] = useStored<Theme>("theme", "system");
  const [size, setSize] = useStored("size", 19);
  const [place, setPlace] = useStored("place", { book: 0, chapter: 0 });
  const [bible, setBible] = useState<string[][][] | null>(null);
  const [error, setError] = useState(false);
  const [verse, setVerse] = useState(0);

  useEffect(() => {
    fetch("/kjv.json").then((r) => r.json()).then(setBible).catch(() => setError(true));
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { setVerse(0); window.scrollTo(0, 0); }, [place, screen]);

  const { book, chapter } = place;

  const goToVerse = (n: number) => {
    setVerse(n);
    document.getElementById(`v${n}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const step = (d: 1 | -1) => {
    if (!bible) return;
    let b = book, c = chapter + d;
    if (c < 0) { if (b === 0) return; b--; c = bible[b].length - 1; }
    else if (c >= bible[b].length) { if (b === 65) return; b++; c = 0; }
    setPlace({ book: b, chapter: c });
  };

  return (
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
          <article style={{ fontSize: size }}>
            {bible?.[book][chapter].map((v, i) => <p key={i} id={`v${i + 1}`} className={verse === i + 1 ? "picked" : undefined}><sup>{i + 1}</sup> {v}</p>)}
          </article>
          <nav>
            <button onClick={() => step(-1)}>Previous</button>
            <button onClick={() => step(1)}>Next</button>
          </nav>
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
          <h2>Text size</h2>
          <input type="range" min={15} max={30} value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Text size" />
          <p style={{ fontSize: size }}>Thy word is a lamp unto my feet.</p>
        </section>
      )}

      {(screen === "hymns" || screen === "search" || screen === "saved") && (
        <section><h1>{screen[0].toUpperCase() + screen.slice(1)}</h1><p>Coming in the next step.</p></section>
      )}

      <FabMenu active={screen} onSelect={setScreen} />
    </main>
  );
}
