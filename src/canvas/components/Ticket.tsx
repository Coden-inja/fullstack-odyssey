import React from 'react';
import { Check, Download, Share2, X } from 'lucide-react';
import { Mascot } from './Mascot';
import congrats from '../assets/mascot/congrats.png';
import { JOURNEY, ticketStatus } from '../data/journey';
import { PERSONA, TRIP, berthType, DEFAULT_BERTH } from '../data/story';

// Bukesh's e-ticket is the progress meter for the whole game, laid out like a real
// reservation slip: booked on the waitlist (WL 8), the current status climbs with every
// level cleared (RAC with one left), and it ends confirmed with a berth.

const berthText = () => `${TRIP.coach} / ${DEFAULT_BERTH} / ${berthType(DEFAULT_BERTH)}`;
const currentText = (code: string, label: string) => (code === 'CNF' ? `CNF ${berthText()}` : label);
const toneOf = (code: string) => (code === 'CNF' ? 'is-good' : 'is-wait');

// A ticket outline that fills with liquid from left to right, one step per level cleared.
// The wave on the liquid's edge moves only while it is filling, then settles.
const TW = 96;
const TH = 32;
const TICKET_PATH = `M4,0 H${TW - 4} A4,4 0 0 1 ${TW},4 V11 A5,5 0 0 0 ${TW},21 V${TH - 4} A4,4 0 0 1 ${TW - 4},${TH} H4 A4,4 0 0 1 0,${TH - 4} V21 A5,5 0 0 0 0,11 V4 A4,4 0 0 1 4,0 Z`;
// the liquid's leading edge: a vertical wave, two periods taller than the ticket so it can slide
const WAVE = (() => {
  let d = `M-${2 * TW},-16 H0`;
  for (let y = -16; y < TH + 16; y += 8) d += ` Q2.5,${y + 2} 0,${y + 4} Q-2.5,${y + 6} 0,${y + 8}`;
  return `${d} H-${2 * TW} Z`;
})();

export const LiquidTicket: React.FC<{ cleared: number; total: number; scale?: number }> = ({ cleared, total, scale = 1 }) => {
  const id = React.useId();
  const [filling, setFilling] = React.useState(false);
  const prev = React.useRef(cleared);
  React.useEffect(() => {
    if (cleared === prev.current) return;
    prev.current = cleared;
    setFilling(true);
    const t = window.setTimeout(() => setFilling(false), 1600);
    return () => window.clearTimeout(t);
  }, [cleared]);
  const done = cleared >= total;
  const x = done ? TW + 4 : cleared <= 0 ? -4 : (TW * cleared) / total;
  return (
    <svg
      className={`lt ${done ? 'is-done' : ''} ${filling ? 'is-filling' : ''}`}
      width={TW * scale}
      height={TH * scale}
      viewBox={`-1 -1 ${TW + 2} ${TH + 2}`}
      aria-hidden
    >
      <clipPath id={id}>
        <path d={TICKET_PATH} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect className="lt-paper" x="0" y="0" width={TW} height={TH} />
        <g className="lt-level" style={{ transform: `translateX(${x}px)` }}>
          <path className="lt-liquid" d={WAVE} />
        </g>
      </g>
      <line className="lt-perf" x1={TW - 24} y1="4" x2={TW - 24} y2={TH - 4} />
      <path className="lt-edge" d={TICKET_PATH} />
    </svg>
  );
};

export const TicketChip: React.FC<{ cleared: number; total: number; onOpen: () => void }> = ({ cleared, total, onOpen }) => {
  const label = cleared >= total ? 'Bukesh’s ticket: confirmed' : `Bukesh’s ticket: ${cleared} of ${total} levels`;
  return (
    <button className="tk-chip" onClick={onOpen} title={label} aria-label={label}>
      <LiquidTicket cleared={cleared} total={total} />
    </button>
  );
};

export interface TicketProps {
  passed: number[]; // indices of cleared levels
  total: number;
  pnr: string;
  bookedBy?: string;
}

export const TicketCard: React.FC<TicketProps & { onClose: () => void }> = ({ passed, total, bookedBy, onClose }) => {
  const st = ticketStatus(passed.length, total);
  const booking = ticketStatus(0, total);
  const stops = JOURNEY.slice(0, total);
  return (
    <article className="tk" aria-label={`E-ticket, current status ${st.label}`}>
      <header className="tk-head">
        <span>{TRIP.brand} e-ticket</span>
        <button className="icon-btn" onClick={onClose} title="Close" aria-label="Close" autoFocus>
          <X size={18} />
        </button>
      </header>

      <section className="tk-trip">
        <div className="tk-route">
          <span className="tk-city">{TRIP.from}</span>
          <ol className="tk-stops" aria-label={`${passed.length} of ${total} levels cleared`}>
            {stops.map((j, i) => (
              <li key={j.station} className={passed.includes(i) ? 'is-done' : ''} title={`Level ${i + 1}: ${j.station}`} />
            ))}
          </ol>
          <span className="tk-city">{TRIP.to}</span>
        </div>
        <p className="tk-train">
          {TRIP.train} · 3A · Tatkal quota
        </p>
      </section>

      <table className="tk-pax">
        <thead>
          <tr>
            <th>Passenger</th>
            <th>Booking status</th>
            <th>Current status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{PERSONA.name}</td>
            <td className="tk-mono">{booking.label}</td>
            <td className={`tk-mono tk-current ${toneOf(st.code)}`}>{currentText(st.code, st.label)}</td>
          </tr>
        </tbody>
      </table>

      <section className="tk-stub">
        <h3 className="tk-h">Built so far</h3>
        <ol className="tk-built">
          {stops.map(
            (j, i) =>
              passed.includes(i) && (
                <li key={j.station}>
                  <Check size={16} />
                  <span>{j.station}</span>
                </li>
              )
          )}
        </ol>
        <p className="tk-left">
          {total - passed.length} {passed.length ? 'more ' : ''}
          {total - passed.length === 1 ? 'level' : 'levels'} to a confirmed berth.
        </p>
        {bookedBy && <p className="tk-by">Booked by {bookedBy}</p>}
      </section>
    </article>
  );
};

const loadFonts = () => (document as any).fonts?.ready ?? Promise.resolve();

// ── the golden ticket: the top-bar ticket, full size, once every level is cleared ──
// Same outline, notches and perforation as the chip. In the finale it first fills the last
// level with the same liquid, then turns to gold, a shine runs across it once, and the
// confirmed booking is printed on it. With reduced motion it is gold from the start.
// Gold and the shine are the one place gradients are allowed (asked for; see DESIGN.md).
type GoldPhase = 'fill' | 'rise' | 'gold' | 'print';
const GOLD_STOPS: [number, string][] = [
  [0, '#a8781f'],
  [0.35, '#e9c766'],
  [0.55, '#f7e3a1'],
  [0.75, '#d4a640'],
  [1, '#9c6d18']
];
const GOLD_INK = '#3d2a08';

export const GoldenTicket: React.FC<{ total: number; pnr: string; bookedBy?: string; animate: boolean }> = ({ total, pnr, bookedBy, animate }) => {
  const id = React.useId();
  const reduce = React.useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, []);
  const [phase, setPhase] = React.useState<GoldPhase>(animate && !reduce ? 'fill' : 'print');
  React.useEffect(() => {
    if (phase === 'print') return;
    const next: Record<GoldPhase, [GoldPhase, number]> = { fill: ['rise', 500], rise: ['gold', 1500], gold: ['print', 700], print: ['print', 0] };
    const [to, ms] = next[phase];
    const t = window.setTimeout(() => setPhase(to), ms);
    return () => window.clearTimeout(t);
  }, [phase]);
  const x = phase === 'fill' ? (TW * (total - 1)) / total : TW + 4;
  const gold = phase === 'gold' || phase === 'print';
  return (
    <div className={`gt is-${phase}`} role="img" aria-label={`Golden ticket. Confirmed: ${PERSONA.name}, ${TRIP.from} to ${TRIP.to}, ${TRIP.train}, berth ${berthText()}, PNR ${pnr}.`}>
      <svg className={`lt gt-svg ${phase === 'rise' ? 'is-filling' : ''}`} viewBox={`-1 -1 ${TW + 2} ${TH + 2}`} preserveAspectRatio="none" aria-hidden>
        <defs>
          <clipPath id={`${id}c`}>
            <path d={TICKET_PATH} />
          </clipPath>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            {GOLD_STOPS.map(([o, c]) => (
              <stop key={o} offset={o} stopColor={c} />
            ))}
          </linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g clipPath={`url(#${id}c)`}>
          <rect className="lt-paper" x="0" y="0" width={TW} height={TH} />
          <g className="lt-level" style={{ transform: `translateX(${x}px)` }}>
            <path className="lt-liquid" d={WAVE} />
          </g>
          <rect className="gt-gold" x="0" y="0" width={TW} height={TH} fill={`url(#${id}g)`} style={{ opacity: gold ? 1 : 0 }} />
          {gold && <rect className="gt-shine" x="-30" y="-8" width="24" height={TH + 16} fill={`url(#${id}s)`} />}
        </g>
        <line className="lt-perf gt-perf" x1={TW - 24} y1="4" x2={TW - 24} y2={TH - 4} />
        <path className="lt-edge gt-edge" d={TICKET_PATH} />
      </svg>
      <div className="gt-print" aria-hidden style={{ color: GOLD_INK }}>
        <div className="gt-main">
          <p className="gt-small">{TRIP.brand} · Tatkal Rush</p>
          <p className="gt-big">Confirmed</p>
          <p className="gt-mid">
            {TRIP.from} → {TRIP.to}
          </p>
          <p className="gt-small">
            {PERSONA.name} · {TRIP.train}
          </p>
          {bookedBy && <p className="gt-small">Booked by {bookedBy}</p>}
        </div>
        <div className="gt-stub">
          <p className="gt-small">Berth</p>
          <p className="gt-mid">
            {TRIP.coach} / {DEFAULT_BERTH}
          </p>
          <p className="gt-small">{berthType(DEFAULT_BERTH)}</p>
          <p className="gt-small gt-pnr">PNR</p>
          <p className="gt-code">{pnr}</p>
        </div>
      </div>
    </div>
  );
};

// the golden ticket as a PNG: same outline, gold, and the same printed lines
async function goldenPng({ pnr, bookedBy }: { pnr: string; bookedBy?: string }): Promise<File> {
  await loadFonts();
  const S = 2;
  const U = 10; // px per ticket unit: the ticket is 960 x 320
  const M = 40;
  const W = TW * U + 2 * M;
  const HEAD = 112; // room above the ticket for the mascot standing on it
  const H = TH * U + 2 * M + HEAD;
  const cv = document.createElement('canvas');
  cv.width = W * S;
  cv.height = H * S;
  const g = cv.getContext('2d')!;
  g.scale(S, S);
  g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#f6f6f4';
  g.fillRect(0, 0, W, H);
  const mascot = new Image();
  mascot.src = congrats;
  await mascot.decode();
  const mw = (mascot.width / mascot.height) * 120;
  g.translate(0, HEAD);
  g.save();
  g.translate(M, M);
  g.scale(U, U);
  const shape = new Path2D(TICKET_PATH);
  const grad = g.createLinearGradient(0, 0, TW, TH);
  GOLD_STOPS.forEach(([o, c]) => grad.addColorStop(o, c));
  g.fillStyle = grad;
  g.fill(shape);
  g.lineWidth = 1 / U;
  g.strokeStyle = GOLD_INK;
  g.globalAlpha = 0.35;
  g.stroke(shape);
  g.setLineDash([2 / U * 2, 2 / U * 2]);
  g.beginPath();
  g.moveTo(TW - 24, 4);
  g.lineTo(TW - 24, TH - 4);
  g.stroke();
  g.restore();
  const text = (t: string, x: number, y: number, font: string, align: CanvasTextAlign = 'left') => {
    g.font = font;
    g.fillStyle = GOLD_INK;
    g.textAlign = align;
    g.fillText(t, x, y);
  };
  const inter = (w: number, px: number) => `${w} ${px}px Inter, system-ui, sans-serif`;
  g.drawImage(mascot, (W - mw) / 2, M - 114, mw, 120);
  const L = M + 10 * U; // clear of the notch, which is 5 units deep
  text(`${TRIP.brand} · Tatkal Rush`, L, M + 72, inter(600, 20));
  text('Confirmed', L, M + 146, inter(700, 72));
  text(`${TRIP.from} → ${TRIP.to}`, L, M + 194, inter(700, 32));
  text(`${PERSONA.name} · ${TRIP.train}`, L, M + 230, inter(600, 20));
  if (bookedBy) text(`Booked by ${bookedBy}`, L, M + 260, inter(600, 20));
  const C = M + (TW - 14.5) * U; // midway between the tear line and the notch
  text('Berth', C, M + 84, inter(600, 20), 'center');
  text(`${TRIP.coach} / ${DEFAULT_BERTH}`, C, M + 126, inter(700, 36), 'center');
  text(berthType(DEFAULT_BERTH), C, M + 158, inter(600, 20), 'center');
  text('PNR', C, M + 218, inter(600, 20), 'center');
  text(pnr, C, M + 244, `600 20px 'JetBrains Mono', ui-monospace, monospace`, 'center');
  const blob = await new Promise<Blob>((ok, fail) => cv.toBlob((b) => (b ? ok(b) : fail(new Error('no picture'))), 'image/png'));
  return new File([blob], 'bukesh-golden-ticket.png', { type: 'image/png' });
}

async function downloadGolden(ticket: { pnr: string; bookedBy?: string }) {
  const file = await goldenPng(ticket);
  const a = document.createElement('a');
  a.download = file.name;
  a.href = URL.createObjectURL(file);
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

// ── the ticket, opened: the reservation slip while waiting; the golden ticket once confirmed ──
// The PNR is when the player finished, in their local time, written so anyone can read it:
// 3 January 2027 at 01:48 is 03JAN27-0148.
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export const pnrFrom = (finishedAt: number) => {
  const d = new Date(finishedAt);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(d.getDate())}${MONTHS[d.getMonth()]}${two(d.getFullYear() % 100)}-${two(d.getHours())}${two(d.getMinutes())}`;
};

interface TicketOverlayProps extends Omit<TicketProps, 'bookedBy'> {
  name: string; // the player's name, printed as "Booked by"
  finale?: boolean; // the last level was just cleared: fill the last bit, then turn gold
  onName: (name: string) => void;
  onClose: () => void;
}

export const TicketOverlay: React.FC<TicketOverlayProps> = ({ finale, name, onName, onClose, ...rest }) => {
  const ticket: TicketProps = { ...rest, bookedBy: name.trim() || undefined };
  const confirmed = ticketStatus(ticket.passed.length, ticket.total).code === 'CNF';
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const share = async () => {
    const text = `I kept a Tatkal booking site alive at 10 AM and got ${PERSONA.name} a confirmed berth. Your turn:`;
    const url = window.location.origin;
    try {
      if (navigator.share) {
        // the ticket itself goes along wherever the browser can share a picture
        const withTicket = { title: 'Tatkal Rush', text: `${text} ${url}`, files: [await goldenPng(ticket)] };
        await navigator.share(navigator.canShare?.(withTicket) ? withTicket : { title: 'Tatkal Rush', text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* the share sheet was closed */
    }
  };

  if (!confirmed) {
    return (
      <div className="tk-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div className="tk-dialog" role="dialog" aria-modal="true" aria-label="Bukesh’s ticket">
          <TicketCard {...ticket} onClose={onClose} />
        </div>
      </div>
    );
  }

  return (
    <div className="gt-page" role="dialog" aria-modal="true" aria-labelledby="gt-title">
      <div className="gt-inner">
        <h2 className="gt-title" id="gt-title">
          {PERSONA.name} is going to {TRIP.to}.
        </h2>
        <Mascot pose="congrats" size={120} className="gt-mascot" />
        <GoldenTicket total={ticket.total} pnr={ticket.pnr} bookedBy={ticket.bookedBy} animate={!!finale} />
        <div className="tk-actions">
          <label className="tk-name">
            <span>Your name</span>
            <input type="text" maxLength={28} placeholder="Printed on the ticket" value={name} onChange={(e) => onName(e.target.value)} />
          </label>
          <span className="tk-actions-gap" />
          <button className="btn" onClick={() => downloadGolden(ticket)}>
            <Download size={16} /> Download
          </button>
          <button className="btn" onClick={share}>
            <Share2 size={16} /> {copied ? 'Link copied' : 'Share'}
          </button>
          <button className="btn btn-primary" onClick={onClose} autoFocus>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
