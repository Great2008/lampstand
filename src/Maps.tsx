import { useMemo, useState } from "react";
import { BOOKS } from "./books";
import type { GoTo } from "./store";
import "./maps-atlas.css";

type Stop = { name: string; lat: number; lon: number; note: string; ref: [number, number] };
type BibleMap = {
  id: string; title: string; era: "Old Testament" | "New Testament";
  summary: string; passage: string; bounds: [number, number, number, number];
  stops: Stop[];
};

// Coordinates are approximate and intended for Bible study, not navigation.
const MAPS: BibleMap[] = [
  { id: "abraham", title: "Abraham's Journey", era: "Old Testament",
    summary: "From Ur and Haran into Canaan, following the journey recorded in Genesis.",
    passage: "Genesis 12–13", bounds: [26, 48, 27, 40], stops: [
      { name: "Ur", lat: 30.96, lon: 46.1, note: "Abraham's family home before the journey.", ref: [0, 11] },
      { name: "Haran", lat: 36.86, lon: 39.03, note: "Terah's family settled here before Abram continued.", ref: [0, 11] },
      { name: "Shechem", lat: 32.21, lon: 35.28, note: "The Lord appeared to Abram in Canaan.", ref: [0, 12] },
      { name: "Bethel", lat: 31.93, lon: 35.22, note: "Abram built an altar and called on the Lord.", ref: [0, 12] },
      { name: "Hebron", lat: 31.53, lon: 35.1, note: "Abram settled near the oaks of Mamre.", ref: [0, 13] },
    ] },
  { id: "exodus", title: "The Exodus", era: "Old Testament",
    summary: "Trace Israel's departure from Egypt and the wilderness journey toward the promised land.",
    passage: "Exodus 12–17; Numbers 20–21; Deuteronomy 34", bounds: [29, 37, 27, 34], stops: [
      { name: "Rameses", lat: 30.8, lon: 31.8, note: "The Israelites set out from Rameses.", ref: [1, 12] },
      { name: "Succoth", lat: 30.6, lon: 32.3, note: "One of the first recorded stages after leaving Egypt.", ref: [1, 12] },
      { name: "Wilderness of Shur", lat: 30.5, lon: 32.8, note: "The wilderness reached after crossing the sea.", ref: [1, 15] },
      { name: "Mount Sinai", lat: 28.54, lon: 33.97, note: "Israel camped here and received the covenant.", ref: [1, 19] },
      { name: "Kadesh-barnea", lat: 30.65, lon: 34.42, note: "A major wilderness encampment.", ref: [3, 13] },
      { name: "Mount Nebo", lat: 31.77, lon: 35.72, note: "Moses viewed the promised land from this mountain.", ref: [4, 34] },
    ] },
  { id: "conquest", title: "Joshua's Conquest", era: "Old Testament",
    summary: "Explore key locations in the crossing of the Jordan and the early campaigns in Canaan.",
    passage: "Joshua 3–8", bounds: [33, 36.5, 30.5, 33.5], stops: [
      { name: "Shittim", lat: 31.86, lon: 35.55, note: "Israel camped here before crossing the Jordan.", ref: [5, 2] },
      { name: "Jordan River", lat: 31.84, lon: 35.55, note: "Israel crossed the Jordan on dry ground.", ref: [5, 3] },
      { name: "Gilgal", lat: 31.86, lon: 35.52, note: "Israel's first camp west of the Jordan.", ref: [5, 4] },
      { name: "Jericho", lat: 31.87, lon: 35.45, note: "The city whose walls fell after Israel obeyed God's instruction.", ref: [5, 6] },
      { name: "Ai", lat: 31.91, lon: 35.27, note: "A city involved in Israel's campaign after Achan's sin.", ref: [5, 8] },
      { name: "Shechem", lat: 32.21, lon: 35.28, note: "Joshua gathered Israel for covenant renewal.", ref: [5, 8] },
    ] },
  { id: "jesus", title: "Jesus' Ministry", era: "New Testament",
    summary: "Visit important places associated with Jesus' life and ministry in Galilee, Samaria and Judea.",
    passage: "Matthew 2–4; John 4; Luke 19–24", bounds: [34.5, 36.2, 31, 33.3], stops: [
      { name: "Bethlehem", lat: 31.7, lon: 35.2, note: "Jesus was born in Bethlehem.", ref: [39, 1] },
      { name: "Nazareth", lat: 32.7, lon: 35.3, note: "Jesus grew up in Nazareth.", ref: [41, 1] },
      { name: "Cana", lat: 32.75, lon: 35.34, note: "Jesus performed his first recorded sign at a wedding.", ref: [42, 2] },
      { name: "Capernaum", lat: 32.88, lon: 35.58, note: "A major centre of Jesus' Galilean ministry.", ref: [39, 4] },
      { name: "Sea of Galilee", lat: 32.82, lon: 35.59, note: "The setting for many teachings and miracles.", ref: [40, 4] },
      { name: "Sychar", lat: 32.21, lon: 35.28, note: "Jesus spoke with the Samaritan woman near Jacob's well.", ref: [42, 4] },
      { name: "Jerusalem", lat: 31.78, lon: 35.22, note: "The city of Jesus' final week, crucifixion and resurrection.", ref: [42, 19] },
    ] },
  { id: "paul1", title: "Paul's First Journey", era: "New Testament",
    summary: "Follow Paul and Barnabas from Antioch through Cyprus and parts of Asia Minor.",
    passage: "Acts 13–14", bounds: [31, 39.5, 29.5, 39.5], stops: [
      { name: "Antioch", lat: 36.2, lon: 36.2, note: "The church sent Paul and Barnabas on their mission.", ref: [43, 13] },
      { name: "Salamis", lat: 35.2, lon: 33.9, note: "The missionaries proclaimed the word in the synagogues.", ref: [43, 13] },
      { name: "Paphos", lat: 34.8, lon: 32.4, note: "Sergius Paulus believed after the encounter with Elymas.", ref: [43, 13] },
      { name: "Perga", lat: 36.96, lon: 30.85, note: "The missionaries arrived in Pamphylia.", ref: [43, 13] },
      { name: "Pisidian Antioch", lat: 38.3, lon: 31.2, note: "Paul preached in the synagogue.", ref: [43, 13] },
      { name: "Iconium", lat: 37.9, lon: 32.5, note: "Many believed, although opposition arose.", ref: [43, 14] },
      { name: "Lystra", lat: 37.6, lon: 32.4, note: "Paul healed a man who had been unable to walk.", ref: [43, 14] },
      { name: "Derbe", lat: 37.35, lon: 33.3, note: "The missionaries preached and made disciples.", ref: [43, 14] },
    ] },
  { id: "paul2", title: "Paul's Second Journey", era: "New Testament",
    summary: "Trace Paul's journey through Asia Minor and across the Aegean into Macedonia and Greece.",
    passage: "Acts 15:36–18:22", bounds: [19, 38, 35, 43], stops: [
      { name: "Antioch", lat: 36.2, lon: 36.2, note: "Paul began the journey with Silas.", ref: [43, 15] },
      { name: "Derbe", lat: 37.35, lon: 33.3, note: "The team revisited believers in the region.", ref: [43, 16] },
      { name: "Troas", lat: 39.75, lon: 26.13, note: "Paul received the vision calling him to Macedonia.", ref: [43, 16] },
      { name: "Philippi", lat: 41.01, lon: 24.28, note: "Lydia and the jailer became notable converts.", ref: [43, 16] },
      { name: "Thessalonica", lat: 40.64, lon: 22.94, note: "Paul reasoned in the synagogue.", ref: [43, 17] },
      { name: "Berea", lat: 40.52, lon: 22.2, note: "The Bereans examined the Scriptures daily.", ref: [43, 17] },
      { name: "Athens", lat: 37.98, lon: 23.72, note: "Paul spoke at the Areopagus.", ref: [43, 17] },
      { name: "Corinth", lat: 37.94, lon: 22.93, note: "Paul stayed and taught for an extended period.", ref: [43, 18] },
    ] },
  { id: "paul3", title: "Paul's Third Journey", era: "New Testament",
    summary: "Follow Paul's strengthening visits and extended ministry in Ephesus.",
    passage: "Acts 18:23–21:17", bounds: [19, 38, 30, 43], stops: [
      { name: "Antioch", lat: 36.2, lon: 36.2, note: "Paul set out after spending time with the church.", ref: [43, 18] },
      { name: "Ephesus", lat: 37.94, lon: 27.34, note: "Paul taught for an extended period and the word spread widely.", ref: [43, 19] },
      { name: "Troas", lat: 39.75, lon: 26.13, note: "Believers gathered and Eutychus was restored to life.", ref: [43, 20] },
      { name: "Miletus", lat: 37.53, lon: 27.28, note: "Paul gave his farewell message to the Ephesian elders.", ref: [43, 20] },
      { name: "Tyre", lat: 33.27, lon: 35.2, note: "Disciples urged Paul not to go to Jerusalem.", ref: [43, 21] },
      { name: "Caesarea", lat: 32.5, lon: 34.9, note: "Agabus warned Paul about what awaited him.", ref: [43, 21] },
      { name: "Jerusalem", lat: 31.78, lon: 35.22, note: "Paul arrived and reported to the church.", ref: [43, 21] },
    ] },
  { id: "rome", title: "Paul's Journey to Rome", era: "New Testament",
    summary: "Explore the voyage from Caesarea through the Mediterranean to Malta and Rome.",
    passage: "Acts 27–28", bounds: [9, 37, 30, 43], stops: [
      { name: "Caesarea", lat: 32.5, lon: 34.9, note: "Paul began his voyage as a prisoner bound for Rome.", ref: [43, 27] },
      { name: "Myra", lat: 36.26, lon: 29.98, note: "The ship changed vessels at Myra.", ref: [43, 27] },
      { name: "Fair Havens", lat: 34.9, lon: 24.8, note: "The ship reached a harbour on Crete.", ref: [43, 27] },
      { name: "Malta", lat: 35.9, lon: 14.4, note: "The shipwreck survivors reached the island.", ref: [43, 28] },
      { name: "Syracuse", lat: 37.07, lon: 15.29, note: "The ship stayed here for three days.", ref: [43, 28] },
      { name: "Puteoli", lat: 40.82, lon: 14.12, note: "Paul met believers before travelling toward Rome.", ref: [43, 28] },
      { name: "Rome", lat: 41.9, lon: 12.5, note: "Paul was allowed to live by himself under guard.", ref: [43, 28] },
    ] },
];

export default function Maps({ goTo }: { goTo: GoTo }) {
  const [selectedId, setSelectedId] = useState("exodus");
  const [activeStop, setActiveStop] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [era, setEra] = useState<"All" | BibleMap["era"]>("All");
  const visibleMaps = useMemo(() => MAPS.filter(m => era === "All" || m.era === era), [era]);
  const selected = MAPS.find(m => m.id === selectedId) ?? MAPS[0];
  const stop = selected.stops[activeStop] ?? selected.stops[0];
  const [west, east, south, north] = selected.bounds;
  const width = 720, height = 440, pad = 24;
  const X = (lon: number) => pad + ((lon - west) / (east - west)) * (width - pad * 2);
  const Y = (lat: number) => height - pad - ((lat - south) / (north - south)) * (height - pad * 2);
  const route = selected.stops.map(s => `${X(s.lon)},${Y(s.lat)}`).join(" ");
  const viewWidth = width / zoom, viewHeight = height / zoom;
  const viewBox = `${(width - viewWidth) / 2} ${(height - viewHeight) / 2} ${viewWidth} ${viewHeight}`;
  const chooseMap = (id: string) => { setSelectedId(id); setActiveStop(0); setZoom(1); };
  const read = (ref: [number, number]) => goTo(ref[0], ref[1] - 1); // refs are book index, chapter number

  return (
    <section className="bible-atlas">
      <h1>Bible Atlas</h1>
      <p>Explore important places and journeys in Scripture. Choose a map, then select a numbered location to learn more.</p>

      <div className="atlas-era" role="group" aria-label="Filter maps by testament">
        {(["All", "Old Testament", "New Testament"] as const).map(item =>
          <button key={item} aria-pressed={era === item} onClick={() => setEra(item)}>{item}</button>
        )}
      </div>

      <div className="atlas-map-list" aria-label="Bible maps">
        {visibleMaps.map(map =>
          <button key={map.id} className="atlas-map-choice" aria-pressed={selectedId === map.id} onClick={() => chooseMap(map.id)}>
            <span>{map.title}</span><small>{map.era}</small>
          </button>
        )}
      </div>

      <div className="atlas-heading">
        <div><h2>{selected.title}</h2><p>{selected.summary}</p></div>
        <div className="atlas-zoom">
          <button aria-label="Zoom in" onClick={() => setZoom(v => Math.min(2.5, +(v + 0.25).toFixed(2)))}>+</button>
          <button aria-label="Zoom out" onClick={() => setZoom(v => Math.max(1, +(v - 0.25).toFixed(2)))}>−</button>
          <button onClick={() => setZoom(1)}>Reset</button>
        </div>
      </div>

      <div className="atlas-map-frame">
        <svg viewBox={viewBox} role="img" aria-label={`${selected.title}, showing ${selected.stops.map(s => s.name).join(", ")}`} className="atlas-svg">
          <rect width="720" height="440" fill="#d8e8e8" />
          <path d={`M ${X(west + (east-west)*.08)} ${Y(south+(north-south)*.08)} Q ${X(west+(east-west)*.3)} ${Y(north)} ${X(west+(east-west)*.55)} ${Y(north-(north-south)*.12)} T ${X(east-(east-west)*.04)} ${Y(south+(north-south)*.18)} L ${X(east)} ${Y(south)} L ${X(west)} ${Y(south)} Z`} fill="#e8dfc6" stroke="#b8a985" strokeWidth="2" />
          <polyline points={route} fill="none" stroke="#9a4638" strokeWidth="4" strokeDasharray="8 7" strokeLinecap="round" strokeLinejoin="round" />
          {selected.stops.map((s, i) =>
            <g key={s.name} role="button" tabIndex={0} aria-label={`Select ${s.name}`}
              onClick={() => setActiveStop(i)}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveStop(i); } }}
              style={{ cursor: "pointer" }}>
              <circle cx={X(s.lon)} cy={Y(s.lat)} r={activeStop === i ? 14 : 11} fill={activeStop === i ? "#b47b27" : "#174b3c"} stroke="#fffaf0" strokeWidth="3" />
              <text x={X(s.lon)} y={Y(s.lat)-19} textAnchor="middle" fontSize="16" fontWeight="700" fill="#24352d" stroke="#f7f0df" strokeWidth="4" paintOrder="stroke">{i+1}</text>
            </g>
          )}
        </svg>
        <div className="atlas-map-caption">Illustrative Bible map · locations and routes are approximate</div>
      </div>

      <div className="atlas-stop-list">
        {selected.stops.map((s, i) =>
          <button key={s.name} className="atlas-stop" aria-pressed={activeStop === i} onClick={() => setActiveStop(i)}>
            <span className="atlas-stop-number">{i+1}</span><span>{s.name}</span><span className="atlas-chevron">›</span>
          </button>
        )}
      </div>

      <div className="atlas-detail" aria-live="polite">
        <small>LOCATION {activeStop+1} OF {selected.stops.length}</small>
        <h3>{stop.name}</h3><p>{stop.note}</p>
        <p><strong>Suggested reading:</strong> {BOOKS[stop.ref[0]]} {stop.ref[1]}</p>
        <button onClick={() => read(stop.ref)}>Read this passage</button>
      </div>

      <div className="atlas-reading">
        <strong>Explore the full account</strong><p>{selected.passage}</p>
        <button onClick={() => read(selected.stops[0].ref)}>Open related Bible passage</button>
      </div>
    </section>
  );
}
