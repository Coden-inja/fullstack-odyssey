// Portrait phones: the system stacks top to bottom in the order a request travels, instead of
// left to right. One entry per level: rows of cards, each in the left half, the right half or
// the middle. Sides are picked so no wire is hidden behind a card it does not connect to.

export type Side = 'l' | 'r' | 'c';
export type PhoneRow = [id: string, side: Side][];

export const STACK_W = 380; // width of the stacked layout, in canvas px
export const STACK_GAP = 64; // between rows: room for a wire and a packet label
const HALF_W = 184;
const CARD_W = 230;
const PHONE_W = 240; // Bukesh's screen is a phone here: 9:19.5, so 520 tall

const top: PhoneRow = [['node-browser', 'c']];
const balancer: PhoneRow = [['node-balancer', 'c']];
const fleet: PhoneRow = [['node-fleet', 'c']];
const single: PhoneRow[] = [top, [['node-server-1', 'c']], [['node-db-primary', 'c']]];
const pair: PhoneRow = [['node-server-1', 'l'], ['node-server-2', 'r']];

const ROWS: Record<number, PhoneRow[]> = {
  1: single,
  2: single,
  3: [top, [['node-balancer', 'r']], pair, [['node-db-primary', 'c']]],
  4: [top, balancer, pair, [['node-db-primary', 'l'], ['node-redis', 'r']]],
  5: [top, balancer, [['node-fleet', 'l']], [['node-pool', 'r']], [['node-db-primary', 'l']]],
  6: [top, balancer, fleet, [['node-cache', 'l'], ['node-pool', 'r']], [['node-db-primary', 'r']]],
  7: [top, balancer, fleet, [['node-pool', 'l'], ['node-queue', 'r']], [['node-db-primary', 'l']]],
  8: [top, balancer, fleet, [['node-shard-a', 'l'], ['node-shard-b', 'r']], [['node-shard-c', 'c']]]
};

export interface Slot {
  x: number;
  y: number;
  w: number;
}

// Where every card goes, given how tall each one is
export const stackLayout = (level: number, heights: Record<string, number>): Record<string, Slot> => {
  const out: Record<string, Slot> = {};
  let y = 0;
  for (const row of ROWS[level] ?? []) {
    for (const [id, side] of row) {
      const w = id === 'node-browser' ? PHONE_W : side === 'c' ? CARD_W : HALF_W;
      out[id] = { w, y, x: side === 'l' ? 0 : side === 'r' ? STACK_W - w : (STACK_W - w) / 2 };
    }
    y += Math.max(...row.map(([id]) => heights[id] ?? 140)) + STACK_GAP;
  }
  return out;
};
