import { useState } from "react";
import { BOOKS } from "./books";
import type { GoTo } from "./store";

type Pt = [string, number, number]; // name, lat, lon
const SEA: [number, number][] = [[9,32.5],[9,43.5],[10.3,43.5],[11,42.4],[12.2,41.7],[13.3,41.2],[14.1,40.8],[14.9,40.1],[15.7,39.9],[16.1,38.9],[15.8,38],[16.5,38.5],[17,39.1],[16.6,39.6],[17.1,40.5],[18.5,40.15],[19.4,40.4],[20,39.7],[20.6,38.8],[21.1,37.6],[21.6,36.8],[22.4,36.5],[23,36.5],[23.1,37.4],[23.9,38],[23.3,38.9],[22.9,40.1],[23,40.6],[24.4,40.9],[26,40.8],[26.2,40.1],[26.4,39.3],[26.7,38.4],[27.2,37.7],[27.3,37],[28.2,36.7],[29,36.6],[30.5,36.2],[31.5,36.6],[33,36.1],[34.5,36.7],[35.8,36.6],[35.9,35.8],[35.5,33.9],[35.2,33],[34.9,32.1],[34.2,31.3],[32.5,31.2],[30,31],[28,31],[25,31.6],[20,32],[15,32.5]];
const ISLANDS: [number, number][][] = [
  [[32.3,34.9],[32.9,34.6],[33.9,34.97],[34.6,35.65],[33.5,35.35],[32.9,35.15],[32.35,35.05]],
  [[23.5,35.3],[24.5,35.4],[26.3,35.2],[26.2,35],[24.5,34.95],[23.6,35.1]],
  [[12.4,38.1],[13.4,38.2],[15.6,38.25],[15.1,37],[14.3,36.7],[12.6,37.6]],
];
const WATER: [number, number][][] = [
  [[32.5,30],[32.6,30],[33.4,28.6],[33.9,27.8],[33,27.8],[32.6,29]],
  [[34.95,29.55],[34.85,29.45],[34.5,28],[34.2,27.8],[35.1,27.8]],
  [[35.55,32.7],[35.7,32.75],[35.65,33],[35.55,32.95]],
  [[35.4,31.2],[35.55,31.25],[35.58,31.75],[35.45,31.8]],
];

const MAPS = [
  { title: "The Exodus", ref: [1, 11], bounds: [30, 37, 27.8, 32.2] as const, stops: [["Rameses",30.8,31.8],["Succoth",30.6,32.3],["Sinai",28.54,33.97],["Kadesh",30.65,34.42],["Nebo",31.77,35.72]] as Pt[] },
  { title: "Jesus’ ministry", ref: [39, 3], bounds: [34.6, 36.2, 31.4, 33.2] as const, stops: [["Bethlehem",31.7,35.2],["Jordan",31.84,35.55],["Nazareth",32.7,35.3],["Cana",32.75,35.34],["Capernaum",32.88,35.58],["Sychar",32.21,35.28],["Jerusalem",31.78,35.22]] as Pt[] },
  { title: "Paul’s first journey", ref: [43, 12], bounds: [31.5, 37, 34, 39] as const, stops: [["Antioch",36.2,36.2],["Salamis",35.2,33.9],["Paphos",34.8,32.4],["Perga",36.96,30.85],["Antioch (Pisidia)",38.3,31.2],["Iconium",37.9,32.5],["Lystra",37.6,32.4],["Derbe",37.35,33.3]] as Pt[] },
  { title: "Paul to Rome", ref: [43, 26], bounds: [10, 36, 31.5, 42.5] as const, stops: [["Caesarea",32.5,34.9],["Myra",36.26,29.98],["Fair Havens",34.9,24.8],["Melita",35.9,14.4],["Syracuse",37.07,15.29],["Puteoli",40.82,14.12],["Rome",41.9,12.5]] as Pt[] },
];

export default function Maps({ goTo }: { goTo: GoTo }) {
  const [i, setI] = useState(0);
  const m = MAPS[i], [x0, x1, y0, y1] = m.bounds, W = 360;
  const H = (W * (y1 - y0)) / ((x1 - x0) * Math.cos(((y0 + y1) / 2) * Math.PI / 180));
  const X = (lon: number) => ((lon - x0) / (x1 - x0)) * W;
  const Y = (lat: number) => ((y1 - lat) / (y1 - y0)) * H;
  const poly = (p: [number, number][]) => p.map(([lon, lat]) => `${X(lon)},${Y(lat)}`).join(" ");
  return (
    <section>
      <h1>Bible maps</h1>
      {MAPS.map((x, k) => <button key={x.title} aria-pressed={i === k} onClick={() => setI(k)}>{x.title}</button>)}
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", marginTop: 12, borderRadius: 12, background: "#E9DFC2" }}>
        <polygon points={poly(SEA)} fill="#9CC3D5" />
        {WATER.map((w, k) => <polygon key={k} points={poly(w)} fill="#9CC3D5" />)}
        {ISLANDS.map((w, k) => <polygon key={k} points={poly(w)} fill="#E9DFC2" />)}
        <polyline points={m.stops.map((s) => `${X(s[2])},${Y(s[1])}`).join(" ")} fill="none" stroke="#8B1A1A" strokeWidth="2" strokeDasharray="5 3" />
        {m.stops.map((s, k) => (
          <g key={s[0]}>
            <circle cx={X(s[2])} cy={Y(s[1])} r="4" fill="#173D30" />
            <text x={X(s[2]) + 6} y={Y(s[1]) - 5} fontSize="10" fill="#14261F" stroke="#E9DFC2" strokeWidth="2.5" paintOrder="stroke">{k + 1}. {s[0]}</text>
          </g>
        ))}
      </svg>
      <p><small>A simplified map. Places are approximate and routes are drawn as straight lines.</small></p>
      <button onClick={() => goTo(m.ref[0], m.ref[1])}>Read {BOOKS[m.ref[0]]} {m.ref[1] + 1}</button>
    </section>
  );
}
