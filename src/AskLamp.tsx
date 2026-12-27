import { useEffect, useMemo, useRef, useState } from "react";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import type { Bible } from "./store";
import type { Screen } from "./FabMenu";
import { answerOffline, type HymnRecord } from "./askLampEngine";
import { clearAskLampHistory, loadAskLampHistory, saveAskLampMessage, type AskLampMessage } from "./askLampStore";
import { OfflineSpeech } from "./offlineSpeech";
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
  const [ready, setReady] = useState(false);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [onlinePrompt, setOnlinePrompt] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    let handle: import("@capacitor/core").PluginListenerHandle | undefined;
    OfflineSpeech.addListener("partialResult", ({ text }) => {
      if (active && text.trim()) setQuery(text);
    }).then((listener) => {
      if (active) handle = listener;
      else void listener.remove();
    }).catch(() => undefined);
    return () => {
      active = false;
      if (handle) void handle.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadAskLampHistory(),
      fetch("/hymns.json").then((response) => {
        if (!response.ok) throw new Error("Hymns unavailable");
        return response.json() as Promise<HymnRecord[]>;
      }).catch(() => [] as HymnRecord[]),
    ]).then(([history, hymnData]) => {
      if (!active) return;
      setMessages(history);
      setHymns(hymnData);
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
    setOnlinePrompt(null);
    const userMessage = makeMessage("user", text);
    const result = answerOffline(text, bible, hymns);
    const assistantMessage = makeMessage("assistant", result.text, result);
    setMessages((current) => [...current, userMessage, assistantMessage]);
    await saveAskLampMessage(userMessage);
    await saveAskLampMessage(assistantMessage);
    inputRef.current?.blur();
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
        ...(message.passages || []).map((passage) => `${passage.reference}. ${passage.text}`),
        ...(message.hymns || []).map((hymn) => `Hymn ${hymn.number}: ${hymn.title}`),
      ].join(" ");
      await TextToSpeech.speak({ text: spokenText, lang: "en-US", rate: 0.95 });
    } catch {
      setNotice("No compatible English text-to-speech voice is available on this device. Install an offline English voice in Android settings.");
    } finally {
      setSpeaking(null);
    }
  };

  const startVoiceInput = async () => {
    if (listening) {
      try { await OfflineSpeech.cancelListening(); } catch { /* recognition may already have ended */ }
      setListening(false);
      return;
    }
    setListening(true);
    setNotice("Listening with the bundled Vosk English model. Speech is processed on this device; no audio is sent online.");
    try {
      const result = await OfflineSpeech.startListening();
      const spoken = result.text?.trim();
      if (spoken) {
        setQuery(spoken);
        setNotice("Speech recognised offline. Review your words, then tap Send when ready.");
        inputRef.current?.focus();
      } else {
        setNotice("No speech was recognised. Please try again.");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Offline speech recognition is unavailable.";
      setNotice(message);
    } finally {
      setListening(false);
    }
  };

  const clearHistory = async () => {
    await clearAskLampHistory();
    setMessages([]);
    setOnlinePrompt(null);
  };

  return (
    <section className="ask-lamp">
      <div className="ask-lamp-head">
        <button className="ask-back" onClick={onClose} aria-label="Back to Bible">←</button>
        <div className="ask-mark">✦</div>
        <div className="ask-heading"><h1>Ask Lamp</h1><span>Your offline Lampstand guide</span></div>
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
            <p>Explore Scripture, discover hymns and find your way around Lampstand — even without internet.</p>
            <div className="ask-suggestions">
              {["Show me scriptures about faith", "Find a hymn about grace", "Explain John 3:16", "Open my prayer journal"].map((item) => (
                <button key={item} onClick={() => void submit(item)}>{item}<span>↗</span></button>
              ))}
            </div>
          </div>
        )}

        {!ready && <p className="ask-loading">Preparing your offline guide…</p>}

        {messages.map((message) => (
          <div className={`ask-message ${message.role}`} key={message.id}>
            <div className="ask-message-label">{message.role === "user" ? "You" : "Ask Lamp"}</div>
            <p>{message.text}</p>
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
            {message.needsConnection && (
              <div className="ask-fallback">
                <button onClick={() => setOnlinePrompt(message.id)}>Request online assistance</button>
                <span>Nothing is sent until you approve.</span>
              </div>
            )}
            {message.role === "assistant" && (
              <button className="ask-speak" onClick={() => void speak(message)} aria-label="Read answer aloud">
                {speaking === message.id ? "■ Stop" : "▶ Listen"}
              </button>
            )}
          </div>
        ))}

        {onlinePrompt && (
          <div className="ask-consent">
            <strong>Connect for additional help?</strong>
            <p>Your question may be sent to an online service. Ask Lamp will only do this after you approve.</p>
            <div>
              <button onClick={() => { setNotice("Online assistance is not connected in this testing build. Your question has not been sent."); setOnlinePrompt(null); }}>Continue offline</button>
              <button onClick={() => { setNotice("Online assistance will be connected in a later testing milestone. No question has been sent."); setOnlinePrompt(null); }}>Allow connection</button>
            </div>
          </div>
        )}
        {notice && <p className="ask-notice" role="status">{notice}<button onClick={() => setNotice("")}>Dismiss</button></p>}
        <div ref={bottomRef} />
      </div>

      <form className="ask-composer" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="Ask about a verse, hymn or feature…" aria-label="Ask Lamp a question" disabled={!ready} />
        <button type="button" className={`ask-mic ${listening ? "is-listening" : ""}`} onClick={() => void startVoiceInput()} aria-label={listening ? "Cancel voice input" : "Start offline voice input"} aria-pressed={listening}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/></svg>
        </button>
        <button type="submit" className="ask-send" disabled={!query.trim() || !ready} aria-label="Send question">↑</button>
      </form>
    </section>
  );
}

function awaitBookIndex(name: string) {
  const names = "Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation".split(",");
  return names.findIndex((item) => item.toLowerCase() === name.toLowerCase());
}
