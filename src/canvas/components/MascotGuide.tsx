import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Mascot, MascotPose } from './Mascot';

export interface GuideLine {
  nodeId: string; // the card it pops up on
  pose: MascotPose;
  text: string;
}

interface Props {
  line: GuideLine | null; // null: nobody is working right now, so it ducks away
  canvas: HTMLElement | null;
  zoom: number; // the canvas zoom: the mascot keeps its size relative to the cards
  onClose?: () => void; // shown only for lines that stay up (after a request), not while it narrates
}

type Box = { x: number; y: number; w: number; h: number };
const GAP = 8;
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

// The mascot pops up on the card doing the work and says what is happening next to it.
// Drawn over the canvas at screen size, so it stays readable however far the view is zoomed out.
// The bubble takes whichever spot (right, above, left, below) covers the least of the cards and panels.
const OUT_MS = 200; // keep in step with .guide.is-out in workbench.css

// Moving between cards: duck down behind the card it is on, then pop up from behind the next one.
// While it ducks it still shows the old line; the new one mounts fresh, so its pop-up plays.
export const MascotGuide: React.FC<Props> = ({ line, ...rest }) => {
  const [shown, setShown] = useState<GuideLine | null>(line);
  const [leaving, setLeaving] = useState(false);
  const key = line ? line.nodeId + line.pose : '';
  const shownKey = shown ? shown.nodeId + shown.pose : '';
  useEffect(() => {
    if (key === shownKey) {
      setLeaving(false);
      if (line && shown && line.text !== shown.text) setShown(line); // same card, new words (the line counter)
      return;
    }
    if (!shown) return setShown(line);
    setLeaving(true);
    const t = window.setTimeout(() => {
      setLeaving(false);
      setShown(line);
    }, OUT_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, line?.text]);
  if (!shown) return null;
  return <GuideView key={shownKey} line={shown} leaving={leaving} {...rest} />;
};

const GuideView: React.FC<Omit<Props, 'line'> & { line: GuideLine; leaving: boolean }> = ({ line, leaving, canvas, zoom, onClose }) => {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ mx: number; my: number; bx: number; by: number } | null>(null);
  const peeking = line.pose === 'peek';
  // peek image is 1.6 wide per 1 tall; a full pose is about as wide as tall
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const size = Math.round(peeking ? clamp(56 * zoom, 22, 40) : clamp(84 * zoom, 40, 72));

  useLayoutEffect(() => {
    const target = canvas?.querySelector<HTMLElement>(`[data-node-wrap="${line.nodeId}"] .nc, [data-node-wrap="${line.nodeId}"] .bm-bezel`);
    const bubble = bubbleRef.current;
    if (!canvas || !target || !bubble) return setPos(null);
    const c = canvas.getBoundingClientRect();
    const rel = (r: DOMRect): Box => ({ x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height });
    const t = rel(target.getBoundingClientRect());
    const w = bubble.offsetWidth;
    const h = bubble.offsetHeight;

    // peeking: centred on the card's top edge, only the fingertips over it. Standing: on its top-right corner.
    const mw = peeking ? size * 1.6 : size * 0.95;
    // on Bukesh's laptop it stands on the desk, where nothing else is drawn
    const onMonitor = target.classList.contains('bm-bezel');
    const desk = t.y + t.h + 32 * zoom; // the laptop's base and a little air at zoom 1
    const mx = peeking ? t.x + (t.w - mw) / 2 : onMonitor ? t.x + t.w - mw * 0.35 : t.x + t.w - mw * 0.3;
    const my = peeking ? t.y - size + Math.max(2, size * 0.08) : onMonitor ? desk - size : t.y - size + 4;
    const candidates = [
      { bx: mx + mw + GAP, by: my }, // right
      { bx: mx, by: my - h - GAP }, // above
      { bx: mx + mw - w, by: my - h - GAP }, // above, to the left
      { bx: mx - w - GAP, by: my }, // left
      { bx: t.x, by: t.y + t.h + GAP }, // below the card
      { bx: t.x + t.w - w, by: t.y + t.h + GAP } // below, right-aligned
    ];
    const obstacles = [...canvas.querySelectorAll<HTMLElement>('.nc, .bm, .dock, .trace, .hint-card, .guide')].map((e) => rel(e.getBoundingClientRect()));
    const cost = (b: { bx: number; by: number }) => {
      const box = { x: b.bx, y: b.by, w, h };
      const outside = w * h - overlap(box, { x: 0, y: 0, w: c.width, h: c.height });
      return obstacles.reduce((s, o) => s + overlap(box, o), 0) + outside * 4;
    };
    const best = candidates.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    // on a phone no spot may be fully inside: slide the best one in rather than cut the words off
    const next = { mx, my, bx: Math.round(clamp(best.bx, GAP, Math.max(GAP, c.width - w - GAP))), by: Math.round(clamp(best.by, GAP, Math.max(GAP, c.height - h - GAP))) };
    setPos((p) => (p && p.mx === next.mx && p.my === next.my && p.bx === next.bx && p.by === next.by ? p : next));
  });

  return (
    <>
      <div className={`guide ${peeking ? 'is-peek' : ''} ${leaving ? 'is-out' : ''}`} style={pos ? { left: pos.mx, top: pos.my, width: Math.round(size * (peeking ? 1.6 : 0.95)), height: size } : { visibility: 'hidden' }}>
        <Mascot pose={line.pose} size={size} />
      </div>
      <div
        className={`guide-bubble ${leaving ? 'is-out' : ''}`}
        ref={bubbleRef}
        role="status"
        style={pos ? { left: pos.bx, top: pos.by } : { visibility: 'hidden', left: 0, top: 0 }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <span>{line.text}</span>
        {onClose && (
          <button className="icon-btn icon-btn-sm" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        )}
      </div>
    </>
  );
};
