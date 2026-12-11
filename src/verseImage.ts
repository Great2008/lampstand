import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src;
});

export async function shareImage(text: string, reference: string) {
  const S = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const x = canvas.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const color = css.getPropertyValue("--menu-bg").trim() || "#0B5D3B";
  const gold = css.getPropertyValue("--menu-accent").trim() || "#D4AF37";
  await document.fonts.load("600 40px Montserrat");
  const [bg, crest] = await Promise.all([load("/bg.jpg"), load("/crest.png")]);

  const h = (S * bg.height) / bg.width;
  x.drawImage(bg, 0, S - h, S, h);
  x.globalAlpha = 0.82; x.fillStyle = color; x.fillRect(0, 0, S, S); x.globalAlpha = 1;
  x.textAlign = "center";

  // Shrink the text until it fits
  let size = 58, lines: string[] = [];
  for (; size >= 22; size -= 2) {
    x.font = `${size}px Montserrat`;
    lines = [""];
    for (const word of text.split(" ")) {
      const next = `${lines[lines.length - 1]} ${word}`.trim();
      if (x.measureText(next).width > 900) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    if (lines.length * size * 1.5 <= 600) break;
  }
  const top = 450 - (lines.length * size * 1.5) / 2;
  x.fillStyle = "#FFFFFF";
  lines.forEach((l, i) => x.fillText(l, S / 2, top + (i + 1) * size * 1.5));
  x.fillStyle = gold;
  x.font = "600 40px Montserrat";
  x.fillText(`${reference} (KJV)`, S / 2, 850);
  x.drawImage(crest, S / 2 - 55, 900, 110, 110);

  const file = await Filesystem.writeFile({
    path: "lampstand-verse.png", directory: Directory.Cache, data: canvas.toDataURL("image/png").split(",")[1],
  });
  await Share.share({ files: [file.uri] });
}
