import { BOOKS } from "./books";
import type { Bible, GoTo, Marks } from "./store";

export default function Saved({ bible, marks, goTo }: { bible: Bible; marks: Marks; goTo: GoTo }) {
  const list = Object.entries(marks);
  return (
    <section>
      <h1>Saved</h1>
      {!list.length && <p>Tap any verse to highlight, bookmark or add a note.</p>}
      {list.map(([id, m]) => {
        const [b, c, v] = id.split(".").map(Number);
        return (
          <button className="row" key={id} onClick={() => goTo(b, c, v)}>
            <strong>{BOOKS[b]} {c + 1}:{v}</strong><br />{bible[b][c][v - 1]}
            {m.note && <><br /><em>{m.note}</em></>}
          </button>
        );
      })}
    </section>
  );
}
