import { useEffect, useMemo, useRef, useState } from "react";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import type { Bible } from "./store";
import type { Screen } from "./FabMenu";
import { answerOffline, type HymnRecord } from "./askLampEngine";
import { loadDictionary, type Entry } from "./dictionary";
import { clearAskLampHistory, loadAskLampHistory, saveAskLampMessage, type AskLampMessage } from "./askLampStore";
import "./ask-lamp.css";

type Props = {
  bible: Bible;
  goTo: (book: number, chapter: number, verse?: number) => void;
  onNavigate: (screen: Screen) => void;
  onClose: () => void;
};

const makeMessage = (role: AskLampMessage["role"], text: string, extra: Partial<AskLampMessage> = {}): AskLampMessage => ({
  id: `ask-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  role,
  text,
  createdAt: Date.now(),
  ...extra,
});

export default function AskLamp({ bible, goTo, onNavigate, onClose }: Props) {
  const [messages, setMessages] = useState<AskLampMessage[]>([]);
  const [query, setQuery] = useState("");
  const [hymns, setHymns] = useState<HymnRecord[]>([]);
  const [dictionary, setDictionary] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [speaking, setSpeaking] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadAskLampHistory(),
      fetch("/hymns.json").then((response) => {
        if (!response.ok) throw new Error("Hymns unavailable");
        return response.json() as Promise<HymnRecord[]>;
      }).catch(() => [] as HymnRecord[]),
      loadDictionary(),
    ]).then(([history, hymnData, dictionaryData]) => {
      if (!active) return;
      setMessages(history);
      setHymns(hymnData);
      setDictionary(dictionaryData);
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const greeting = useMemo(() => messages.length === 0, [messages.length]);

  const submit = async (value = query) => {
    const text = value.trim();
    if (!text || !ready) return;
    setQuery("");
    const userMessage = makeMessage("user", text);
    const result = answerOffline(text, bible, hymns, dictionary);
    const assistantMessage = makeMessage("assistant", result.text, result);
    setMessages((current) => [...current, userMessage, assistantMessage]);
    await saveAskLampMessage(userMessage);
    await saveAskLampMessage(assistantMessage);
    inputRef.current?.blur();
  };

  const speak = async (message: AskLampMessage) => {
    try {
      if (speaking === message.id) {
        await TextToSpeech.stop();
        setSpeaking(null);
        return;
      }
      await TextToSpeech.stop();
      setSpeaking(message.id);
      const spokenText = [
        message.text,
        ...(message.dictionary ? ["Dictionary definition of " + message.dictionary.term + ". " + message.dictionary.definition] : []),
        ...(message.passages || []).map((passage) => `${passage.reference}. ${passage.text}`),
        ...(message.hymns || []).map((hymn) => `Hymn ${hymn.number}: ${hymn.title}`),
      ].join(" ");
      await TextToSpeech.speak({ text: spokenText, lang: "en-US", rate: 0.95 });
    } catch {
      setNotice("The phone's text-to-speech service is unavailable. Check that an English voice is installed in Android settings.");
    } finally {
      setSpeaking(null);
    }
  };

  const navigate = (message: AskLampMessage) => {
    const action = message.action;
    if (!action) return;
    if (typeof action.book === "number" && typeof action.chapter === "number") {
      goTo(action.book, action.chapter, action.verse);
    } else {
      onNavigate(action.screen as Screen);
    }
  };

  const clearHistory = async () => {
    await clearAskLampHistory();
    setMessages([]);
  };

  return (
    <section className="ask-lamp">
      <div className="ask-lamp-head">
        <button className="ask-back" onClick={onClose} aria-label="Back to Bible">←</button>
        <div className="ask-mark">✦</div>
        <div className="ask-heading"><h1>Ask Lamp</h1><span>Offline Bible & dictionary guide</span></div>
        <span className="ask-offline"><i /> Offline</span>
        <button className="ask-more" aria-label="Clear conversation history" onClick={() => {
          if (window.confirm("Clear all Ask Lamp conversations stored on this device?")) void clearHistory();
        }}>⋯</button>
      </div>

      <div className="ask-content">
        {greeting && (
          <div className="ask-welcome">
            <div className="ask-welcome-icon">✧</div>
            <h2>How can I help you today?</h2>
            <p>Explore Scripture, understand Bible terms with the offline dictionary, discover hymns and find your way around Lampstand.</p>
            <div className="ask-suggestions">
              {["Explain grace", "What does covenant mean?", "Define sanctification", "Explain John 3:16", "Find a hymn about grace"].map((item) => (
                <button key={item} onClick={() => void submit(item)}>{item}<span>↗</span></button>
              ))}
            </div>
          </div>
        )}

        {!ready && <p className="ask-loading">Preparing your offline Bible and dictionary…</p>}

        {messages.map((message) => (
          <div className={`ask-message ${message.role}`} key={message.id}>
            <div className="ask-message-label">{message.role === "user" ? "You" : "Ask Lamp"}</div>
            <p>{message.text}</p>
            {message.dictionary && (
              <div className="ask-dictionary">
                <div className="ask-source-label">OFFLINE DICTIONARY · {message.dictionary.term}</div>
                <p>{message.dictionary.definition}</p>
              </div>
            )}
            {message.passages?.map((passage) => (
              <button className="ask-result" key={passage.reference} onClick={() => {
                const match = passage.reference.match(/^(.+?) (\d+):(\d+)$/);
                if (!match) return;
                const book = (awaitBookIndex(match[1]));
                if (book >= 0) goTo(book, Number(match[2]) - 1, Number(match[3]));
              }}>
                <strong>{passage.reference}</strong><span>{passage.text}</span>
              </button>
            ))}
            {message.hymns?.map((hymn) => (
              <div className="ask-hymn" key={hymn.number}><strong>{hymn.number}. {hymn.title}</strong></div>
            ))}
            {message.action && <button className="ask-action" onClick={() => navigate(message)}>{message.action.label} <span>→</span></button>}
            {message.role === "assistant" && <button className="ask-speak" onClick={() => void speak(message)} aria-label={speaking === message.id ? "Stop reading answer" : "Read answer aloud"}>{speaking === message.id ? "■ Stop reading" : "▶ Read aloud"}</button>}
            {message.needsConnection && <p className="ask-notice">I couldn't find a confident answer in the content installed on this device. Online assistance is not available in this version.</p>}
          </div>
        ))}

        {notice && <p className="ask-notice" role="status">{notice}<button onClick={() => setNotice("")}>Dismiss</button></p>}
        <div ref={bottomRef} />
      </div>

      <form className="ask-composer" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="Ask about a Bible term, verse or hymn…" aria-label="Ask Lamp a question" disabled={!ready} />
        <button type="submit" className="ask-send" disabled={!query.trim() || !ready} aria-label="Send question">↑</button>
      </form>
    </section>
  );
}

function awaitBookIndex(name: string) {
  const names = "Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation".split(",");
  return names.findIndex((item) => item.toLowerCase() === name.toLowerCase());
}
