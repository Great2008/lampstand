import { useState } from "react";
import { QUESTIONS } from "./questions";
import { useStored } from "./store";

const TOPICS = [["OT", "Old Testament"], ["Jesus", "Life of Jesus"], ["Church", "Early Church"]];
const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

export default function Quiz() {
  const [level, setLevel] = useState("Easy");
  const [best, setBest] = useStored<Record<string, number>>("quizBest", {});
  const [quiz, setQuiz] = useState<{ key: string; items: { q: string[]; options: string[] }[] } | null>(null);
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState("");

  const start = (topic: string) => {
    const items = shuffle(QUESTIONS.filter((q) => q[0] === topic && q[1] === level)).map((q) => ({ q, options: shuffle(q.slice(3, 7)) }));
    setQuiz({ key: `${topic} ${level}`, items }); setAt(0); setScore(0); setPicked("");
  };

  if (!quiz) return (
    <section>
      <h1>Bible quiz</h1>
      {["Easy", "Medium", "Hard"].map((l) => <button key={l} aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>)}
      {TOPICS.map(([id, name]) => (
        <button className="row" key={id} onClick={() => start(id)}>
          {name}{best[`${id} ${level}`] !== undefined && ` · Best: ${best[`${id} ${level}`]}`}
        </button>
      ))}
    </section>
  );
  const item = quiz.items[at];
  if (!item) return (
    <section>
      <h1>You scored {score} of {quiz.items.length}</h1>
      <button onClick={() => setQuiz(null)}>Play again</button>
    </section>
  );
  const answer = item.q[3];
  const choose = (o: string) => {
    if (picked) return;
    setPicked(o);
    if (o === answer) setScore(score + 1);
  };
  const next = () => {
    if (at + 1 === quiz.items.length) setBest({ ...best, [quiz.key]: Math.max(score, best[quiz.key] ?? 0) });
    setAt(at + 1); setPicked("");
  };
  return (
    <section>
      <p>Question {at + 1} of {quiz.items.length}</p>
      <h2>{item.q[2]}</h2>
      {item.options.map((o) => (
        <button className="row" key={o} aria-pressed={!!picked && o === answer} onClick={() => choose(o)}>
          {picked && o === answer ? "✓ " : picked === o ? "✗ " : ""}{o}
        </button>
      ))}
      {picked && <><p>{picked === answer ? "Correct." : `The answer is ${answer}.`} ({item.q[7]})</p><button onClick={next}>Next</button></>}
    </section>
  );
}
