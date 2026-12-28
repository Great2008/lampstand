import { useEffect, useRef, useState, type ReactNode } from "react";

export type Screen = "bible" | "hymns" | "search" | "saved" | "plans" | "dictionary" | "devotional" | "maps" | "downloads" | "prayer" | "quiz" | "settings" | "ask-lamp";

const I = (d: ReactNode) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

const ALL: { id: Screen; label: string; icon: ReactNode }[] = [
  { id: "bible", label: "Bible", icon: I(<><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13C17 4 14 4.5 12 6z" /><path d="M12 6v13" /></>) },
  { id: "hymns", label: "Hymns", icon: I(<><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>) },
  { id: "search", label: "Search", icon: I(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>) },
  { id: "saved", label: "Saved", icon: I(<path d="M6 3h12v18l-6-4-6 4z" />) },
  { id: "plans", label: "Plans", icon: I(<><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>) },
  { id: "dictionary", label: "Dictionary", icon: I(<><path d="M5 4h14v16H5z" /><path d="M9 9h6M9 13h6" /></>) },
  { id: "devotional", label: "Devotional", icon: I(<><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>) },
  { id: "maps", label: "Maps", icon: I(<><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14M15 6v14" /></>) },
  { id: "prayer", label: "Prayer", icon: I(<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z" />) },
  { id: "quiz", label: "Quiz", icon: I(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 17h.01" /></>) },
  { id: "downloads", label: "Audio", icon: I(<><path d="M12 3v12" /><path d="m7 11 5 5 5-5" /><path d="M5 20h14" /></>) },
  { id: "settings", label: "Settings", icon: I(<><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2.5" /><circle cx="15" cy="17" r="2.5" /></>) },
  { id: "ask-lamp", label: "Ask Lamp", icon: I(<><path d="M12 3a7 7 0 0 0-4 12.7c.8.6 1.3 1.3 1.5 2.3h5c.2-1 .7-1.7 1.5-2.3A7 7 0 0 0 12 3z" /><path d="M9.5 21h5M10 18h4M12 7v4M10 9h4" /></>) },
];

const find = (id: Screen) => ALL.find((i) => i.id === id)!;
const GROUPS = [
  { key: "read", label: "Read", icon: find("bible").icon, items: ["bible", "downloads", "search", "saved", "plans"] as Screen[] },
  { key: "study", label: "Study", icon: find("dictionary").icon, items: ["dictionary", "maps", "quiz"] as Screen[] },
  { key: "worship", label: "Worship", icon: find("hymns").icon, items: ["hymns", "devotional", "prayer"] as Screen[] },
];
type Entry = { key: string; label: string; icon: ReactNode; on: boolean; run: () => void };

const GAP = 44;

function useHideOnScroll(resetKey: string) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setHidden(false);
    const last = new WeakMap<Element, number>();
    const onScroll = (e: Event) => {
      const el = e.target === document ? document.scrollingElement : (e.target as Element);
      if (!el) return;
      const y = el.scrollTop;
      const prev = last.get(el);
      if (prev === undefined) { last.set(el, y); return; }
      if (Math.abs(y - prev) < 8) return;
      setHidden(y > prev && y > 60);
      last.set(el, y);
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", onScroll, { capture: true });
  }, [resetKey]);

  return hidden;
}

const solid = "var(--menu-bg, #173D30)";
const text = "var(--menu-text, #F3EEDC)";
const gold = "var(--menu-accent, #C5A15A)";

export default function FabMenu({ active, onSelect, onAskLamp, lift = false }: { active: Screen; onSelect: (s: Screen) => void; onAskLamp: () => void; lift?: boolean }) {
  const [open, setOpen] = useState(false);
  const scrolledAway = useHideOnScroll(active);
  const hidden = scrolledAway && !open;
  const [group, setGroup] = useState<string | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggered = useRef(false);
  const [holding, setHolding] = useState(false);

  const cancelHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  };

  // Capture the pointer on touch-down. Android can otherwise emit pointerleave
  // when a finger drifts a few pixels, cancelling the timer while the CSS ring
  // continues animating and misleading the user into thinking the hold worked.
  const startHold = (event: React.PointerEvent<HTMLButtonElement>) => {
    cancelHold();
    longPressTriggered.current = false;
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* capture may be unavailable */ }
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      longPressTriggered.current = true;
      setHolding(false);
      setOpen(false);
      setGroup(null);
      onAskLamp();
    }, 3000);
  };

  useEffect(() => () => { if (holdTimer.current) clearTimeout(holdTimer.current); }, []);
  const close = () => { setOpen(false); setGroup(null); };
  const pick = (id: Screen) => { onSelect(id); close(); };
  const current = GROUPS.find((g) => g.key === group);
  const entries: Entry[] = current
    ? [
        { key: "back", label: "Back", icon: I(<path d="M15 6l-6 6 6 6" />), on: false, run: () => setGroup(null) },
        ...current.items.map((id) => ({ key: id, label: find(id).label, icon: find(id).icon, on: active === id, run: () => pick(id) })),
      ]
    : [
        ...GROUPS.map((g) => ({ key: g.key, label: `${g.label} ›`, icon: g.icon, on: g.items.includes(active), run: () => setGroup(g.key) })),
        { key: "settings", label: "Settings", icon: find("settings").icon, on: active === "settings", run: () => pick("settings") },
        { key: "ask-lamp", label: "Ask Lamp", icon: find("ask-lamp").icon, on: active === "ask-lamp", run: () => pick("ask-lamp") },
      ];
  const n = entries.length;

  return (
    <>
      {open && (
        <button aria-label="Close menu" onClick={close}
          style={{ position: "fixed", inset: 0, zIndex: 40, border: 0, background: "rgba(0,0,0,0.5)" }} />
      )}

      <div style={{
        position: "fixed", right: 20, zIndex: 50, width: 56, height: 56,
        bottom: `calc(${lift ? "9.5rem" : "1.25rem"} + env(safe-area-inset-bottom, 0px))`,
        transform: hidden ? "translateY(calc(100% + 2rem + env(safe-area-inset-bottom, 0px)))" : "none",
        opacity: hidden ? 0 : 1,
        visibility: hidden ? "hidden" : "visible",
        transition: "transform .25s ease, opacity .25s ease, visibility .25s",
      }}>
        {entries.map((it, i) => {
          const x = -Math.round(Math.sin(((i + 1) / (n + 1)) * Math.PI) * 30);
          const y = -(i + 1) * GAP;
          return (
            <button
              key={it.key}
              onClick={it.run}
              tabIndex={open ? 0 : -1}
              aria-hidden={!open}
              aria-current={it.on ? "page" : undefined}
              style={{
                position: "absolute", right: 6, bottom: 6, display: "flex", alignItems: "center", gap: 12,
                whiteSpace: "nowrap", padding: "10px 20px 10px 16px", borderRadius: 999,
                border: `1px solid ${gold}`, background: solid, color: it.on ? gold : text,
                font: "600 14px Poppins, sans-serif", boxShadow: "0 6px 16px rgba(0,0,0,.3)",
                transform: open ? `translate(${x}px, ${y}px)` : "scale(0.6)",
                opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none",
                transition: "transform .3s ease-out, opacity .3s ease-out",
                transitionDelay: open ? `${i * 25}ms` : "0ms",
              }}
            >
              <span style={{ color: gold, display: "flex" }}>{it.icon}</span>
              {it.label}
            </button>
          );
        })}

        <button
          onPointerDown={startHold}
          onPointerUp={cancelHold}
          onPointerLeave={() => { /* Pointer capture keeps a small finger drift from cancelling the hold. */ }}
          onPointerCancel={cancelHold}
          onLostPointerCapture={cancelHold}
          onContextMenu={(event) => event.preventDefault()}
          onClick={() => { if (longPressTriggered.current) { longPressTriggered.current = false; return; } open ? close() : setOpen(true); }}
          className={holding ? "fab-holding" : undefined}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          style={{
            position: "relative", display: "grid", placeItems: "center", width: 56, height: 56, padding: 0,
            borderRadius: "50%", border: `2px solid ${gold}`, background: solid, color: text,
            boxShadow: "0 8px 20px rgba(0,0,0,.35)", touchAction: "none", userSelect: "none", WebkitUserSelect: "none",
          }}
        >
          {open
            ? I(<path d="M6 6l12 12M18 6L6 18" />)
            : <img src="/crest.png" alt="" width={34} height={34} style={{ objectFit: "contain", pointerEvents: "none" }} />}
        </button>
      </div>
    </>
  );
}
