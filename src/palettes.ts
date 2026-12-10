// name, light bg, light accent, dark bg, gold, menu bg
const LIST = [
  ["Emerald", "#F8F4E3", "#0B5D3B", "#08261A", "#D4AF37", "#0B5D3B"],
  ["Royal Blue", "#F8F4E3", "#0B3D91", "#07162F", "#E5C15B", "#0B3D91"],
  ["Royal Purple", "#F8F4E3", "#6A0DAD", "#1D0830", "#E7C76A", "#6A0DAD"],
  ["Burgundy", "#F8F4E3", "#8B1A1A", "#260B0B", "#D4AF37", "#8B1A1A"],
  ["Classic Brown", "#F8F4E3", "#7A4A1F", "#22150A", "#E2B65B", "#7A4A1F"],
  ["Ivory", "#F8F4E3", "#B58A35", "#1F1B10", "#B58A35", "#5C4518"],
  ["Midnight", "#F8F4E3", "#1F1F1F", "#1F1F1F", "#D4AF37", "#1F1F1F"],
  ["Ocean Teal", "#F8F4E3", "#0F8B8D", "#062728", "#E5C15B", "#0F8B8D"],
  ["Golden", "#FFFBEA", "#B8860B", "#2A1F03", "#FFF0B3", "#8A6508"],
  ["Black & White", "#FFFFFF", "#000000", "#000000", "#FFFFFF", "#000000"],
];

export const PALETTES = LIST.map((p) => p[0]);
export const swatch = (name: string) => LIST.find((p) => p[0] === name)![5];

export function applyPalette(name: string) {
  const [n, lbg, lacc, dbg, gold, menu] = LIST.find((p) => p[0] === name) ?? LIST[0];
  const mono = n === "Black & White";
  const vars = {
    "--l-bg": lbg, "--l-fg": mono ? "#000000" : "#1A1A14", "--l-acc": lacc,
    "--d-bg": dbg, "--d-fg": mono ? "#FFFFFF" : "#F8F4E3", "--d-acc": gold,
    "--gold": gold === "#FFFFFF" ? "#888888" : gold,
    "--tint": mono ? "#88888855" : `${gold}55`,
    "--menu-bg": menu,
    "--hue": mono ? "#00000000" : `${menu}1F`,
    "--photo-filter": mono ? "grayscale(1)" : "none", "--menu-text": "#FFFFFF", "--menu-accent": gold,
  };
  Object.entries(vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
}
