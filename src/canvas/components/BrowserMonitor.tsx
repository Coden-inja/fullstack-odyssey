import React from 'react';
import { ArrowLeft, ArrowRight, Code2, Loader2, Lock, MessageSquare, Minus, RotateCw, Square, TrainFront, X, BatteryFull, Signal, Wifi } from 'lucide-react';
import { CanvasNode, ClientAction, LevelMechanics } from '../types';
import { BERTHS_TAKEN, DEFAULT_BERTH, PERSONA, TRIP, berthType, inr } from '../data/story';

export interface NetworkEntry {
  id: number;
  method: string;
  path: string;
  status: number | null; // null while in flight, 0 when it never connected
  ms: number | null;
}

export interface ClientState {
  berth: string;
  sending: null | { action: ClientAction; startedAt: number };
  last?: { action: ClientAction; status: number; statusText: string; title: string; detail: string; latencyMs: number };
  network: NetworkEntry[];
  available: number;
  booked: string[];
  messages: Array<{ id: number; text: string }>;
}

export const initialClient = (): ClientState => ({
  berth: DEFAULT_BERTH,
  sending: null,
  network: [],
  available: 12,
  booked: [],
  messages: []
});

export type AvatarState = 'idle' | 'waiting' | 'booked' | 'gaveup' | 'error';

export interface CrowdView {
  avatars: AvatarState[];
  arriving: number;
  waiting: number;
  booked: number;
  gaveUp: number; // timed out in line
  failed: number; // got an error: no connection, session lost, refused
}

const SHORT: Record<string, string> = { Lower: 'L', Middle: 'M', Upper: 'U', 'Side lower': 'SL', 'Side upper': 'SU' };

const BAYS = [
  ['1', '2', '3', '4', '5', '6', '7', '8'],
  ['9', '10', '11', '12', '13', '14', '15', '16']
];

interface BrowserMonitorProps {
  device: 'phone' | 'laptop'; // the same kind of device the player is holding
  node: CanvasNode;
  levelNumber: number;
  mechanics: LevelMechanics;
  client: ClientState;
  crowd?: CrowdView;
  now: number;
  isPendingWireActive: boolean;
  highlighted?: boolean; // named in the story text under the pointer
  onAction: (action: ClientAction) => void;
  onSelectBerth: (berth: string) => void;
  onStartWire: (nodeId: string, portId: string, isOutput: boolean, e: React.PointerEvent) => void;
  onOpenCode: (nodeId: string) => void;
}

// What a real booking site shows the passenger. The why goes to the mascot, not on this screen.
const siteMessage = (l: NonNullable<ClientState['last']>): { tone: 'ok' | 'warn' | 'err'; text: string } => {
  if (l.status === 0) return { tone: 'err', text: 'No internet connection.' };
  if (l.status === 200) return { tone: 'ok', text: l.action === 'buy' ? `${l.title}.` : 'Availability updated.' };
  if (l.status === 401) return { tone: 'warn', text: 'Session expired. Log in again.' };
  if (l.status === 504) return { tone: 'err', text: 'Too many people. Try again.' };
  if (l.status === 502) return { tone: 'err', text: 'Site is down. Try again.' };
  return { tone: 'err', text: 'Something broke. Try again.' };
};

export const BrowserMonitor: React.FC<BrowserMonitorProps> = ({
  device,
  node,
  levelNumber,
  mechanics,
  client,
  crowd,
  now,
  isPendingWireActive,
  highlighted,
  onAction,
  onSelectBerth,
  onStartWire,
  onOpenCode
}) => {
  const busy = !!client.sending;
  const showRefresh = !!mechanics.readHeavy || levelNumber >= 6;
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const mine = client.booked.includes(client.berth);
  const msg = client.last ? siteMessage(client.last) : null;

  return (
    <div className={`bm is-${device} ${isPendingWireActive ? 'is-wiring' : ''} ${highlighted ? 'is-ref' : ''}`}>
      {crowd && (
        <div className="crowd" onMouseDown={stop}>
          <div className="crowd-head">
            <span className="crowd-title">Others booking</span>
            <span>
              <b>{inr(crowd.arriving)}</b>/s arriving
            </span>
          </div>
          <div className="crowd-faces">
            {crowd.avatars.length === 0 ? (
              <span className="crowd-empty">Only {PERSONA.name} right now</span>
            ) : (
              crowd.avatars.map((a, i) => <i key={i} className={`av av-${a}`} />)
            )}
          </div>
          {/* each number carries its own dot, so the faces above need no separate legend */}
          <div className="crowd-stats">
            <span className={crowd.waiting > 0 ? 'tone-warn' : ''}>
              <i className="av av-waiting" /> <b>{inr(crowd.waiting)}</b> waiting
            </span>
            <span className="tone-ok">
              <i className="av av-booked" /> <b>{inr(crowd.booked)}</b>/s booked
            </span>
            <span className={crowd.gaveUp > 0 ? 'tone-err' : ''}>
              <i className="av av-gaveup" /> <b>{inr(crowd.gaveUp)}</b>/s gave up
            </span>
            <span className={crowd.failed > 0 ? 'tone-err' : ''}>
              <i className="av av-error" /> <b>{inr(crowd.failed)}</b>/s failed
            </span>
          </div>
        </div>
      )}

      <div className="bm-bezel">
        <div className="bm-window">
          {device === 'phone' && (
            <div className="bm-status" aria-hidden>
              <span>10:00</span>
              <i className="bm-camera" />
              <span>
                <Signal size={14} /> <Wifi size={14} /> <BatteryFull size={18} />
              </span>
            </div>
          )}
          {/* the browser: one tab, the address bar, nothing the page itself would not show */}
          <div className="bm-toolbar">
            <span className="bm-nav" aria-hidden>
              <ArrowLeft size={16} />
              <ArrowRight size={16} />
              {busy ? <Loader2 size={16} className="spin" /> : <RotateCw size={16} />}
            </span>
            <span className="bm-url">
              <Lock size={16} /> {TRIP.site}
              <span className="bm-url-path">/tatkal</span>
            </span>
            <button className="bm-code-btn" title="Code" onMouseDown={stop} onClick={() => onOpenCode(node.id)}>
              <Code2 size={16} />
            </button>
            <span className="bm-winctl" aria-hidden>
              <Minus size={16} />
              <Square size={16} />
              <X size={16} />
            </span>
          </div>

          <div className="bm-page">
            {client.messages.length > 0 && (
              <div className="bm-email" key={client.messages[client.messages.length - 1].id}>
                <MessageSquare size={16} /> {client.messages[client.messages.length - 1].text}
              </div>
            )}

            <div className="bm-site-nav">
              <span className="bm-brand">
                <TrainFront size={16} /> {TRIP.brand}
              </span>
              <span className="bm-user">Hi, {PERSONA.name}</span>
            </div>

            <div className="bm-body">
              {/* left: the berth map */}
              <div className="bm-main">
                {/* the coach from above: per bay two facing benches (lower, middle, upper) from the
                    window to the aisle, and the two side berths across the aisle by the other window */}
                <div className="bm-coach" onMouseDown={stop} aria-label={`Coach ${TRIP.coach} berths`}>
                  {BAYS.map((bay, b) => (
                    <div className="bm-bay" key={b}>
                      {[
                        [0, 1, 2, 6],
                        [3, 4, 5, 7]
                      ].map((row, r) => (
                        <div className="bm-bay-row" key={r}>
                          {row.map((i, k) => {
                            const n = bay[i];
                            const own = client.booked.includes(n);
                            const taken = BERTHS_TAKEN.has(n);
                            const selected = client.berth === n;
                            return (
                              <React.Fragment key={n}>
                                {k === 3 && <span className="bm-aisle" aria-hidden />}
                                <button
                                  className={`bm-seat ${taken ? 'sold' : ''} ${own ? 'mine' : ''} ${selected && !own ? 'selected' : ''}`}
                                  disabled={taken || own || busy}
                                  onClick={() => onSelectBerth(n)}
                                  title={taken ? `Berth ${n} (${berthType(n)}): booked` : own ? `Berth ${n}: yours` : `Berth ${n} · ${berthType(n)}`}
                                >
                                  <b>{n}</b>
                                  <span>{SHORT[berthType(n)]}</span>
                                </button>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* right: what you are about to buy, and the button */}
              <div className="bm-side">
                <div className="bm-train">
                  <div className="bm-train-row">
                    <span className="bm-train-name">{TRIP.train}</span>
                    {showRefresh && (
                      <span className="bm-avl">
                        <strong className="tone-ok">AVL {client.available}</strong>
                        <button className="bm-refresh" disabled={busy} onMouseDown={stop} onClick={() => onAction('browse')} title="Refresh availability">
                          <RotateCw size={16} className={busy && client.sending?.action === 'browse' ? 'spin' : ''} />
                        </button>
                      </span>
                    )}
                  </div>
                  <div className="bm-sub">
                    {TRIP.from} → {TRIP.to} · {TRIP.coach} · 3A
                  </div>
                </div>
                {/* what the site says, in one short line for the passenger.
                    The slot is always there, so the screen never grows when a message arrives. */}
                <p className={`bm-msg ${msg ? `tone-${msg.tone}` : 'is-empty'} ${busy ? 'is-stale' : ''}`} role="status">
                  {msg?.text}
                </p>
                <div className="bm-pick">
                  <span>
                    Berth {client.berth} · {berthType(client.berth)}
                  </span>
                  <strong>₹{inr(TRIP.fare)}</strong>
                </div>
                <button className={`bm-cta ${busy ? 'is-busy' : ''}`} disabled={busy || mine} onMouseDown={stop} onClick={() => onAction('buy')}>
                  {busy && client.sending?.action === 'buy' ? (
                    <>
                      <Loader2 size={16} className="spin" /> Booking…
                    </>
                  ) : mine ? (
                    <>Booked</>
                  ) : (
                    <>Book now</>
                  )}
                </button>
              </div>
            </div>

          </div>
          {device === 'phone' && <div className="bm-home" aria-hidden />}
        </div>

        <div
          className={`bm-jack ${isPendingWireActive ? '' : 'is-ready'}`}
          title="Network"
          data-node-id={node.id}
          data-port-dir="out"
          data-port-id="out-req"
          onPointerDown={(e) => {
            e.stopPropagation();
            onStartWire(node.id, 'out-req', true, e);
          }}
        >
          <span className="bm-jack-dot" />
        </div>
      </div>
      {device === 'laptop' && <div className="bm-base" aria-hidden />}
    </div>
  );
};
