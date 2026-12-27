// Downloads the KJV at build time so the app works offline
import { mkdir, writeFile } from "node:fs/promises";

const URL = "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json";
async function fetchWithRetry(url, attempts = 5) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
      lastError = new Error(`Bible download failed: ${response.status}`);
    } catch (error) { lastError = error; }
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
  }
  throw lastError;
}
const res = await fetchWithRetry(URL);
const books = JSON.parse((await res.text()).replace(/^\uFEFF/, ""));
if (books.length !== 66) throw new Error(`Expected 66 books, got ${books.length}`);

// {words} are translator additions (keep); {x: note} are margin notes (drop)
const clean = (v) => v.replace(/\{[^{}]*:[^{}]*\}/g, "").replace(/[{}]/g, "").trim();
const data = books.map((b) => b.chapters.map((c) => c.map(clean)));

await mkdir("public", { recursive: true });
await writeFile("public/kjv.json", JSON.stringify(data));
console.log("KJV ready");
