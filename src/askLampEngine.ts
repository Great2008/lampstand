import { BOOKS } from "./books";
import type { Bible } from "./store";
import type { AskLampMessage } from "./askLampStore";
import type { Entry } from "./dictionary";

export type HymnRecord = {
  number: number;
  title: string;
  chorus?: string;
  verses: { verse: number | string; text: string }[];
};
export type AskLampResult = Pick<AskLampMessage, "text" | "passages" | "hymns" | "action" | "needsConnection" | "dictionary">;

const NAVIGATION: { terms: string[]; label: string; screen: string }[] = [
  { terms: ["open bible", "bible reader", "read bible"], label: "Open Bible", screen: "bible" },
  { terms: ["hymn", "hymnal", "worship song", "song about"], label: "Open Hymns", screen: "hymns" },
  { terms: ["dictionary", "meaning of a bible word"], label: "Open Dictionary", screen: "dictionary" },
  { terms: ["daily word", "devotional", "daily devotional"], label: "Open Daily Word", screen: "devotional" },
  { terms: ["prayer journal", "my prayers", "prayer notes"], label: "Open Prayer Journal", screen: "prayer" },
  { terms: ["bible maps", "maps"], label: "Open Bible Maps", screen: "maps" },
  { terms: ["bible quiz", "quiz"], label: "Open Bible Quiz", screen: "quiz" },
  { terms: ["reading plan", "bible plan", "plans"], label: "Open Reading Plans", screen: "plans" },
  { terms: ["downloads", "offline audio", "audio downloads"], label: "Open Audio Downloads", screen: "downloads" },
  { terms: ["saved verses", "bookmarks", "saved"], label: "Open Saved Items", screen: "saved" },
];

function normalize(value: string) {
  return value.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9: .]/g, " ").replace(/\s+/g, " ").trim();
}

function parseReference(query: string): { book: number; chapter: number; verse: number } | null {
  for (const [book, title] of BOOKS.entries()) {
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = query.match(new RegExp(`(?:^|\\b)${escaped}\\s+(\\d+)(?:\\s*:\\s*(\\d+))?\\b`, "i"));
    if (!match) continue;
    return { book, chapter: Number(match[1]) - 1, verse: Number(match[2] || 0) };
  }
  return null;
}
function findNavigation(query: string) {
  return NAVIGATION.find((item) => item.terms.some((term) => query.includes(term)));
}

function extractBibleTerm(query: string): string | null {
  const patterns = [
    /^(?:please )?(?:explain|define|describe) (?:the biblical term |the bible term |the word )?(.+?)$/,
    /^(?:what does|what is the meaning of) (?:the word )?(.+?) mean\\??$/,
    /^(?:meaning of|definition of) (?:the word )?(.+?)$/,
    /^what is (?:the biblical meaning of |the bible meaning of |the meaning of )(.+?)\\??$/,
  ];
  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match?.[1]) { const term = match[1].replace(/[?.!]+$/g, '').trim(); if (term && !parseReference(term)) return term; }
  }
  return null;
}

function lookupDictionary(term: string, dictionary: Entry[]) {
  const needle = normalize(term);
  return dictionary.find(([word]) => normalize(word) === needle)
    ?? dictionary.find(([word]) => normalize(word).startsWith(needle))
    ?? dictionary.find(([word]) => normalize(word).includes(needle));
}

function searchBible(query: string, bible: Bible) {
  const ignored = new Set(["the", "and", "for", "with", "about", "what", "where", "show", "find", "give", "me", "does", "bible", "scripture", "scriptures", "verse", "verses", "please", "tell", "talk"]);
  const terms = normalize(query).split(" ").filter((word) => word.length > 2 && !ignored.has(word));
  if (!terms.length) return [];
  const hits: { book: number; chapter: number; verse: number; text: string; score: number }[] = [];
  bible.forEach((chapters, b) => chapters.forEach((verses, c) => verses.forEach((text, v) => {
    const haystack = normalize(text);
    const score = terms.reduce((total, term) => total + (haystack.includes(term) ? (haystack.split(term).length - 1) : 0), 0);
    if (score > 0) hits.push({ book: b, chapter: c, verse: v, text, score });
  })));
  return hits.sort((a, b) => b.score - a.score).slice(0, 8);
}

function searchHymns(query: string, hymns: HymnRecord[]) {
  const terms = normalize(query).split(" ").filter((word) => word.length > 2 && !["find", "show", "hymn", "hymns", "song", "songs", "about", "the", "please"].includes(word));
  if (!terms.length) return [];
  return hymns.map((hymn) => {
    const text = normalize([hymn.title, hymn.chorus || "", ...hymn.verses.map((v) => v.text)].join(" "));
    const score = terms.reduce((sum, term) => sum + (text.includes(term) ? 1 : 0), 0);
    return { hymn, score };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 5).map(({ hymn }) => hymn);
}

export function answerOffline(queryText: string, bible: Bible, hymns: HymnRecord[], dictionary: Entry[] = []): AskLampResult {
  const query = normalize(queryText);
  if (!query) return { text: "Ask me about a Bible passage, a hymn, or a feature in Lampstand." };

  const reference = parseReference(query);
  if (reference && bible[reference.book]?.[reference.chapter]) {
    const verses = bible[reference.book][reference.chapter];
    const start = reference.verse > 0 ? reference.verse - 1 : 0;
    const selected = verses.slice(start, Math.min(verses.length, start + (reference.verse > 0 ? 1 : 5)));
    const passages = selected.map((text, index) => ({
      reference: `${BOOKS[reference.book]} ${reference.chapter + 1}:${start + index + 1}`,
      text,
    }));
    return {
      text: reference.verse > 0
        ? "Here is the passage you requested from the King James Version."
        : "Here are the opening verses of that chapter. You can open the chapter to continue reading.",
      passages,
      action: { label: "Read in Lampstand", screen: "bible", book: reference.book, chapter: reference.chapter, verse: reference.verse },
    };
  }

  const bibleTerm = extractBibleTerm(query);
  if (bibleTerm) {
    const entry = lookupDictionary(bibleTerm, dictionary);
    const hits = searchBible(bibleTerm, bible);
    const passages = hits.slice(0, 5).map((hit) => ({
      reference: `${BOOKS[hit.book]} ${hit.chapter + 1}:${hit.verse + 1}`,
      text: hit.text,
    }));
    if (entry || passages.length) return {
      text: `Here is what I found about “${bibleTerm}” using the offline dictionary and your King James Bible. The dictionary entry is a historical reference; compare the cited verses and read them in context.`,
      dictionary: entry ? { term: entry[0], definition: entry[1] } : undefined,
      passages,
    };
    return { text: `I couldn't find “${bibleTerm}” in the dictionary or the installed King James Bible. Try another spelling or a shorter form of the term.` };
  }

  const navigation = findNavigation(query);
  if (navigation) return {
    text: `I can take you there. ${navigation.label} is available offline in Lampstand.`,
    action: { label: navigation.label, screen: navigation.screen },
  };

  const hymnResults = searchHymns(query, hymns);
  if (hymnResults.length && (query.includes("hymn") || query.includes("song") || hymnResults[0].title.toLowerCase().split(" ").some((word) => query.includes(word)))) {
    return {
      text: "I found these hymns in your offline collection.",
      hymns: hymnResults.map((h) => ({ number: h.number, title: h.title })),
      action: { label: "Open Hymns", screen: "hymns" },
    };
  }

  const passageHits = searchBible(queryText, bible);
  if (passageHits.length) {
    const passages = passageHits.slice(0, 5).map((hit) => ({
      reference: `${BOOKS[hit.book]} ${hit.chapter + 1}:${hit.verse + 1}`,
      text: hit.text,
    }));
    return {
      text: "I found these related passages in your offline King James Bible. Read them in context to explore the topic further.",
      passages,
      action: { label: "Open first passage", screen: "bible", book: passageHits[0].book, chapter: passageHits[0].chapter, verse: passageHits[0].verse + 1 },
    };
  }

  return {
    text: "I couldn't find a reliable answer in the content currently stored on this device. I can stay offline, or you can choose to connect for additional help. Your question will not be sent anywhere unless you approve.",
    needsConnection: true,
  };
}
