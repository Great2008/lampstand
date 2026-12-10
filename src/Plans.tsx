import { BOOKS } from "./books";
import { useStored, type Bible, type GoTo } from "./store";

const PLANS = [
  { name: "Whole Bible in a year", from: 0, to: 66, days: 365 },
  { name: "New Testament in 90 days", from: 39, to: 66, days: 90 },
  { name: "Gospels in 30 days", from: 39, to: 43, days: 30 },
];

export default function Plans({ bible, goTo }: { bible: Bible; goTo: GoTo }) {
  const [done, setDone] = useStored<number[]>("plans", PLANS.map(() => 0));
  return (
    <section>
      <h1>Reading plans</h1>
      {PLANS.map((p, i) => {
        const chapters = bible.slice(p.from, p.to).flatMap((book, b) => book.map((_, c) => [b + p.from, c]));
        const at = (d: number) => Math.floor((d * chapters.length) / p.days);
        const day = done[i];
        const set = (d: number) => setDone(done.map((x, j) => (j === i ? d : x)));
        return (
          <div key={p.name}>
            <h2>{p.name}</h2>
            <p>{day >= p.days ? "Completed" : `Day ${day + 1} of ${p.days}`}</p>
            {chapters.slice(at(day), at(day + 1)).map(([b, c]) => (
              <button key={`${b}.${c}`} onClick={() => goTo(b, c)}>{BOOKS[b]} {c + 1}</button>
            ))}
            <p>
              {day < p.days && <button onClick={() => set(day + 1)}>Mark day as read</button>}
              {day > 0 && <button onClick={() => set(day - 1)}>Undo</button>}
            </p>
          </div>
        );
      })}
    </section>
  );
}
