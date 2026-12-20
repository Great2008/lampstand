import { useSyncExternalStore } from "react";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { logError } from "./bugLog";
import { MediaSession } from "@capgo/capacitor-media-session";
import { BOOKS } from "./books";
import { getManifest, localSrc, remoteUrl, type Entry } from "./audioLib";
import type { Bible } from "./store";

export type Mode = "idle" | "playing" | "paused" | "tts";
export type State = { mode: Mode; book: number; chapter: number; verse: number; verses: number; time: number; duration: number; rate: number; recorded: boolean };

const readJson = <T,>(key: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(key)!) ?? fallback; } catch { return fallback; } };

// One player for the whole app, so audio keeps going while you browse
let state: State = { mode: "idle", book: 0, chapter: 0, verse: 1, verses: 0, time: 0, duration: 0, rate: readJson("rate", 1), recorded: false };
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getState = () => state;
export const usePlayer = <T,>(select: (s: State) => T): T => useSyncExternalStore(subscribe, () => select(state));

let bible: Bible | null = null;
export const setBible = (b: Bible) => { bible = b; };
let audio: HTMLAudioElement | null = null;
let entry: Entry | null = null;
let run = 0;

const silence = () => { audio?.pause(); TextToSpeech.stop().catch(() => {}); };
const after = (b: number, c: number): [number, number] | null =>
  c + 1 < bible![b].length ? [b, c + 1] : b < 65 ? [b + 1, 0] : null;

export async function play(book: number, chapter: number, verse = 1) {
  if (!bible) return;
  const id = ++run;
  silence();
  set({ mode: "playing", book, chapter, verse, verses: bible[book][chapter].length, time: 0, duration: 0, recorded: false });
  const m = (await getManifest(book)).find((e) => e.chapter === chapter + 1);
  if (id !== run) return;
  if (m) await playRecording(book, m, verse, id); else await playVoice(book, chapter, verse, id);
}

async function playRecording(book: number, m: Entry, verse: number, id: number) {
  entry = m;
  const a = (audio ??= new Audio());
  const saved = readJson<Record<string, true>>("audioDl", {});
  try { a.src = saved[`${book}.${m.chapter}`] ? await localSrc(book, m.chapter) : remoteUrl(book, m.file); }
  catch { a.src = remoteUrl(book, m.file); }
  if (id !== run) return;
  a.playbackRate = state.rate;
  set({ recorded: true, duration: m.seconds });
  a.onloadedmetadata = () => {
    set({ duration: a.duration || m.seconds });
    if (verse > 1) a.currentTime = m.starts[verse - 1] ?? 0;
  };
  a.ontimeupdate = () => {
    let v = 0;
    m.starts.forEach((s, i) => { if (a.currentTime >= s) v = i + 1; });
    set({ time: a.currentTime, ...(v && v !== state.verse ? { verse: v } : {}) });
  };
  a.onended = () => {
    if (id !== run) return;
    const next = after(state.book, state.chapter);
    if (next) play(next[0], next[1], 1); else set({ mode: "idle" });
  };
  a.onerror = () => { logError("audio", "Audio failed to load", a.src.split("/").pop()); if (id === run) set({ mode: "idle" }); };
  try { await a.play(); } catch (e) { logError("audio", e); if (id === run) set({ mode: "idle" }); }
}

// No recording for this chapter yet: read it with the phone's voice
async function playVoice(book: number, chapter: number, verse: number, id: number) {
  set({ mode: "tts" });
  const voice = readJson("voice", "");
  let vi = -1;
  if (voice) { try { vi = ((await TextToSpeech.getSupportedVoices()).voices as { voiceURI: string }[]).findIndex((v) => v.voiceURI === voice); } catch { /* ignore */ } }
  let b = book, c = chapter, from = verse;
  try {
    while (run === id) {
      for (let v = from; v <= bible![b][c].length; v++) {
        if (run !== id) return;
        set({ book: b, chapter: c, verse: v, verses: bible![b][c].length });
        await TextToSpeech.speak({ text: bible![b][c][v - 1], lang: "en-US", rate: state.rate, ...(vi >= 0 ? { voice: vi } : {}) });
      }
      from = 1;
      const next = after(b, c);
      if (!next) break;
      [b, c] = next;
    }
  } catch (e) { logError("tts", e); }
  if (run === id) set({ mode: "idle" });
}

export const stop = () => { run++; silence(); set({ mode: "idle" }); };
export const pause = () => { if (state.mode === "playing") { audio?.pause(); set({ mode: "paused" }); } };
export const resume = () => { if (state.mode === "paused") { audio?.play(); set({ mode: "playing" }); } };
export const toggle = () => {
  if (state.mode === "playing") pause();
  else if (state.mode === "paused") resume();
  else if (state.mode === "tts") stop();
  else play(state.book, state.chapter, state.verse);
};

export function jump(verse: number) {
  const v = Math.max(1, Math.min(state.verses, verse));
  if (state.recorded && entry && audio) { audio.currentTime = entry.starts[v - 1] ?? 0; set({ verse: v }); }
  else play(state.book, state.chapter, v);
}
export function nextVerse() {
  if (state.verse < state.verses) return jump(state.verse + 1);
  const next = after(state.book, state.chapter);
  if (next) play(next[0], next[1], 1);
}
export function prevVerse() {
  if (state.recorded && entry && audio && audio.currentTime - (entry.starts[state.verse - 1] ?? 0) > 3) return jump(state.verse);
  if (state.verse > 1) return jump(state.verse - 1);
  const b = state.chapter > 0 ? state.book : state.book - 1;
  if (b >= 0) play(b, state.chapter > 0 ? state.chapter - 1 : bible![b].length - 1, 1);
}
export const seek = (seconds: number) => { if (audio) audio.currentTime = seconds; };
export function setRate(rate: number) {
  localStorage.setItem("rate", JSON.stringify(rate));
  if (audio) audio.playbackRate = rate;
  set({ rate });
}

// Media notification (status bar and lock screen) that mirrors the player
const quiet = (p: Promise<unknown>) => { p.catch((e) => logError("media-session", e)); };
const onAction = (action: "play" | "pause" | "stop" | "previoustrack" | "nexttrack", run: () => void) =>
  quiet(MediaSession.setActionHandler({ action }, run));

onAction("play", () => resume());
// The phone's voice can't pause mid-verse, so pause stops it
onAction("pause", () => { if (state.mode === "tts") stop(); else pause(); });
onAction("stop", () => stop());
onAction("previoustrack", () => prevVerse());
onAction("nexttrack", () => nextVerse());

let shownTitle = "";
let shownStatus = "none";
let shownSecond = -1;
listeners.add(() => {
  const { mode, book, chapter, verse, recorded, time, duration, rate } = state;
  const status = mode === "idle" ? "none" : mode === "paused" ? "paused" : "playing";
  const title = `${BOOKS[book]} ${chapter + 1}:${verse}`;
  if (status === "none") shownTitle = "";
  if (status !== "none" && title !== shownTitle) {
    shownTitle = title;
    quiet(MediaSession.setMetadata({ title, artist: "Lampstand", album: "King James Version" }));
  }
  if (status !== shownStatus) {
    shownStatus = status;
    quiet(MediaSession.setPlaybackState({ playbackState: status }));
  }
  if (status !== "none" && recorded && duration > 0 && Math.floor(time) !== shownSecond) {
    shownSecond = Math.floor(time);
    quiet(MediaSession.setPositionState({ duration, position: Math.min(time, duration), playbackRate: rate }));
  }
});
