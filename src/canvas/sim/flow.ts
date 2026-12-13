// The crowd, modelled as totals over time (a fluid queue model), not as
// thousands of individual requests. Every server — and the database when reads
// matter — is a waiting line:
//
//   arrivals λ (req/s) ──► [ backlog B ] ──► finishes at most μ = capacity (req/s)
//
//   B(t + dt) = clamp(B + (λ − μ)·dt, 0, μ·T)
//
// The cap μ·T is where the timeout bites: anyone further back than T seconds of
// work gives up, so at saturation λ − μ requests per second time out. One
// person's wait is W = B / μ (Little's Law: L = λW, read the other way round).

import { CanvasNode, CanvasWire, LevelMechanics } from '../types';
import { cacheFor, dbRoutes, graph, instancesOf, reachableShards, trafficTargets } from './graph';

export const TIMEOUT_S = 10; // the browser gives up after this many (simulated) seconds
export const TIME_SCALE = 5;
export const CACHE_TTL_S = 5; // avail:B2 is stored with EX 5 // simulated seconds per real second: the "×5" on the clock

export interface FlowState {
  t: number; // simulated seconds since the level started
  backlog: Record<string, number>; // requests waiting in front of each node
  arriving: Record<string, number>; // λ per node, req/s
  capacity: Record<string, number>; // μ per node, req/s
  served: Record<string, number>; // completions per second per node
  gaveUp: Record<string, number>; // timeouts per second per node
  link: Record<string, number>; // req/s along each wire, for the moving dots
  shed: Record<string, number>; // a leftover line clearing after an overload ends: req/s leaving it (served or timed out)
}

export const emptyFlow = (): FlowState => ({ t: 0, backlog: {}, arriving: {}, capacity: {}, served: {}, gaveUp: {}, link: {}, shed: {} });

const queueStep = (B: number, lambda: number, mu: number, dt: number) => {
  const max = mu * TIMEOUT_S;
  const next = Math.min(max, Math.max(0, B + (lambda - mu) * dt));
  const saturated = next >= max - 1e-6 && lambda > mu;
  const served = next > 0 || lambda > mu ? mu : lambda;
  return { B: next, served, gaveUp: saturated ? lambda - mu : 0 };
};

export function stepFlow(
  prev: FlowState,
  nodes: CanvasNode[],
  wires: CanvasWire[],
  rps: number,
  mech: LevelMechanics,
  dt: number // simulated seconds
): FlowState {
  const { byId, outWires } = graph(nodes, wires);
  const s: FlowState = { ...emptyFlow(), t: prev.t + dt };
  const { entry, backends, browserWire } = trafficTargets(nodes, wires);
  const inst = backends.reduce((a, n) => a + instancesOf(n), 0);
  const add = (rec: Record<string, number>, id: string, v: number) => (rec[id] = (rec[id] ?? 0) + v);

  if (browserWire) s.link[browserWire.id] = rps;

  // 1. servers. A server that just lost its traffic (cable moved, wire cut) still works
  // through the line it already has: those requests are inside it and don't vanish.
  const servers = nodes.filter((n) => n.type === 'server' && (backends.includes(n) || (prev.backlog[n.id] ?? 0) > 0));
  for (const server of servers) {
    const lambda = inst && backends.includes(server) ? (rps * instancesOf(server)) / inst : 0;
    const mu = mech.serverCapacityRps * instancesOf(server);
    // Tatkal is a spike, not a ramp: lakhs press Book in the same second. The moment arrivals
    // first pass capacity, that crowd is already in line, so the line starts full (10 s of work)
    // instead of growing slowly. Otherwise a quick Book right after the rush starts finds a short
    // line and gets a slow 200 OK, which contradicts the full line shown a moment later.
    const wasOver = (prev.arriving[server.id] ?? 0) > (prev.capacity[server.id] ?? Infinity);
    const rushStarts = lambda > mu && !wasOver;
    const B0 = rushStarts ? mu * TIMEOUT_S : prev.backlog[server.id] ?? 0;
    const q = queueStep(B0, lambda, mu, dt);
    // When the overload ends, the line left over from it can't outlive the browser timeout:
    // everyone in it pressed Book during the rush and gives up 10 s later if not served. So it
    // clears within TIMEOUT_S, not at the trickle of μ − λ (25/s at 225 vs 250: 100 s).
    const shedRate = lambda <= mu && B0 > 0 ? (wasOver ? B0 / TIMEOUT_S : prev.shed?.[server.id] ?? 0) : 0;
    if (shedRate > mu - lambda) {
      q.B = Math.max(0, B0 - shedRate * dt);
      q.served = mu;
      q.gaveUp = shedRate - (mu - lambda); // the ones whose browser gave up before their turn
      if (q.B > 0) s.shed[server.id] = shedRate;
    }
    s.backlog[server.id] = q.B;
    s.arriving[server.id] = lambda;
    s.capacity[server.id] = mu;
    s.served[server.id] = q.served;
    s.gaveUp[server.id] = q.gaveUp;
    if (entry?.type === 'balancer') {
      const w = outWires(entry.id).find((x) => x.targetNodeId === server.id);
      if (w) s.link[w.id] = lambda;
    }
  }
  if (entry?.type === 'balancer') {
    s.arriving[entry.id] = rps;
    s.served[entry.id] = rps;
  }

  // 2. what each server sends onwards, per finished request
  const dbLoad: Record<string, number> = {};
  for (const server of servers) {
    const out = s.served[server.id];
    const cached = cacheFor(server, nodes, wires);
    // with a cache, only the miss after each expiry reaches the database: one count per TTL (5 s)
    const reads = mech.readHeavy ? (cached ? Math.min(out, 1 / CACHE_TTL_S) : out) : out;
    for (const w of outWires(server.id)) {
      const t = byId.get(w.targetNodeId);
      if (!t) continue;
      if (t.type === 'redis') s.link[w.id] = out;
      if (t.type === 'queue') s.link[w.id] = out * 0.2;
    }
    if (mech.sharding) {
      const shards = reachableShards(server, nodes, wires);
      for (const sh of shards) {
        const w = outWires(server.id).find((x) => x.targetNodeId === sh.id);
        if (w) s.link[w.id] = out / shards.length;
        add(dbLoad, sh.id, out / shards.length);
      }
    } else {
      for (const r of dbRoutes(server, nodes, wires)) {
        r.wires.forEach((w) => add(s.link, w.id, reads));
        add(dbLoad, r.db.id, reads);
      }
    }
  }

  // 3. the database: a waiting line too, but only when reads are the lesson (Level 6)
  for (const db of nodes.filter((n) => n.type === 'database')) {
    const lambda = dbLoad[db.id] ?? 0;
    s.arriving[db.id] = lambda;
    if (mech.readHeavy) {
      const mu = (db.data.queryCapacity as number) ?? 800;
      const q = queueStep(prev.backlog[db.id] ?? 0, lambda, mu, dt);
      s.backlog[db.id] = q.B;
      s.capacity[db.id] = mu;
      s.served[db.id] = q.served;
      s.gaveUp[db.id] = q.gaveUp;
    } else {
      s.served[db.id] = lambda;
    }
  }
  return s;
}

// How long a request arriving now would wait at `nodeId`, in simulated seconds
export const waitAt = (f: FlowState, nodeId: string) => {
  const mu = f.capacity[nodeId];
  // a clearing line moves faster than μ: its front loses the served and the timed-out alike
  const front = f.shed?.[nodeId] ? f.shed[nodeId] + (f.arriving[nodeId] ?? 0) : mu;
  return front ? (f.backlog[nodeId] ?? 0) / front : 0;
};

// The crowd's totals, for the strip above the monitor
export function crowdTotals(f: FlowState, nodes: CanvasNode[], wires: CanvasWire[], rps: number) {
  const { backends } = trafficTargets(nodes, wires);
  const busy = nodes.filter((n) => n.type === 'server' && !backends.includes(n) && (f.backlog[n.id] ?? 0) > 0);
  const sum = (rec: Record<string, number>, ids: string[]) => ids.reduce((a, id) => a + (rec[id] ?? 0), 0);
  const ids = backends.map((b) => b.id);
  const dbs = nodes.filter((n) => n.type === 'database').map((n) => n.id);
  const waiting = sum(f.backlog, ids) + sum(f.backlog, busy.map((b) => b.id)) + sum(f.backlog, dbs);
  const gaveUp = Math.max(sum(f.gaveUp, ids), 0) + sum(f.gaveUp, dbs);
  const reached = backends.length > 0;
  return {
    arriving: rps,
    waiting,
    gaveUp: reached ? Math.min(rps, gaveUp) : rps,
    booked: reached ? Math.max(0, Math.min(rps, sum(f.served, ids)) - sum(f.gaveUp, dbs)) : 0,
    wait: reached ? Math.max(...ids.map((id) => waitAt(f, id)), ...dbs.map((id) => waitAt(f, id)), 0) : 0
  };
}
