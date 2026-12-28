// Cross-references (OpenBible.info, CC BY) and Easton's Dictionary (public domain)
import { mkdir, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process";

const get = async (url, attempts = 5) => {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
      lastError = new Error(`Download failed ${res.status}: ${url}`);
    } catch (error) { lastError = error; }
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
  }
  throw lastError;
};

const IDS = "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split(" ");
const ref = (s) => { const [b, c, v] = s.split("."); return [IDS.indexOf(b), c - 1, Number(v)]; };

const zip = await get("https://a.openbible.info/data/cross-references.zip");
await writeFile("xref.zip", Buffer.from(await zip.arrayBuffer()));
const text = execSync("unzip -p xref.zip", { maxBuffer: 1e8 }).toString();

const all = IDS.map(() => ({}));
for (const line of text.split("\n").slice(1)) {
  const [from, to, votes] = line.split("\t");
  if (!to || Number(votes) < 1) continue;
  const [b, c, v] = ref(from);
  const t = ref(to.split("-")[0]);
  if (b < 0 || t[0] < 0) continue;
  (all[b][`${c}.${v}`] ??= []).push([...t, Number(votes)]);
}
await mkdir("public/xref", { recursive: true });
for (const [b, verses] of all.entries()) {
  for (const k in verses) verses[k] = verses[k].sort((x, y) => y[3] - x[3]).slice(0, 6).map((x) => x.slice(0, 3));
  await writeFile(`public/xref/${b}.json`, JSON.stringify(verses));
}

const dict = await get("https://huggingface.co/datasets/JWBickel/BibleDictionaries/resolve/main/Easton's%20Bible%20Dictionary.jsonl");
const entries = (await dict.text()).split("\n").filter(Boolean).map((l) => {
  const e = JSON.parse(l);
  return [e.term, e.definitions.join("\n\n").replace(/\[\d+\]/g, "")];
});
await writeFile("public/dictionary.json", JSON.stringify(entries));
console.log(`Study data ready: ${entries.length} dictionary entries`);
