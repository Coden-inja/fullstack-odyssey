// The vocabulary ledger. A level may only use a term once the level that
// introduces it has been reached — utils/conceptLint.ts enforces this.
// Definitions themselves may only lean on concepts from the same or earlier levels.

import { PERSONA } from './story';

export interface Concept {
  id: string;
  term: string;
  aliases: string[];
  level: number;
  definition: string;
}

export const CONCEPTS: Concept[] = [
  // ── Level 1 ──────────────────────────────────────────────
  {
    id: 'client',
    term: 'client',
    aliases: [],
    level: 1,
    definition: `The program that starts the conversation. Here it is ${PERSONA.name}’s browser.`
  },
  {
    id: 'server',
    term: 'server',
    aliases: ['servers'],
    level: 1,
    definition:
      'A program that waits for someone to talk to it. Stop the program, and the machine is just a machine.'
  },
  {
    id: 'port',
    term: 'port',
    aliases: [],
    level: 1,
    definition:
      'A number that tells the machine which program a message is for. listen(3000) claims port 3000.'
  },
  {
    id: 'connection',
    term: 'connection',
    aliases: ['connections', 'socket'],
    level: 1,
    definition:
      'An open two-way line between two programs. Opening one takes a few messages back and forth first.'
  },
  {
    id: 'http',
    term: 'HTTP',
    aliases: [],
    level: 1,
    definition: 'The language browsers and servers share: a method (GET, POST), a path (/api/bookings), headers and a body.'
  },
  {
    id: 'request',
    term: 'request',
    aliases: ['requests'],
    level: 1,
    definition: 'One message asking the server to do something, like POST /api/bookings.'
  },
  {
    id: 'response',
    term: 'response',
    aliases: ['responses'],
    level: 1,
    definition: 'The server’s reply to one request: a status code plus a body.'
  },
  {
    id: 'database',
    term: 'database',
    aliases: ['PostgreSQL', 'Postgres'],
    level: 1,
    definition:
      'A separate program that keeps data on disk, so a restart loses nothing.'
  },
  {
    id: 'sql',
    term: 'SQL',
    aliases: [],
    level: 1,
    definition: 'The language for asking a database to read or write rows: SELECT, INSERT, UPDATE.'
  },
  {
    id: 'status-code',
    term: 'status code',
    aliases: ['200 OK', '500'],
    level: 1,
    definition:
      'The verdict on a request, in 3 digits. 2xx: it worked. 4xx: the request was the problem. 5xx: the server failed.'
  },
  {
    id: 'latency',
    term: 'latency',
    aliases: [],
    level: 1,
    definition: 'How long one request takes from click to answer, in milliseconds (ms).'
  },

  // ── Level 2 ──────────────────────────────────────────────
  {
    id: 'rps',
    term: 'requests per second',
    aliases: ['req/s', 'traffic'],
    level: 2,
    definition: 'How many requests arrive each second. At 10:00 AM it jumps from a handful to hundreds.'
  },
  {
    id: 'capacity',
    term: 'capacity',
    aliases: [],
    level: 2,
    definition:
      'The most requests per second a server can finish. Past it, they pile up.'
  },
  {
    id: 'cpu',
    term: 'CPU',
    aliases: [],
    level: 2,
    definition: 'The chip that runs the server’s code. At 100% it cannot start anything new until something finishes.'
  },
  {
    id: 'overload',
    term: 'overload',
    aliases: ['overloaded'],
    level: 2,
    definition: 'More arrives than can be finished, so the line and the wait grow every second.'
  },
  {
    id: 'timeout',
    term: 'timeout',
    aliases: ['504', 'Gateway Timeout', 'timed out', 'times out'],
    level: 2,
    definition:
      'Giving up after waiting too long. That’s what 504 Gateway Timeout tells you.'
  },
  {
    id: 'littles-law',
    term: 'Little’s Law',
    aliases: ["Little's Law"],
    level: 2,
    definition:
      'Requests in the system = how fast they arrive × how long each one stays.'
  },

  // ── Level 3 ──────────────────────────────────────────────
  {
    id: 'vertical-scaling',
    term: 'vertical scaling',
    aliases: [],
    level: 3,
    definition: 'Buying a bigger machine. Simple, until you own the biggest one.'
  },
  {
    id: 'horizontal-scaling',
    term: 'horizontal scaling',
    aliases: [],
    level: 3,
    definition: 'Running more copies of the same program on more machines.'
  },
  {
    id: 'instance',
    term: 'instance',
    aliases: ['instances'],
    level: 3,
    definition: 'One running copy of your server program. Server 1 and Server 2 are two instances of the same code.'
  },
  {
    id: 'load-balancer',
    term: 'load balancer',
    aliases: ['balancer', 'Nginx'],
    level: 3,
    definition:
      'Takes every request and passes it to one of several instances, so the browser needs only one address.'
  },
  {
    id: 'round-robin',
    term: 'round-robin',
    aliases: ['round robin'],
    level: 3,
    definition: 'Taking turns: request 1 to Server 1, request 2 to Server 2, request 3 back to Server 1.'
  },

  // ── Level 4 ──────────────────────────────────────────────
  {
    id: 'session',
    term: 'session',
    aliases: ['sessions'],
    level: 4,
    definition: `What a server remembers about you between requests, e.g. “session 8f3a belongs to ${PERSONA.name}”.`
  },
  {
    id: 'cookie',
    term: 'cookie',
    aliases: ['sid'],
    level: 4,
    definition: `A small value the browser stores and sends back with every request. Here: ${PERSONA.name}’s session id, sid=8f3a.`
  },
  {
    id: '401',
    term: '401 Unauthorized',
    aliases: ['401'],
    level: 4,
    definition: 'The status code for “I don’t know who you are.”'
  },
  {
    id: 'stateless',
    term: 'stateless',
    aliases: ['stateful'],
    level: 4,
    definition:
      'A stateless server remembers nobody between requests, so any instance can answer anyone. A stateful one remembers.'
  },
  {
    id: 'redis',
    term: 'Redis',
    aliases: [],
    level: 4,
    definition:
      'A fast shared memory: SET a value, GET it back in under a millisecond. Every instance can use the same one.'
  },

  // ── Level 5 ──────────────────────────────────────────────
  {
    id: 'fleet',
    term: 'fleet',
    aliases: [],
    level: 5,
    definition: 'All instances of your server together. From Level 5 on they are drawn as one box.'
  },
  {
    id: 'connection-limit',
    term: 'connection limit',
    aliases: ['max_connections', 'too many clients'],
    level: 5,
    definition:
      'PostgreSQL runs a whole process for each connection, so it refuses new ones past max_connections, 100 by default.'
  },
  {
    id: 'connection-pool',
    term: 'connection pool',
    aliases: ['pool', 'pooling', 'PgBouncer', 'pooled'],
    level: 5,
    definition:
      'A few open database connections that many requests take turns borrowing.'
  },

  // ── Level 6 ──────────────────────────────────────────────
  {
    id: 'read-heavy',
    term: 'read-heavy',
    aliases: [],
    level: 6,
    definition: 'Far more reads than writes. Berth availability is checked thousands of times for every booking.'
  },
  {
    id: 'cache',
    term: 'cache',
    aliases: ['cached', 'caching', 'cache hit', 'cache miss'],
    level: 6,
    definition:
      'A saved copy of an answer. Hit: the copy was there. Miss: work it out, then save it.'
  },
  {
    id: 'ttl',
    term: 'TTL',
    aliases: [],
    level: 6,
    definition: 'Time to live: how long a copy is kept before it’s thrown away.'
  },
  {
    id: 'cache-stampede',
    term: 'cache stampede',
    aliases: ['thundering herd'],
    level: 6,
    definition:
      'A popular copy expires, everyone misses at once, and they all run to the database together.'
  },

  // ── Level 7 ──────────────────────────────────────────────
  {
    id: 'synchronous',
    term: 'synchronous',
    aliases: [],
    level: 7,
    definition: 'The caller waits for each step to finish before doing anything else.'
  },
  {
    id: 'asynchronous',
    term: 'asynchronous',
    // not 'async': it is a JavaScript keyword in every level's server code
    aliases: [],
    level: 7,
    definition: 'The caller hands the work off and carries on. The work finishes later, somewhere else.'
  },
  {
    id: 'job-queue',
    term: 'job queue',
    aliases: ['queue', 'queued', 'BullMQ'],
    level: 7,
    definition: 'A to-do list kept outside the server (here in Redis), so a server restart loses nothing.'
  },
  {
    id: 'worker',
    term: 'worker',
    aliases: ['workers'],
    level: 7,
    definition: 'A separate program that takes jobs off the queue and does the slow work.'
  },

  // ── Level 8 ──────────────────────────────────────────────
  {
    id: 'index',
    term: 'index',
    aliases: ['B-tree'],
    level: 8,
    definition:
      'Like the index of a book: it finds a row without reading the whole table. Fast while it fits in RAM.'
  },
  {
    id: 'shard',
    term: 'shard',
    aliases: ['shards', 'sharding', 'sharded', 'partitioning'],
    level: 8,
    definition: 'One of several independent databases, each holding a slice of the rows.'
  },
  {
    id: 'shard-key',
    term: 'shard key',
    aliases: ['modulo'],
    level: 8,
    definition: 'The column that decides which shard a row lives on. Rule here: shard = user_id % number_of_shards.'
  },
  {
    id: 'consistent-hashing',
    term: 'consistent hashing',
    aliases: [],
    level: 8,
    definition:
      'A way to place rows so that adding a shard moves only a few of them. With plain modulo, most would move.'
  }
];

export const conceptById = (id: string) => CONCEPTS.find((c) => c.id === id);

export const conceptsUpTo = (level: number) => CONCEPTS.filter((c) => c.level <= level);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// One regex per concept, matching the term or any alias as a whole word
export const conceptPattern = (c: Concept) =>
  new RegExp(`(?<![\\w-])(${[c.term, ...c.aliases].map(escape).join('|')})(?![\\w-])`, 'i');
