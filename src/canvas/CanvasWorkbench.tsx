import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCcw,
  Scan,
  X,
  AlertCircle,
  CheckCircle2,
  Circle,
  Info,
  Lightbulb,
  Wand2,
  ArrowRight,
  ChevronDown,
  Check,
  Pause,
  Clock
} from 'lucide-react';
import { CanvasNode, CanvasWire, ClientAction, LevelGoal, NodeType, SolutionStep, WirePacket } from './types';
import { CANVAS_CURRICULUM } from './data/curriculum';
import { CONCEPTS, conceptById, conceptsUpTo } from './data/concepts';
import { Hop, SimResult, deriveMetrics, simulateRequest, trafficTargets } from './sim/engine';
import { FlowState, TIME_SCALE, TIMEOUT_S, crowdTotals, emptyFlow, stepFlow } from './sim/flow';
import { BERTHS_TAKEN, PERSONA, TRIP, inr } from './data/story';
import { validateSystemWire } from './utils/wireValidation';
import { generateSource } from './utils/codegen';
import { lintCurriculum } from './utils/conceptLint';
import { NodeRenderer, QueueState } from './components/NodeRenderer';
import { AvatarState, BrowserMonitor, ClientState, CrowdView, initialClient } from './components/BrowserMonitor';
import { WireRenderer } from './components/WireRenderer';
import { NodeInspector } from './components/NodeInspector';
import { GuidedHandHint, ScreenPoint } from './components/GuidedHandHint';
import { RequestTrace } from './components/RequestTrace';
import { ConceptText, StoryText } from './components/ConceptText';
import { LevelCleared, RunSummary } from './components/LevelCleared';
import { Intro } from './components/Intro';
import { TicketChip, TicketOverlay, newPnr } from './components/Ticket';
import { GuideLine, MascotGuide } from './components/MascotGuide';
import { Wordmark } from './components/Wordmark';
import { Mascot } from './components/Mascot';

// Dev-only: every string of level N is checked for words introduced after level N
if ((import.meta as any).env?.DEV) {
  for (const r of lintCurriculum(CANVAS_CURRICULUM)) {
    console.warn(`[concept-lint] Level ${r.level} uses “${r.match}” (introduced in Level ${r.introducedIn}): …${r.context}…`);
  }
  (window as any).__odysseyConcepts = CONCEPTS;
}

// How long one hop is on screen. Every hop is: packet travels the wire, then the
// receiving node shows what it's doing. 'step' additionally waits for "Next step".
const TRACE_RESERVE = 160; // px kept free under the nodes for the request-trace panel (see .trace in workbench.css)

type Speed = 'step' | 'slow' | 'normal';
const PACE: Record<Speed, { travel: number; minHold: number }> = {
  step: { travel: 1100, minHold: 700 },
  slow: { travel: 1500, minHold: 1100 },
  normal: { travel: 900, minHold: 500 }
};

interface Run {
  id: number;
  action: ClientAction;
  berth: string;
  rps: number;
  hops: Hop[];
  idx: number; // hop on screen now
  segStart: number; // when that hop started travelling
  waiting: boolean; // step mode: finished this hop, waiting for "Next step"
  startedAt: number;
  result: SimResult;
  netId: number;
}

interface Outcome {
  action: ClientAction;
  status: number;
  latencyMs: number;
  servedBy?: string;
  rps: number;
}

type Toast = { type: 'error' | 'success' | 'info'; title: string; message?: string } | null;

const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : (JSON.parse(v) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* private mode: progress just isn't remembered */
    }
  }
};

let runCounter = 0;
let netCounter = 0;

export const CanvasWorkbench: React.FC = () => {
  const [actIndex, setActIndex] = useState<number>(() =>
    Math.min(CANVAS_CURRICULUM.length - 1, Math.max(0, store.get('odyssey_level', 0)))
  );
  const level = CANVAS_CURRICULUM[actIndex];
  const mech = level.mechanics;

  const [zoom, setZoom] = useState(0.85);
  const [pan, setPan] = useState({ x: 40, y: 60 });
  const [nodes, setNodes] = useState<CanvasNode[]>(level.initialNodes);
  const [wires, setWires] = useState<CanvasWire[]>(level.initialWires);
  const [rps, setRps] = useState(level.simulatedTrafficRps);
  const [pendingWire, setPendingWire] = useState<{
    sourceNodeId: string;
    sourcePortId: string;
    isOutput: boolean;
    currentMousePos: { x: number; y: number };
  } | null>(null);
  const [codeNodeId, setCodeNodeId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [rr, setRr] = useState(0);
  const [warmCaches, setWarmCaches] = useState<string[]>([]);
  const [client, setClient] = useState<ClientState>(initialClient);
  const [run, setRun] = useState<Run | null>(null);
  const [lastRun, setLastRun] = useState<Run | null>(null);
  const [now, setNow] = useState(() => performance.now());
  const [queue, setQueue] = useState<QueueState>({ depth: 0, sent: 0, working: false });
  const [passed, setPassed] = useState<number[]>(() => store.get('odyssey_passed', []));
  const [cleared, setCleared] = useState(0); // >0: show the level-cleared card
  const [hintMode, setHintMode] = useState<'hint' | 'autosolve' | null>(null);
  const [speed, setSpeed] = useState<Speed>(() => store.get('odyssey_speed', 'slow'));
  const [justConnected, setJustConnected] = useState<string | null>(null);
  const [flashGoals, setFlashGoals] = useState<number[]>([]);
  const [openConcept, setOpenConcept] = useState<string | null>(null);
  const [refNode, setRefNode] = useState<string | null>(null); // node named in the story under the pointer
  const [flow, setFlow] = useState<FlowState>(emptyFlow);
  const [crowd, setCrowd] = useState<CrowdView>({ avatars: [], arriving: 0, waiting: 0, booked: 0, gaveUp: 0, failed: 0 });
  const [fitNonce, setFitNonce] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false); // the mascot explains the last response on the laptop
  const [intro, setIntro] = useState(() => !store.get('odyssey_toured', false)); // first visit: the problem, typed out
  const endIntro = useCallback(() => {
    store.set('odyssey_toured', true);
    setIntro(false);
  }, []);
  // Bukesh's ticket: its PNR is made once; the name on it is the player's, kept on this device only
  const [pnr] = useState<string>(() => {
    const p = store.get<string>('odyssey_pnr', '') || newPnr();
    store.set('odyssey_pnr', p);
    return p;
  });
  const [bookedBy, setBookedBy] = useState<string>(() => store.get('odyssey_name', ''));
  const nameTicket = useCallback((n: string) => {
    setBookedBy(n);
    store.set('odyssey_name', n);
  }, []);
  const [ticketOpen, setTicketOpen] = useState<null | 'view' | 'finale'>(null);
  const [ticketBefore, setTicketBefore] = useState(0); // levels cleared before the one just cleared

  const canvasRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  // ── level lifecycle ──────────────────────────────────────────────────────
  const wasComplete = useRef(false);
  const prevGoals = useRef<boolean[]>([]);

  const loadLevel = useCallback((idx: number) => {
    const L = CANVAS_CURRICULUM[idx];
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setNodes(L.initialNodes);
    setWires(L.initialWires);
    setRps(L.simulatedTrafficRps);
    setOutcomes([]);
    setRr(0);
    setWarmCaches([]);
    setClient(initialClient());
    setRun(null);
    setLastRun(null);
    setQueue({ depth: 0, sent: 0, working: false });
    setCleared(0);
    setHintMode(null);
    setCodeNodeId(null);
    setPendingWire(null);
    setToast(null);
    setOpenConcept(null);
    setRefNode(null);
    setGuideOpen(false);
    wasComplete.current = false;
    prevGoals.current = [];
    flowRef.current = emptyFlow();
    avatarsRef.current = [];
    setFlow(flowRef.current);
    setFitNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    loadLevel(actIndex);
    store.set('odyssey_level', actIndex);
  }, [actIndex, loadLevel]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.type === 'error' ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // ── the crowd: a fluid model stepped every 100 ms (×TIME_SCALE simulated) ──
  const flowRef = useRef<FlowState>(emptyFlow());
  const avatarsRef = useRef<{ s: AvatarState; until: number; pending?: AvatarState }[]>([]);
  const live = useRef({ nodes, wires, rps, mech, rr, warmCaches, simScale: TIME_SCALE });

  useEffect(() => {
    const TICK_S = 0.1;
    const t = setInterval(() => {
      const L = live.current;
      // While Bukesh's request is shown in slow motion, simulated time holds still (see simScale)
      if (!L.simScale) return;
      const next = stepFlow(flowRef.current, L.nodes, L.wires, L.rps, L.mech, TICK_S * L.simScale);
      flowRef.current = next;
      setFlow(next);

      // Faces: each one is a share of the traffic, living through what a new arrival would get right now
      const totals = crowdTotals(next, L.nodes, L.wires, L.rps);
      // Try one booking on every server the balancer can pick: if some of them fail (no database,
      // session not found, refused connection), that share of the crowd fails too, not all or nothing.
      const picks = Math.max(1, trafficTargets(L.nodes, L.wires).backends.length);
      let fails = 0;
      let okMs = 0;
      for (let k = 0; k < picks; k++) {
        const p = simulateRequest({ nodes: L.nodes, wires: L.wires, flow: next, mechanics: L.mech, action: 'buy', berth: '1', rrCursor: L.rr + k, warmCaches: L.warmCaches });
        if ([0, 401, 500, 502].includes(p.status)) fails++;
        else okMs += p.latencyMs;
      }
      const failShare = fails / picks;
      // How long a booking takes right now, start to answer: the line plus the slow work itself
      // (Level 7's 3.2 s of PDF and SMS, Level 8's 2.4 s disk reads). Everyone else lives through
      // the same time Bukesh would, and by Little's Law arrivals × time are mid-booking at once.
      const takesS = fails < picks ? okMs / (picks - fails) / 1000 : totals.wait;
      const inService = L.rps * (1 - failShare) * Math.max(0, Math.min(takesS, TIMEOUT_S) - totals.wait);
      const hardFail = failShare === 1;
      const want = L.rps <= 1 ? 0 : Math.min(36, Math.ceil(L.rps / 15));
      const av = avatarsRef.current;
      while (av.length < want) av.push({ s: 'idle', until: next.t + Math.random() * 2 });
      av.length = want;
      for (const a of av) {
        if (next.t < a.until) continue;
        if (a.s === 'idle') {
          if (Math.random() < failShare) {
            a.s = 'error';
            a.until = next.t + 3;
          } else {
            a.s = 'waiting';
            a.pending = takesS >= TIMEOUT_S - 0.05 ? 'gaveup' : 'booked';
            a.until = next.t + Math.max(0.6, Math.min(takesS, TIMEOUT_S));
          }
        } else if (a.s === 'waiting') {
          a.s = a.pending ?? 'booked';
          a.until = next.t + 3;
        } else {
          a.s = 'idle';
          a.until = next.t + 0.5 + Math.random() * 2.5;
        }
      }
      setCrowd({
        avatars: av.map((a) => a.s),
        arriving: totals.arriving,
        waiting: hardFail ? 0 : totals.waiting + inService,
        booked: hardFail ? 0 : totals.booked * (1 - failShare),
        // gave up = timed out in line; failed = got an error (no connection, session lost, refused)
        gaveUp: hardFail ? 0 : Math.min(L.rps, totals.gaveUp * (1 - failShare)),
        failed: hardFail ? L.rps : L.rps * failShare
      });
    }, TICK_S * 1000);
    return () => clearInterval(t);
  }, []);

  // ── measured port positions (wire endpoints) ────────────────────────────
  const [portPositions, setPortPositions] = useState<Record<string, { x: number; y: number }>>({});
  useLayoutEffect(() => {
    const plane = planeRef.current;
    if (!plane || run) return; // nothing moves while a request is animating
    const planeRect = plane.getBoundingClientRect();
    const next: Record<string, { x: number; y: number }> = {};
    plane.querySelectorAll<HTMLElement>('[data-port-id]').forEach((el) => {
      const r = el.getBoundingClientRect();
      next[`${el.dataset.nodeId}:${el.dataset.portDir}:${el.dataset.portId}`] = {
        x: Math.round((r.left + r.width / 2 - planeRect.left) / zoom),
        y: Math.round((r.top + r.height / 2 - planeRect.top) / zoom)
      };
    });
    setPortPositions((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  });

  // ── fit every node into the visible canvas ──────────────────────────────
  useLayoutEffect(() => {
    const vp = canvasRef.current;
    const plane = planeRef.current;
    if (!vp || !plane || !fitNonce) return;
    const vr = vp.getBoundingClientRect();
    // the monitor stand hangs below its card, so measure it too
    const boxes = [...plane.querySelectorAll<HTMLElement>('.canvas-node-wrapper, .bm-stand')].map((el) => el.getBoundingClientRect());
    if (!boxes.length) return;
    const toCanvas = (x: number, y: number) => ({ x: (x - vr.left - pan.x) / zoom, y: (y - vr.top - pan.y) / zoom });
    const tl = boxes.map((b) => toCanvas(b.left, b.top));
    const br = boxes.map((b) => toCanvas(b.right, b.bottom));
    const minX = Math.min(...tl.map((p) => p.x)) - 30; // room for the left ports
    const minY = Math.min(...tl.map((p) => p.y)) - 40; // room for activity bubbles
    const maxX = Math.max(...br.map((p) => p.x)) + 30;
    const maxY = Math.max(...br.map((p) => p.y));
    // top: clear the dock, however many rows it wrapped to; bottom: keep the request-trace strip clear
    const dock = vp.querySelector<HTMLElement>('.dock');
    const top = dock ? dock.getBoundingClientRect().bottom - vr.top + 24 : 64;
    const pad = { l: 24, r: 24, t: top, b: TRACE_RESERVE };
    const availW = vr.width - pad.l - pad.r;
    const availH = vr.height - pad.t - pad.b;
    const z = Math.max(0.45, Math.min(1, availW / (maxX - minX), availH / (maxY - minY)));
    setZoom(z);
    setPan({
      // at the zoom floor the graph may not fit: pin it to the top-left instead of centring it under the dock
      x: pad.l + Math.max(0, (availW - (maxX - minX) * z) / 2) - minX * z,
      y: pad.t + Math.max(0, (availH - (maxY - minY) * z) / 2) - minY * z
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitNonce]);

  // the dock wraps on narrow canvases: publish its real bottom edge so panels below it never overlap it
  useEffect(() => {
    const vp = canvasRef.current;
    const dock = vp?.querySelector<HTMLElement>('.dock');
    if (!vp || !dock) return;
    const ro = new ResizeObserver(() => vp.style.setProperty('--dock-bottom', `${dock.offsetTop + dock.offsetHeight}px`));
    ro.observe(dock);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let t: number | undefined;
    const onResize = () => {
      clearTimeout(t);
      t = window.setTimeout(() => setFitNonce((n) => n + 1), 150);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const metrics = useMemo(() => deriveMetrics(nodes, wires, flow, mech, rr), [nodes, wires, flow, mech, rr]);

  // ── one request, played strictly in order ───────────────────────────────
  const startRequest = (action: ClientAction) => {
    if (run) return;
    setHintMode((m) => (m === 'hint' ? null : m));
    const result = simulateRequest({ nodes, wires, flow: flowRef.current, mechanics: mech, action, berth: client.berth, rrCursor: rr, warmCaches });
    const t0 = performance.now();
    const netId = ++netCounter;
    setRr(result.nextRrCursor);
    setClient((c) => ({
      ...c,
      sending: { action, startedAt: t0 },
      network: [
        ...c.network,
        { id: netId, method: action === 'buy' ? 'POST' : 'GET', path: action === 'buy' ? '/api/bookings' : '/api/availability', status: null, ms: null }
      ].slice(-6)
    }));
    setNow(t0);
    setRun({ id: ++runCounter, action, berth: client.berth, rps, hops: result.hops, idx: 0, segStart: t0, waiting: false, startedAt: t0, result, netId });
  };

  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const loop = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  const finishRun = (r: Run) => {
    const res = r.result;
    setRun(null);
    setLastRun(r);
    setGuideOpen(true);
    setOutcomes((o) => [...o, { action: r.action, status: res.status, latencyMs: res.latencyMs, servedBy: res.servedBy, rps: r.rps }]);
    const bookedOk = r.action === 'buy' && res.status === 200;
    setClient((c) => ({
      ...c,
      sending: null,
      last: { action: r.action, status: res.status, statusText: res.statusText, title: res.title, detail: res.detail, latencyMs: res.latencyMs },
      network: c.network.map((n) => (n.id === r.netId ? { ...n, status: res.status, ms: res.status === 0 ? null : res.latencyMs } : n)),
      booked: bookedOk ? [...c.booked, r.berth] : c.booked,
      available: bookedOk ? Math.max(0, c.available - 1) : c.available,
      berth: bookedOk ? nextFreeBerth([...c.booked, r.berth]) : c.berth,
      messages: res.email === 'sync' ? [...c.messages, { id: r.id, text: eTicketSms(r) }] : c.messages
    }));
    if (res.warmedCache) {
      const id = res.warmedCache;
      setWarmCaches((w) => [...new Set([...w, id])]);
      later(() => setWarmCaches((w) => w.filter((x) => x !== id)), 5000); // TTL 5 s
    }
    if (res.queuedOn) {
      setQueue((q) => ({ ...q, depth: q.depth + 1 }));
      later(() => setQueue((q) => ({ ...q, working: true })), 900);
      later(() => {
        setQueue((q) => ({ depth: Math.max(0, q.depth - 1), sent: q.sent + 1, working: false }));
        setClient((c) => ({ ...c, messages: [...c.messages, { id: r.id, text: `${eTicketSms(r)} (sent by the worker)` }] }));
      }, 900 + 3200);
    }
  };

  // auto-solve never sits waiting for a click that only a human would make
  const pace = PACE[speed === 'step' && hintMode === 'autosolve' ? 'slow' : speed];
  const holdFor = (h: Hop) => {
    const work = Math.max(h.holdMs ?? 0, pace.minHold);
    if (!h.queue) return work;
    const waitS = Math.min(h.queue.ahead / h.queue.rate, TIMEOUT_S);
    return Math.max(pace.minHold, (waitS * 1000) / TIME_SCALE) + (h.queue.timesOut ? 0 : work);
  };

  useEffect(() => {
    if (!run) return;
    if (!run.hops.length) {
      if (now - run.startedAt >= 450) finishRun(run);
      return;
    }
    if (run.waiting) return;
    if (now - run.segStart < pace.travel + holdFor(run.hops[run.idx])) return;
    if (run.idx === run.hops.length - 1) finishRun(run);
    else if (speed === 'step' && hintMode !== 'autosolve') setRun({ ...run, waiting: true });
    else setRun({ ...run, idx: run.idx + 1, segStart: now });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, run]);

  const nextStep = useCallback(() => {
    setRun((r) => (r && r.waiting ? { ...r, idx: r.idx + 1, segStart: performance.now(), waiting: false } : r));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && run?.waiting) {
        e.preventDefault();
        nextStep();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run, nextStep]);

  // what's on screen right now: at most one packet, or one node "working"
  const activeIdx = run && run.hops.length ? run.idx : -1;
  const packets: WirePacket[] = [];
  let activity: { nodeId: string; text: string } | null = null;
  let activeWireId: string | null = null;
  let inLine = false; // Bukesh is waiting in a line right now: real time passes, so the clock runs
  if (run && activeIdx >= 0) {
    const hop = run.hops[activeIdx];
    const elapsed = now - run.segStart;
    const wire = wires.find((w) => w.id === hop.wireId);
    activeWireId = hop.wireId;
    if (elapsed < pace.travel && !run.waiting) {
      packets.push({
        id: `p${run.id}-${activeIdx}`,
        wireId: hop.wireId,
        sourceNodeId: '',
        targetNodeId: '',
        progress: (elapsed / pace.travel) * 100,
        kind: hop.kind,
        method: '',
        endpoint: '',
        label: hop.label,
        payload: {},
        latencyMs: 0,
        isReturn: hop.reverse,
        isError: hop.isError
      });
    } else if (wire) {
      const dest = hop.reverse ? wire.sourceNodeId : wire.targetNodeId;
      const heldS = ((elapsed - pace.travel) / 1000) * TIME_SCALE; // simulated seconds at this node
      let text = hop.work;
      if (hop.queue) {
        const waitS = Math.min(hop.queue.ahead / hop.queue.rate, TIMEOUT_S);
        if (heldS < waitS) inLine = !run.waiting;
        if (heldS < waitS) text = `${PERSONA_NAME} is #${inr(Math.max(1, Math.ceil(hop.queue.ahead - hop.queue.rate * heldS)))} in line · ${heldS.toFixed(1)} s`;
        else text = hop.queue.timesOut ? `gave up after ${TIMEOUT_S} s in line` : hop.work ?? 'reading the request';
      }
      if (text) activity = { nodeId: dest, text };
    }
  }

  // Simulated time runs ×TIME_SCALE when nothing is being shown, and while Bukesh waits in line
  // (the "#2,003 in line · 2.0 s" count runs at the same rate). The hops between are slow motion of
  // a few milliseconds, so the clock and the crowd hold still: a 9 ms booking moves the clock 9 ms.
  const simScale = !run || inLine ? TIME_SCALE : 0;
  live.current = { nodes, wires, rps, mech, rr, warmCaches, simScale };

  // the mascot: narrates the node holding the request, then explains the answer on the laptop
  const browserId = nodes.find((n) => n.type === 'browser')?.id;
  const sentence = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const guideLine: GuideLine | null = run && activity ? { nodeId: activity.nodeId, pose: 'peek', text: sentence(activity.text) } : null;
  // after a request: its own card, so it is never mistaken for part of the system
  const outcomeGoal = level.goals.find((g) => g.kind === 'outcome');
  const wantStatus = outcomeGoal && outcomeGoal.kind === 'outcome' ? outcomeGoal.status : 200;
  const resultCard = !run && lastRun && guideOpen && !hintMode && !intro && !ticketOpen && !cleared ? lastRun.result : null;

  // ── goals ───────────────────────────────────────────────────────────────
  const typeOf = (id: string) => nodes.find((n) => n.id === id)?.type;
  const goalDone = (g: LevelGoal) => {
    switch (g.kind) {
      case 'wire':
        return wires.some((w) => w.sourceNodeId === g.from && w.targetNodeId === g.to);
      case 'noWire':
        return !wires.some((w) => typeOf(w.sourceNodeId) === g.fromType && typeOf(w.targetNodeId) === g.toType);
      case 'traffic':
        return rps >= g.minRps;
      case 'outcome':
        return outcomes.some(
          (o) =>
            o.action === g.action &&
            o.status === g.status &&
            (g.maxLatencyMs === undefined || o.latencyMs <= g.maxLatencyMs) &&
            (g.minRps === undefined || o.rps >= g.minRps) &&
            (!g.servedBy || o.servedBy === g.servedBy)
        );
    }
  };
  const summarize = (o?: Outcome): RunSummary | undefined =>
    o && { status: o.status, latencyMs: o.latencyMs, servedBy: o.servedBy && nodes.find((n) => n.id === o.servedBy)?.title };
  const goalStates = level.goals.map(goalDone);
  const doneCount = goalStates.filter(Boolean).length;
  const isComplete = doneCount === level.goals.length;

  const goalKey = goalStates.join(',');
  useEffect(() => {
    const newly = goalStates.map((d, i) => (d && prevGoals.current.length && !prevGoals.current[i] ? i : -1)).filter((i) => i >= 0);
    prevGoals.current = goalStates;
    if (newly.length) {
      setFlashGoals(newly);
      later(() => setFlashGoals([]), 1500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalKey]);

  useEffect(() => {
    if (isComplete && !wasComplete.current && !run) {
      wasComplete.current = true;
      setHintMode(null);
      setTicketBefore(passed.length);
      setPassed((p) => {
        const next = [...new Set([...p, actIndex])];
        store.set('odyssey_passed', next);
        return next;
      });
      // a short beat first, so the player sees the 200 OK land before the card opens
      later(() => setCleared(Date.now()), 1200);
    }
    if (!isComplete) wasComplete.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isComplete, run]);

  // ── wiring ──────────────────────────────────────────────────────────────
  const toCanvasPoint = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: (clientX - rect.left - pan.x) / zoom, y: (clientY - rect.top - pan.y) / zoom };
  };

  const flashWire = (id: string) => {
    setJustConnected(id);
    later(() => setJustConnected((x) => (x === id ? null : x)), 1300);
  };

  const connect = (sourceId: string, targetId: string) => {
    const src = nodes.find((n) => n.id === sourceId);
    const tgt = nodes.find((n) => n.id === targetId);
    if (!src || !tgt || src.id === tgt.id) return; // released on the same card: just a click
    const v = validateSystemWire(src, '', tgt, '');
    if (!v.valid) {
      setToast({ type: 'error', title: 'Can’t connect those', message: v.warning });
      return;
    }
    if (wires.some((w) => w.sourceNodeId === src.id && w.targetNodeId === tgt.id)) {
      setToast({ type: 'info', title: 'Already connected', message: `${src.title} → ${tgt.title} is already wired.` });
      return;
    }
    let next = wires;
    let note = '';
    if (src.type === 'browser') {
      const old = wires.find((w) => w.sourceNodeId === src.id);
      if (old) {
        next = wires.filter((w) => w !== old);
        note = ` ${PERSONA.name}’s computer has one network jack, so the cable came out of ${nodes.find((n) => n.id === old.targetNodeId)?.title}.`;
      }
    }
    const wire: CanvasWire = {
      id: `wire-${src.id}-${tgt.id}`,
      sourceNodeId: src.id,
      sourcePortId: src.ports.outputs[0] ?? 'out',
      targetNodeId: tgt.id,
      targetPortId: tgt.ports.inputs[0] ?? 'in',
      status: 'active'
    };
    setWires([...next, wire]);
    flashWire(wire.id);
    setToast({ type: 'success', title: `${src.title} → ${tgt.title}`, message: `Connected over ${v.protocol}.${note}` });
  };

  const disconnect = (wireId: string) => {
    const w = wires.find((x) => x.id === wireId);
    if (!w) return;
    setWires((prev) => prev.filter((x) => x.id !== wireId));
    setToast({
      type: 'info',
      title: 'Disconnected',
      message: `${nodes.find((n) => n.id === w.sourceNodeId)?.title} → ${nodes.find((n) => n.id === w.targetNodeId)?.title}`
    });
  };

  const handleStartWire = (nodeId: string, portId: string, isOutput: boolean, e: React.MouseEvent) => {
    setPendingWire({ sourceNodeId: nodeId, sourcePortId: portId, isOutput, currentMousePos: toCanvasPoint(e.clientX, e.clientY) });
  };

  const handleEndWire = (targetNodeId: string) => {
    if (!pendingWire) return;
    const from = pendingWire.isOutput ? pendingWire.sourceNodeId : targetNodeId;
    const to = pendingWire.isOutput ? targetNodeId : pendingWire.sourceNodeId;
    setPendingWire(null);
    connect(from, to);
  };

  // ── pan ─────────────────────────────────────────────────────────────────
  // Nodes stay where the level puts them: the lesson is the wiring, not the layout.
  // The view can still pan and zoom, to read a card up close on a small screen.
  const panning = useRef<{ x: number; y: number } | null>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (panning.current) {
      setPan({ x: e.clientX - panning.current.x, y: e.clientY - panning.current.y });
      return;
    }
    if (pendingWire) {
      const p = toCanvasPoint(e.clientX, e.clientY);
      setPendingWire((w) => (w ? { ...w, currentMousePos: p } : null));
    }
  };

  const handleMouseUp = () => {
    panning.current = null;
    if (pendingWire) setPendingWire(null); // released on empty canvas: cancel quietly
  };

  const zoomAround = (factor: number, cx?: number, cy?: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = cx ?? rect.width / 2;
    const py = cy ?? rect.height / 2;
    const z = Math.max(0.4, Math.min(1.6, zoom * factor));
    setPan({ x: px - ((px - pan.x) / zoom) * z, y: py - ((py - pan.y) / zoom) * z });
    setZoom(z);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setCodeNodeId(null);
      setHintMode(null);
      setPendingWire(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ── hints ───────────────────────────────────────────────────────────────
  const stepDone = (s: SolutionStep): boolean => {
    switch (s.kind) {
      case 'wire':
        return wires.some((w) => w.sourceNodeId === s.from && w.targetNodeId === s.to);
      case 'unwire':
        return !wires.some((w) => w.sourceNodeId === s.from && w.targetNodeId === s.to);
      case 'traffic': {
        const g = level.goals.find((x) => x.kind === 'traffic');
        return rps >= (g && g.kind === 'traffic' ? g.minRps : s.rps);
      }
      case 'click':
        return level.goals.filter((g) => g.kind === 'outcome' && g.action === s.action).every(goalDone);
    }
  };

  const locate = (s: SolutionStep): { from: ScreenPoint; to?: ScreenPoint } | null => {
    const vp = canvasRef.current;
    if (!vp) return null;
    const vr = vp.getBoundingClientRect();
    const port = (nodeId: string, dir: 'in' | 'out') => {
      const key = Object.keys(portPositions).find((k) => k.startsWith(`${nodeId}:${dir}:`));
      const p = key ? portPositions[key] : null;
      return p ? { x: p.x * zoom + pan.x, y: p.y * zoom + pan.y } : null;
    };
    const el = (sel: string) => {
      const r = document.querySelector(sel)?.getBoundingClientRect();
      return r ? { x: r.left + r.width / 2 - vr.left, y: r.top + r.height / 2 - vr.top } : null;
    };
    if (s.kind === 'wire') {
      const a = port(s.from, 'out');
      const b = port(s.to, 'in');
      return a && b ? { from: a, to: b } : null;
    }
    if (s.kind === 'unwire') {
      const a = port(s.from, 'out');
      const b = port(s.to, 'in');
      return a && b ? { from: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } } : null;
    }
    if (s.kind === 'traffic') {
      const p = el('.dock-slider');
      return p ? { from: { x: p.x - 40, y: p.y }, to: { x: p.x + 30, y: p.y } } : null;
    }
    const p = el(s.action === 'buy' ? '.bm-cta' : '.bm-refresh');
    return p ? { from: p } : null;
  };

  const applyStepImpl = (s: SolutionStep) => {
    if (s.kind === 'wire') connect(s.from, s.to);
    else if (s.kind === 'unwire') {
      const w = wires.find((x) => x.sourceNodeId === s.from && x.targetNodeId === s.to);
      if (w) disconnect(w.id);
    } else if (s.kind === 'traffic') setRps(s.rps);
    else startRequest(s.action);
  };
  // stable identity so the auto-solve timer isn't reset by every animation frame
  const applyRef = useRef(applyStepImpl);
  applyRef.current = applyStepImpl;
  const applyStep = useCallback((s: SolutionStep) => applyRef.current(s), []);
  const closeHint = useCallback(() => setHintMode(null), []);

  // ── derived bits for render ─────────────────────────────────────────────
  const codeNode = nodes.find((n) => n.id === codeNodeId) ?? null;
  const codeSource = codeNode ? generateSource(codeNode, nodes, wires, level) : null;
  const sliderMax = Math.max(600, Math.ceil((level.simulatedTrafficRps * 1.5) / 100) * 100);
  const traceRun = run ?? lastRun;
  const dotScale = niceScale(Math.max(0, ...Object.values(flow.link)) / 8);
  const outcomeLine = !run && lastRun ? `→ ${PERSONA.name} sees: ${lastRun.result.status === 0 ? 'no connection' : `${lastRun.result.status} ${lastRun.result.statusText} · ${lastRun.result.latencyMs >= 1000 ? `${(lastRun.result.latencyMs / 1000).toFixed(1)} s` : `${lastRun.result.latencyMs} ms`}`}` : undefined;
  const allSoFar = conceptsUpTo(level.levelNumber);
  const fact = level.facts[0];

  return (
    <div className="wb" onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
      <header className="wb-nav">
        <div className="wb-brand">
          <Wordmark />
          <span className="wb-brand-sep" aria-hidden>/</span>
          <span className="wb-game">Tatkal Rush</span>
        </div>

        <nav className="wb-levels" aria-label="Levels">
          {CANVAS_CURRICULUM.map((l, i) => (
            <button
              key={l.id}
              className={`wb-level ${i === actIndex ? 'is-current' : ''} ${passed.includes(i) ? 'is-passed' : ''}`}
              onClick={() => setActIndex(i)}
              title={`Level ${i + 1}: ${l.title}`}
              aria-current={i === actIndex ? 'step' : undefined}
            >
              {passed.includes(i) && i !== actIndex ? <Check size={16} /> : i + 1}
            </button>
          ))}
        </nav>

        <div className="wb-nav-end">
          <TicketChip cleared={passed.length} total={CANVAS_CURRICULUM.length} onOpen={() => setTicketOpen('view')} />
          <button className="btn" onClick={() => loadLevel(actIndex)} title="Restart level" aria-label="Restart level">
            <RotateCcw size={16} /> <span className="wb-restart-label">Restart</span>
          </button>
        </div>
      </header>

      <div className="wb-body">
        {/* ── left: what to do and why ─────────────────────────────── */}
        <aside className="wb-side">
          <header className="side-head">
            <p className="side-meta">
              Level {level.levelNumber} of {CANVAS_CURRICULUM.length}
            </p>
            <h1 className="side-title">{level.title}</h1>
            <p className="side-meta">{level.subtitle}</p>
          </header>

          <p className="side-lead">
            <ConceptText text={level.inOneLine} level={level.levelNumber} newIds={level.introduces} />
          </p>

          <section className="side-section">
            <h2 className="side-h">
              Goals
              <span className="side-count">
                {doneCount}/{level.goals.length}
              </span>
            </h2>
            <div className="goal-bar" aria-hidden>
              <span style={{ width: `${(doneCount / level.goals.length) * 100}%` }} />
            </div>
            <ol className="goal-list">
              {level.goals.map((g, i) => (
                <li key={i} className={`goal ${goalStates[i] ? 'is-done' : ''} ${flashGoals.includes(i) ? 'is-flash' : ''}`}>
                  {goalStates[i] ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                  <span>{g.label}</span>
                </li>
              ))}
            </ol>
            {level.tryThis && !isComplete && (
              <p className="try-this">
                <span className="try-this-label">Try this</span> {level.tryThis}
              </p>
            )}
            {isComplete ? (
              <div className="goal-actions">
                <span className="goal-cleared">
                  {actIndex < CANVAS_CURRICULUM.length - 1 ? 'Level cleared.' : 'Every level cleared.'}
                </span>
                {actIndex < CANVAS_CURRICULUM.length - 1 && (
                  <button className="btn btn-primary" onClick={() => setActIndex((i) => i + 1)}>
                    Next level <ArrowRight size={16} />
                  </button>
                )}
              </div>
            ) : (
              <div className="goal-actions">
                <button className={`btn ${hintMode === 'hint' ? 'is-on' : ''}`} onClick={() => setHintMode((m) => (m === 'hint' ? null : 'hint'))}>
                  <Lightbulb size={16} /> Hint
                </button>
                <button className={`btn ${hintMode === 'autosolve' ? 'is-on' : ''}`} onClick={() => setHintMode('autosolve')}>
                  <Wand2 size={16} /> Solve
                </button>
              </div>
            )}
          </section>

          <section className="side-section">
            <h2 className="side-h">Story</h2>
            <div className="story">
              <StoryText text={level.storyNarrative} level={level.levelNumber} newIds={level.introduces} nodes={nodes} onHoverNode={setRefNode} />
            </div>
            {level.hiddenNote && <p className="side-note">{level.hiddenNote}</p>}
          </section>

          <section className="side-section">
            <h2 className="side-h">New words</h2>
            <div className="terms">
              {level.introduces.map((id) => {
                const c = conceptById(id)!;
                return (
                  <button
                    key={id}
                    className={`term ${openConcept === id ? 'is-on' : ''}`}
                    aria-expanded={openConcept === id}
                    onClick={() => setOpenConcept((o) => (o === id ? null : id))}
                  >
                    {c.term}
                  </button>
                );
              })}
            </div>
            {openConcept && <p className="side-note">{conceptById(openConcept)?.definition}</p>}
          </section>

          <section className="side-section">
            <h2 className="side-h">History</h2>
            <p className="side-note">{fact}</p>
          </section>

          <div className="side-more">
            <details className="disclosure">
              <summary>
                Glossary <span className="side-count">{allSoFar.length}</span>
                <ChevronDown size={16} />
              </summary>
              <dl className="glossary">
                {allSoFar.map((c) => (
                  <div key={c.id}>
                    <dt>
                      {c.term} <span className="side-count">L{c.level}</span>
                    </dt>
                    <dd>{c.definition}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </div>
        </aside>

        {/* ── right: the system ──────────────────────────────────── */}
        <main
          className={`wb-canvas ${pendingWire ? 'is-wiring' : ''}`}
          ref={canvasRef}
          onMouseDown={(e) => {
            const t = e.target as Element;
            if (t === canvasRef.current || t === planeRef.current || t.tagName === 'svg') {
              panning.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
            }
          }}
          onWheel={(e) => {
            // panels scroll their own content; only the canvas itself zooms
            if ((e.target as Element).closest('.trace, .inspector, .hint-card, .dock, .toast')) return;
            const rect = canvasRef.current!.getBoundingClientRect();
            zoomAround(e.deltaY < 0 ? 1.08 : 1 / 1.08, e.clientX - rect.left, e.clientY - rect.top);
          }}
        >
          <div className="canvas-transform-plane" ref={planeRef} style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
            <WireRenderer
              wires={wires}
              nodes={nodes}
              packets={packets}
              pendingWire={pendingWire}
              onDeleteWire={disconnect}
              portPositions={portPositions}
              justConnectedId={justConnected}
              activeWireId={activeWireId}
              flows={level.trafficControl ? flow.link : undefined}
              dotScale={dotScale}
            />
            {nodes.map((node) => (
              <div
                key={node.id}
                className="canvas-node-wrapper"
                data-node-wrap={node.id}
                style={{ left: node.position.x, top: node.position.y }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {node.type === 'browser' ? (
                  <BrowserMonitor
                    node={node}
                    levelNumber={level.levelNumber}
                    mechanics={mech}
                    client={client}
                    crowd={level.trafficControl ? crowd : undefined}
                    now={now}
                    isPendingWireActive={!!pendingWire}
                    highlighted={refNode === node.id}
                    onAction={startRequest}
                    onSelectBerth={(berth) => setClient((c) => ({ ...c, berth }))}
                    onStartWire={handleStartWire}
                    onEndWire={handleEndWire}
                    onOpenCode={setCodeNodeId}
                  />
                ) : (
                  <NodeRenderer
                    node={node}
                    levelNumber={level.levelNumber}
                    mechanics={mech}
                    metrics={metrics[node.id]}
                    activity={activity?.nodeId === node.id ? activity.text : undefined}
                    cacheWarm={warmCaches.includes(node.id)}
                    queue={node.type === 'queue' ? queue : undefined}
                    isPendingWireActive={!!pendingWire}
                    highlighted={refNode === node.id}
                    onStartWire={handleStartWire}
                    onEndWire={handleEndWire}
                    onOpenCode={setCodeNodeId}
                  />
                )}
              </div>
            ))}
            <WireRenderer wires={wires} nodes={nodes} packets={packets} pendingWire={null} portPositions={portPositions} layer="packets" />
          </div>

          <div className="dock" onMouseDown={(e) => e.stopPropagation()}>
            {level.trafficControl && (
              <div className="dock-group" title="Simulated time">
                <Clock size={16} />
                <span className="dock-value">{clockText(flow.t)}</span>
                {simScale ? (
                  <span className="dock-dim">×{TIME_SCALE}</span>
                ) : (
                  <span className="dock-dim" title="Slow motion: time holds still while the request is shown">
                    <Pause size={14} />
                  </span>
                )}
                <span className="dock-dot" aria-hidden />
                <span className="dock-dim">{inr(dotScale)} req/s</span>
              </div>
            )}
            <div className="dock-group">
              <span className="dock-label dock-speed-label">Speed</span>
              <div className="seg" role="group" aria-label="Speed">
                {(['step', 'slow', 'normal'] as Speed[]).map((sp) => (
                  <button
                    key={sp}
                    className={`seg-btn ${speed === sp ? 'is-on' : ''}`}
                    aria-pressed={speed === sp}
                    onClick={() => {
                      setSpeed(sp);
                      store.set('odyssey_speed', sp);
                    }}
                  >
                    {sp === 'step' ? 'Step' : sp === 'slow' ? 'Slow' : 'Normal'}
                  </button>
                ))}
              </div>
            </div>
            {level.trafficControl && (
              <label className="dock-group">
                <span className="dock-label">Traffic</span>
                <input
                  type="range"
                  className="dock-slider"
                  min={10}
                  max={sliderMax}
                  step={10}
                  value={rps}
                  onChange={(e) => setRps(parseInt(e.target.value, 10))}
                />
                <span className="dock-value dock-rps">{rps.toLocaleString('en-US')} req/s</span>
              </label>
            )}
            <div className="dock-group">
              <button className="icon-btn icon-btn-sm" onClick={() => setFitNonce((n) => n + 1)} title="Fit">
                <Scan size={16} />
              </button>
            </div>
          </div>

          {toast && (
            <div className={`toast toast-${toast.type}`} role="status" onMouseDown={(e) => e.stopPropagation()}>
              {toast.type === 'error' ? <AlertCircle size={16} /> : toast.type === 'success' ? <CheckCircle2 size={16} /> : <Info size={16} />}
              <div className="toast-body">
                <div className="toast-title">{toast.title}</div>
                {toast.message && <div className="toast-msg">{toast.message}</div>}
              </div>
              <button className="icon-btn icon-btn-sm" onClick={() => setToast(null)} title="Dismiss">
                <X size={16} />
              </button>
            </div>
          )}

          {traceRun && (
            <RequestTrace
              hops={traceRun.hops}
              activeIndex={run ? activeIdx : -1}
              running={!!run}
              outcome={outcomeLine}
              waiting={!!run?.waiting}
              onNext={nextStep}
            />
          )}

          {hintMode && (
            <GuidedHandHint
              steps={level.solution}
              mode={hintMode}
              isDone={stepDone}
              locate={locate}
              busy={!!run}
              levelComplete={isComplete}
              onApplyStep={applyStep}
              onClose={closeHint}
            />
          )}

          <NodeInspector node={codeNode} source={codeSource} onClose={() => setCodeNodeId(null)} />
          <MascotGuide line={guideLine} canvas={canvasRef.current} zoom={zoom} />
          {resultCard && (
            <div className="hint-card is-result" onMouseDown={(e) => e.stopPropagation()} role="status">
              <Mascot pose={resultCard.status === 200 ? 'congrats' : 'confused'} size={96} />
              <div className="hint-card-body">
                <div className={`hint-card-head tone-${resultCard.status === 200 ? 'ok' : resultCard.status >= 400 && resultCard.status < 500 ? 'warn' : 'err'}`}>
                  <span>
                    {resultCard.status === 0 ? 'No connection' : `${resultCard.status} ${resultCard.statusText} · ${resultCard.latencyMs >= 1000 ? `${(resultCard.latencyMs / 1000).toFixed(1)} s` : `${resultCard.latencyMs} ms`}`}
                  </span>
                  <button className="icon-btn icon-btn-sm" onClick={() => setGuideOpen(false)} title="Close">
                    <X size={16} />
                  </button>
                </div>
                <p className="hint-card-text">{resultCard.detail}</p>
              </div>
            </div>
          )}

          {cleared > 0 && isComplete && (
            <LevelCleared
              level={level}
              next={CANVAS_CURRICULUM[actIndex + 1]}
              // the result the level asked for: a 200 OK, or in Level 2 the timeout you were meant to cause
              firstFail={wantStatus === 200 ? summarize(outcomes.find((o) => o.status !== 200)) : undefined}
              win={summarize([...outcomes].reverse().find((o) => o.status === wantStatus))}
              before={ticketBefore}
              after={passed.length}
              total={CANVAS_CURRICULUM.length}
              onNext={() => setActIndex((i) => i + 1)}
              onStay={() => setCleared(0)}
              onTicket={() => {
                setCleared(0);
                setTicketOpen('finale');
              }}
            />
          )}
          {ticketOpen && (
            <TicketOverlay
              passed={passed}
              total={CANVAS_CURRICULUM.length}
              pnr={pnr}
              name={bookedBy}
              finale={ticketOpen === 'finale'}
              onName={nameTicket}
              onClose={() => setTicketOpen(null)}
            />
          )}
          {intro && <Intro onStart={endIntro} />}
        </main>
      </div>
    </div>
  );
};

const PERSONA_NAME = PERSONA.name;
const nextFreeBerth = (booked: string[]) =>
  Array.from({ length: 16 }, (_, i) => String(i + 1)).find((b) => !BERTHS_TAKEN.has(b) && !booked.includes(b)) ?? '16';
const eTicketSms = (r: { id: number; berth: string }) => `SMS: PNR 84${String(2000 + r.id)}61 · ${TRIP.coach}/${r.berth} confirmed`;

// 1, 2, 5, 10, 20, 50… so the dot legend is a readable number
const niceScale = (x: number) => {
  if (x <= 1) return 1;
  const p = 10 ** Math.floor(Math.log10(x));
  return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= x) ?? 10 * p;
};

// simulated time of day: every level opens just before Tatkal at 10:00 AM
const clockText = (t: number) => {
  const total = 9 * 3600 + 59 * 60 + 40 + Math.floor(t);
  const hh = Math.floor(total / 3600) % 24;
  const mm = Math.floor(total / 60) % 60;
  const ss = total % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};
