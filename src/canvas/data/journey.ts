// What each level leaves the player with: the station it adds to Bukesh's ticket, the idea they
// can now explain in their own words, and where they will meet it outside the game.
// Indexed like CANVAS_CURRICULUM. Keep "meetIt" to everyday situations and well-known tools;
// never claim what a specific company runs internally.

export interface LevelTakeaway {
  station: string;
  canExplain: string;
  meetIt: string;
}

export const JOURNEY: LevelTakeaway[] = [
  {
    station: 'Server',
    canExplain: 'what a request and a response are, and why the server, not the browser, talks to the database.',
    meetIt: 'Every app you open. Each tap sends a request, and each screen you see is a response.'
  },
  {
    station: 'Capacity',
    canExplain: 'why a busy site gets slow before it fails, and why your request times out instead of showing an error.',
    meetIt: 'Exam results at 10 AM, a flash sale at noon, tickets for a big match going on sale.'
  },
  {
    station: 'Load balancer',
    canExplain: 'how one web address can be answered by many copies of the same program.',
    meetIt: 'Almost every large site sits behind a load balancer, such as Nginx, HAProxy or one from a cloud provider.'
  },
  {
    station: 'Redis sessions',
    canExplain: 'why adding servers can log people out, and why login state moves to a store every server shares.',
    meetIt: 'Staying logged in while a site runs on many servers: your cart, your bank session.'
  },
  {
    station: 'PgBouncer',
    canExplain: 'why a database limits its connections, and how a pool lets many instances share a few.',
    meetIt: 'Large PostgreSQL setups often put a connection pooler such as PgBouncer in front of the database.'
  },
  {
    station: 'Redis cache',
    canExplain: 'how a cache with a short expiry turns thousands of identical questions into one.',
    meetIt: 'Seat counts, prices, trending lists: anything many people read and few people change.'
  },
  {
    station: 'Job queue',
    canExplain: 'which work a user should wait for, and how a queue and a worker do the rest afterwards.',
    meetIt: 'The "order confirmed" screen that appears before the confirmation email does.'
  },
  {
    station: 'Shards',
    canExplain: 'why one database stops being enough, and how a shard key decides which database holds each row.',
    meetIt: 'Very large apps split their users and data across many databases.'
  }
];

// Waitlist status of Bukesh's ticket: the number counts down as levels are cleared,
// RAC with one level left, confirmed when all are done.
export type TicketStatus = { code: 'WL' | 'RAC' | 'CNF'; label: string };
export const ticketStatus = (cleared: number, total: number): TicketStatus => {
  const left = total - cleared;
  if (left <= 0) return { code: 'CNF', label: 'CNF' };
  if (left === 1) return { code: 'RAC', label: 'RAC' };
  return { code: 'WL', label: `WL ${left}` };
};
