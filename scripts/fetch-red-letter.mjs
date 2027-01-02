// Build a compact, offline red-letter map for the packaged KJV Bible.
// Source markup: nolanbaxter/kjv-bible (CC0-1.0), Pure Cambridge Edition.
// We align its manually marked Jesus-speech tokens to Lampstand's KJV text so
// minor edition differences cannot shift character offsets or colour narration.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const SOURCE = "https://raw.githubusercontent.com/nolanbaxter/kjv-bible/main/books";
const BOOKS = [
  ["Matthew", "matthew", 39],
  ["Mark", "mark", 40],
  ["Luke", "luke", 41],
  ["John", "john", 42],
  ["Acts", "acts", 43],
  ["1 Corinthians", "1_corinthians", 45],
  ["2 Corinthians", "2_corinthians", 46],
  ["Revelation", "revelation", 65],
];

async function fetchJson(url, attempts = 5) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 700 * attempt));
    }
  }
  throw lastError;
}

function markedTokens(marked) {
  const plain = [];
  const redChars = [];
  let red = false;
  for (const ch of marked) {
    if (ch === "{") { red = true; continue; }
    if (ch === "}") { red = false; continue; }
    if (ch === "[" || ch === "]") continue;
    plain.push(ch);
    redChars.push(red);
  }
  if (red) throw new Error("Unclosed red-letter marker in source verse");
  const text = plain.join("");
  const tokens = [];
  const pattern = /[A-Za-z0-9]+(?:[’'][A-Za-z0-9]+)*/g;
  for (const match of text.matchAll(pattern)) {
    const start = match.index;
    tokens.push({
      value: match[0].toLowerCase().replaceAll("’", "'"),
      start,
      end: start + match[0].length,
      red: redChars.slice(start, start + match[0].length).some(Boolean),
    });
  }
  return tokens;
}

function plainTokens(text) {
  const tokens = [];
  const pattern = /[A-Za-z0-9]+(?:[’'][A-Za-z0-9]+)*/g;
  for (const match of text.matchAll(pattern)) {
    tokens.push({
      value: match[0].toLowerCase().replaceAll("’", "'"),
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return tokens;
}

// LCS maps source words to the actual Lampstand verse, avoiding brittle offsets
// when spelling, punctuation, or translator-italic conventions differ.
function align(source, target) {
  const n = source.length, m = target.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = source[i].value === target[j].value
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (source[i].value === target[j].value) {
      pairs.push([i, j]); i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

const bible = JSON.parse(await readFile("public/kjv.json", "utf8"));
const result = {};
let markedVerseCount = 0;
let mappedVerseCount = 0;
let skippedVerseCount = 0;

for (const [bookName, slug, bookIndex] of BOOKS) {
  const sourceBook = await fetchJson(`${SOURCE}/${slug}.json`);
  for (const [chapterNumber, sourceChapter] of Object.entries(sourceBook.chapters)) {
    const targetChapter = bible[bookIndex]?.[Number(chapterNumber) - 1];
    if (!targetChapter) continue;
    for (const [verseNumber, markedText] of Object.entries(sourceChapter)) {
      const source = markedTokens(markedText);
      const redTotal = source.filter((token) => token.red).length;
      if (!redTotal) continue;
      markedVerseCount++;

      const targetText = targetChapter[Number(verseNumber) - 1];
      if (typeof targetText !== "string") { skippedVerseCount++; continue; }
      const target = plainTokens(targetText);
      const pairs = align(source, target);
      const matchedRed = pairs.filter(([sourceIndex]) => source[sourceIndex].red).length;
      const overallCoverage = pairs.length / Math.max(source.length, target.length, 1);
      const redCoverage = matchedRed / redTotal;

      // Conservative fallback: never guess if this edition's wording diverges.
      if (overallCoverage < 0.65 || redCoverage < 0.6 || !matchedRed) {
        skippedVerseCount++;
        continue;
      }

      const redTarget = new Set(
        pairs.filter(([sourceIndex]) => source[sourceIndex].red).map(([, targetIndex]) => targetIndex),
      );
      const ranges = [];
      for (let index = 0; index < target.length; index++) {
        if (!redTarget.has(index)) continue;
        const token = target[index];
        const previous = ranges[ranges.length - 1];
        if (previous && index > 0 && redTarget.has(index - 1)) {
          // Merge consecutive red words, including the intervening spaces and punctuation.
          previous[1] = token.end;
        } else {
          ranges.push([token.start, token.end]);
        }
      }

      // Word alignment determines the speech boundaries, then absorb punctuation
      // and symbols attached to those boundaries so quotes, commas, colons,
      // question marks, and similar marks share the spoken words' red styling.
      for (const range of ranges) {
        let [start, end] = range;
        let left = start;
        while (left > 0 && /\\s/u.test(targetText[left - 1])) left--;
        if (left > 0 && /[^\\p{L}\\p{N}\\s]/u.test(targetText[left - 1])) {
          while (left > 0 && /[^\\p{L}\\p{N}\\s]/u.test(targetText[left - 1])) left--;
          range[0] = left;
        }
        let right = end;
        while (right < targetText.length && /\\s/u.test(targetText[right])) right++;
        if (right < targetText.length && /[^\\p{L}\\p{N}\\s]/u.test(targetText[right])) {
          while (right < targetText.length && /[^\\p{L}\\p{N}\\s]/u.test(targetText[right])) right++;
          range[1] = right;
        }
      }
      if (ranges.length) {
        result[`${bookName} ${chapterNumber}:${verseNumber}`] = ranges;
        mappedVerseCount++;
      }
    }
  }
}

await mkdir("public", { recursive: true });
await writeFile("public/red-letter.json", JSON.stringify(result));
console.log(`Red-letter map ready: ${mappedVerseCount}/${markedVerseCount} marked verses mapped; ${skippedVerseCount} conservatively skipped.`);
