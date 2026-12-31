import { LevelDefinition } from '../types';
import { browserNode, makeNode, makeWire } from './nodeFactory';
import { PERSONA } from './story';

// Every level opens with its problem live and the fix unwired: you see it fail,
// then you build the repair. Text only uses concepts from data/concepts.ts that
// this level or an earlier one introduced (checked by utils/conceptLint.ts).
// The setting (who, which train, which site) lives in data/story.ts.

const CAP = 250;
const G = PERSONA.name;

export const CANVAS_CURRICULUM: LevelDefinition[] = [
  // ─────────────────────────────────────────────── LEVEL 1
  {
    id: 'level-1-first-request',
    levelNumber: 1,
    title: `${G}’s First Request`,
    subtitle: 'One browser, one server, one database',
    inOneLine: `A server is a program that waits. ${G}’s browser sends it a request, then waits too, until a response comes back.`,
    storyNarrative: `${G} needs a berth on tomorrow’s Avantika Express to Mumbai. You run the booking site.\n\nHis browser is the client. It opens a connection to Server 1 on port 3000 and sends an HTTP request: \`POST /api/bookings\`.\n\nServer 1 is just a program, and it forgets everything when it restarts. So it sends SQL to a database, PostgreSQL, which saves the booking on disk.\n\nThe answer comes back the same way, with status code \`200 OK\`. Every hop adds latency, and ${G} feels all of it.`,
    tryThis: 'Press Book before you connect anything. See what breaks, then wire it up.',
    introduces: ['client', 'server', 'port', 'connection', 'http', 'request', 'response', 'database', 'sql', 'status-code', 'latency'],
    initialNodes: [
      browserNode(),
      makeNode('node-server-1', 'server', 'Server 1', 570, 150),
      makeNode('node-db-primary', 'database', 'PostgreSQL', 870, 150, { rows: 12480 })
    ],
    initialWires: [],
    simulatedTrafficRps: 1,
    trafficControl: false,
    mechanics: { serverCapacityRps: CAP },
    goals: [
      { kind: 'wire', from: 'node-browser', to: 'node-server-1', label: `Connect ${G}’s browser to Server 1` },
      { kind: 'wire', from: 'node-server-1', to: 'node-db-primary', label: 'Connect Server 1 to the database' },
      { kind: 'outcome', action: 'buy', status: 200, label: 'Book a berth and get 200 OK back' }
    ],
    solution: [
      { kind: 'wire', from: 'node-browser', to: 'node-server-1', text: 'Drag from the round jack on the laptop’s right edge and drop on Server 1.', touch: `Tap the round jack on ${G}’s screen, then tap Server 1.` },
      { kind: 'wire', from: 'node-server-1', to: 'node-db-primary', text: 'Drag from Server 1’s right dot and drop on PostgreSQL.', touch: 'Tap Server 1’s dot, then tap PostgreSQL.' },
      { kind: 'click', action: 'buy', text: `Press Book on ${G}’s screen and follow the request hop by hop.` }
    ],
    facts: [
      'India got public internet on 15 August 1995, when VSNL opened dial-up access to everyone.',
      'IRCTC started selling train tickets online in 2002. Before that, every berth was booked at a counter window.',
      'The first message sent over ARPANET, in October 1969, was “LO”. The receiving computer crashed before the rest of “LOGIN” arrived.'
    ],
  },

  // ─────────────────────────────────────────────── LEVEL 2
  {
    id: 'level-2-tatkal',
    levelNumber: 2,
    title: '10:00 AM: Tatkal Opens',
    subtitle: 'More requests than one server can finish',
    inOneLine: 'A server can finish only so many requests per second. Send it more, and everyone waits.',
    storyNarrative: `It’s 10:00 AM. Lakhs of people press Book in the same few seconds, and you have one server.\n\nEach booking needs a few milliseconds of its CPU, so Server 1 can finish about 250 requests per second. That is its capacity. Past it, the server is overloaded and the rest wait in line.\n\nLittle’s Law gives the length of that line: how fast people arrive × how long each one stays. When more arrive than leave, it never stops growing.\n\n${G} joins at the back. After 10 seconds his browser gives up: \`504 Gateway Timeout\`. Nothing crashed. Your server is working flat out, just not for him.`,
    tryThis: 'There is nothing to fix here. Break it on purpose and watch how it fails.',
    introduces: ['rps', 'capacity', 'cpu', 'overload', 'timeout', 'littles-law'],
    initialNodes: [
      browserNode(),
      makeNode('node-server-1', 'server', 'Server 1', 570, 150),
      makeNode('node-db-primary', 'database', 'PostgreSQL', 870, 150, { rows: 12481 })
    ],
    initialWires: [makeWire('node-browser', 'node-server-1'), makeWire('node-server-1', 'node-db-primary')],
    simulatedTrafficRps: 40,
    trafficControl: true,
    mechanics: { serverCapacityRps: CAP },
    goals: [
      { kind: 'traffic', minRps: 400, label: 'Push traffic past 400 requests per second' },
      { kind: 'outcome', action: 'buy', status: 504, label: `Book in the rush and see what ${G} gets` }
    ],
    solution: [
      { kind: 'traffic', rps: 450, text: 'Drag the traffic slider past 400 and watch the line at Server 1 grow.' },
      { kind: 'click', action: 'buy', text: `Press Book and watch ${G}’s place in line.` }
    ],
    facts: [
      'The Tatkal scheme for last-minute train bookings began in 1997. Since 2015, AC Tatkal opens at 10:00 AM and non-AC at 11:00 AM.',
      'Little’s Law was proved by John Little in 1961. It holds for almost anything that things enter and leave: ticket windows, toll plazas, servers.'
    ],
  },

  // ─────────────────────────────────────────────── LEVEL 3
  {
    id: 'level-3-second-copy',
    levelNumber: 3,
    title: 'Run a Second Copy',
    subtitle: 'Horizontal scaling and the load balancer',
    inOneLine: 'When one server isn’t enough, run a second copy and split the requests between them.',
    storyNarrative: `You could buy a bigger machine. That’s vertical scaling, and it ends at the biggest machine money can buy. Horizontal scaling adds machines instead: another instance of the same program, on a second one.\n\nServer 2 is already running, but ${G}’s browser knows only one address. So a load balancer, such as Nginx, stands in front and passes each request on. Round-robin is its simplest rule: one for Server 1, one for Server 2, repeat.\n\nRight now Server 1 gets all 450 requests per second and drowns. Split them and each server gets 225, under the 250 it can finish. Watch both lines drain.`,
    tryThis: 'Don’t forget: Server 2 needs the database too.',
    introduces: ['vertical-scaling', 'horizontal-scaling', 'instance', 'load-balancer', 'round-robin'],
    initialNodes: [
      browserNode(),
      makeNode('node-balancer', 'balancer', 'Load balancer', 550, 170),
      makeNode('node-server-1', 'server', 'Server 1', 820, 40),
      makeNode('node-server-2', 'server', 'Server 2', 820, 300),
      makeNode('node-db-primary', 'database', 'PostgreSQL', 1090, 170, { rows: 12481 })
    ],
    initialWires: [makeWire('node-browser', 'node-server-1'), makeWire('node-server-1', 'node-db-primary')],
    simulatedTrafficRps: 450,
    trafficControl: true,
    mechanics: { serverCapacityRps: CAP },
    goals: [
      { kind: 'wire', from: 'node-browser', to: 'node-balancer', label: `Move ${G}’s cable to the load balancer` },
      { kind: 'wire', from: 'node-balancer', to: 'node-server-1', label: 'Load balancer → Server 1' },
      { kind: 'wire', from: 'node-balancer', to: 'node-server-2', label: 'Load balancer → Server 2' },
      { kind: 'wire', from: 'node-server-2', to: 'node-db-primary', label: 'Server 2 → PostgreSQL' },
      { kind: 'outcome', action: 'buy', status: 200, minRps: 400, label: 'Book in the rush (400+) and get 200 OK' }
    ],
    solution: [
      { kind: 'wire', from: 'node-browser', to: 'node-balancer', text: 'Drag from the laptop’s jack to the load balancer. The old cable comes out by itself: one jack, one cable.', touch: `Tap the jack on ${G}’s screen, then tap the load balancer. The old cable comes out by itself: one jack, one cable.` },
      { kind: 'wire', from: 'node-balancer', to: 'node-server-1', text: 'Drag from the load balancer’s right dot to Server 1.', touch: 'Tap the load balancer’s dot, then tap Server 1.' },
      { kind: 'wire', from: 'node-balancer', to: 'node-server-2', text: 'Drag from the load balancer’s right dot to Server 2.', touch: 'Tap the load balancer’s dot, then tap Server 2.' },
      { kind: 'wire', from: 'node-server-2', to: 'node-db-primary', text: 'Drag from Server 2’s right dot to PostgreSQL.', touch: 'Tap Server 2’s dot, then tap PostgreSQL.' },
      { kind: 'click', action: 'buy', text: 'Press Book. If Server 1 is still clearing its old line, the next press goes to Server 2.' }
    ],
    facts: [
      'In October 2014 Flipkart’s first Big Billion Day sale buckled under the traffic, and its founders emailed every customer an apology the next day.',
      'Nginx was written by Igor Sysoev to handle 10,000 simultaneous connections on one machine, a challenge named “the C10k problem” in 1999.'
    ],
  },

  // ─────────────────────────────────────────────── LEVEL 4
  {
    id: 'level-4-logged-out',
    levelNumber: 4,
    title: 'Logged Out Mid-Booking',
    subtitle: '“Session expired, please log in again”',
    inOneLine: 'If a server remembers you only in its own memory, every other server sees a stranger.',
    storyNarrative: `${G} logged in a minute ago, on Server 1. It created a session, \`8f3a → ${G}\`, kept it in its own memory, and gave his browser a cookie, \`sid=8f3a\`, to show with every request.\n\nNow press Book twice. Server 1 knows him. Server 2 looks for \`8f3a\`, finds nothing and answers \`401 Unauthorized\`. ${G} reads “Session expired, please log in again” while his berth slips away.\n\nServer 1 is stateful: it knows something Server 2 doesn’t. Make both stateless. Keep sessions in Redis, a fast in-memory store that every instance can ask, and it no longer matters which one ${G} lands on.`,
    introduces: ['session', 'cookie', '401', 'stateless', 'redis'],
    initialNodes: [
      browserNode(),
      makeNode('node-balancer', 'balancer', 'Load balancer', 550, 170),
      makeNode('node-server-1', 'server', 'Server 1', 820, 40, { localSessions: [G] }),
      makeNode('node-server-2', 'server', 'Server 2', 820, 300, { localSessions: [] }),
      makeNode('node-redis', 'redis', 'Redis sessions', 1090, 300, { role: 'session' }),
      makeNode('node-db-primary', 'database', 'PostgreSQL', 1090, 40, { rows: 12482 })
    ],
    initialWires: [
      makeWire('node-browser', 'node-balancer'),
      makeWire('node-balancer', 'node-server-1'),
      makeWire('node-balancer', 'node-server-2'),
      makeWire('node-server-1', 'node-db-primary'),
      makeWire('node-server-2', 'node-db-primary')
    ],
    simulatedTrafficRps: 200,
    trafficControl: true,
    mechanics: { serverCapacityRps: CAP, sessions: true },
    goals: [
      { kind: 'wire', from: 'node-server-1', to: 'node-redis', label: 'Server 1 → Redis' },
      { kind: 'wire', from: 'node-server-2', to: 'node-redis', label: 'Server 2 → Redis' },
      { kind: 'outcome', action: 'buy', status: 200, servedBy: 'node-server-2', label: 'Get 200 OK from Server 2' }
    ],
    solution: [
      { kind: 'wire', from: 'node-server-1', to: 'node-redis', text: 'Drag from Server 1’s right dot to Redis, so its session is stored there.', touch: 'Tap Server 1’s dot, then tap Redis, so its session is stored there.' },
      { kind: 'wire', from: 'node-server-2', to: 'node-redis', text: 'Drag from Server 2’s right dot to Redis, so it can look sessions up there.', touch: 'Tap Server 2’s dot, then tap Redis, so it can look sessions up there.' },
      { kind: 'click', action: 'buy', text: 'Press Book twice: round-robin sends one of them to Server 2.' }
    ],
    facts: [
      'Hotmail, one of the first free web email services, was co-founded in 1996 by Sabeer Bhatia, who grew up in Bengaluru.',
      'Cookies were invented in 1994 by Lou Montulli at Netscape, so an online shopping cart could remember what you’d put in it.'
    ],
  },

  // ─────────────────────────────────────────────── LEVEL 5
  {
    id: 'level-5-too-many-connections',
    levelNumber: 5,
    title: 'Too Many Connections',
    subtitle: 'Four instances, one PostgreSQL',
    inOneLine: 'PostgreSQL limits its connections, and a few busy instances can use them all up.',
    storyNarrative: `Business is good: you now run 4 instances. From here on they’re drawn as one box, the fleet. Each one opens 30 connections to PostgreSQL, so 4 × 30 = 120.\n\nPostgreSQL starts a whole process for every connection, 5–10 MB each, so it sets a connection limit: \`max_connections = 100\`. Number 101 gets “\`FATAL: sorry, too many clients already\`”, and ${G} gets a \`500\`.\n\nBut a query needs its connection for only a few milliseconds. A connection pool such as PgBouncer keeps 20 open and lends them out, one query at a time. Your fleet shares 20 instead of hoarding 120.`,
    introduces: ['fleet', 'connection-limit', 'connection-pool'],
    hiddenInfra: ['sessions'],
    hiddenNote: 'Redis sessions from Level 4 still run. They’re hidden so you can focus on the database.',
    initialNodes: [
      browserNode(),
      makeNode('node-balancer', 'balancer', 'Load balancer', 550, 170),
      makeNode('node-fleet', 'server', 'App fleet', 820, 170, { instances: 4, connsPerInstance: 30 }),
      makeNode('node-pool', 'pool', 'PgBouncer', 1090, 330, { poolSize: 20 }),
      makeNode('node-db-primary', 'database', 'PostgreSQL', 1360, 170, { rows: 1_204_480, maxConnections: 100 })
    ],
    initialWires: [makeWire('node-browser', 'node-balancer'), makeWire('node-balancer', 'node-fleet'), makeWire('node-fleet', 'node-db-primary')],
    simulatedTrafficRps: 600,
    trafficControl: true,
    mechanics: { serverCapacityRps: CAP, connectionLimit: true },
    goals: [
      { kind: 'wire', from: 'node-fleet', to: 'node-pool', label: 'App fleet → PgBouncer' },
      { kind: 'wire', from: 'node-pool', to: 'node-db-primary', label: 'PgBouncer → PostgreSQL' },
      { kind: 'noWire', fromType: 'server', toType: 'database', label: 'Cut the fleet’s direct wire to PostgreSQL' },
      { kind: 'outcome', action: 'buy', status: 200, label: 'Book and get 200 OK' }
    ],
    solution: [
      { kind: 'wire', from: 'node-fleet', to: 'node-pool', text: 'Drag from the fleet’s right dot to PgBouncer.', touch: 'Tap the fleet’s dot, then tap PgBouncer.' },
      { kind: 'wire', from: 'node-pool', to: 'node-db-primary', text: 'Drag from PgBouncer’s right dot to PostgreSQL.', touch: 'Tap PgBouncer’s dot, then tap PostgreSQL.' },
      { kind: 'unwire', from: 'node-fleet', to: 'node-db-primary', text: 'Hover the direct fleet → PostgreSQL wire and click the ✕ in its middle.', touch: 'Tap the ✕ in the middle of the direct fleet → PostgreSQL wire.' },
      { kind: 'click', action: 'buy', text: 'Press Book: the query now borrows one of PgBouncer’s connections.' }
    ],
    facts: [
      'C-DOT, set up in 1984 under Sam Pitroda, built the digital telephone exchanges that took phone lines to small-town India.',
      'PostgreSQL grew out of POSTGRES, a research project Michael Stonebraker started at UC Berkeley in 1986.'
    ],
  },

  // ─────────────────────────────────────────────── LEVEL 6
  {
    id: 'level-6-availability-flood',
    levelNumber: 6,
    title: 'Everyone Checks Availability',
    subtitle: 'The same question, 3,000 times a second',
    inOneLine: 'When thousands ask the same question, work out the answer once and keep a copy.',
    storyNarrative: `Nobody books blind. Everyone keeps pressing Refresh on “AVL 12”, and each press makes PostgreSQL count the free berths in coach B2 again: \`SELECT count(*)\`.\n\nThat’s 3,000 identical questions a second for a database that can answer about 800. Checks and bookings get stuck in the same line. PgBouncer can’t help here: it saves connections, not CPU.\n\nYour site is read-heavy, so give it a cache. The server asks Redis first. If the copy is there (a hit), it answers in about 1 ms. If not (a miss), PostgreSQL counts once and Redis keeps the answer for 5 seconds, its TTL.\n\nThe catch: when that copy expires, every request misses at once and they all run to the database together. That’s a cache stampede.`,
    introduces: ['read-heavy', 'cache', 'ttl', 'cache-stampede'],
    hiddenInfra: ['sessions'],
    hiddenNote: 'Redis sessions still run, hidden.',
    initialNodes: [
      browserNode(),
      makeNode('node-balancer', 'balancer', 'Load balancer', 550, 170),
      makeNode('node-fleet', 'server', 'App fleet', 820, 170, { instances: 14, connsPerInstance: 30 }),
      makeNode('node-cache', 'redis', 'Redis cache', 1090, 10, { role: 'cache' }),
      makeNode('node-pool', 'pool', 'PgBouncer', 1090, 330, { poolSize: 20 }),
      makeNode('node-db-primary', 'database', 'PostgreSQL', 1360, 330, { rows: 1_904_220, maxConnections: 100, queryCapacity: 800 })
    ],
    initialWires: [makeWire('node-browser', 'node-balancer'), makeWire('node-balancer', 'node-fleet'), makeWire('node-fleet', 'node-pool'), makeWire('node-pool', 'node-db-primary')],
    simulatedTrafficRps: 3000,
    trafficControl: true,
    mechanics: { serverCapacityRps: CAP, connectionLimit: true, readHeavy: true },
    goals: [
      { kind: 'wire', from: 'node-fleet', to: 'node-cache', label: 'App fleet → Redis cache' },
      { kind: 'outcome', action: 'browse', status: 200, minRps: 2000, label: 'Refresh availability and get 200 OK' },
      { kind: 'outcome', action: 'buy', status: 200, minRps: 2000, label: 'Book in the rush and get 200 OK' }
    ],
    solution: [
      { kind: 'wire', from: 'node-fleet', to: 'node-cache', text: 'Drag from the fleet’s right dot to the Redis cache, then watch PostgreSQL’s line drain.', touch: 'Tap the fleet’s dot, then tap the Redis cache, and watch PostgreSQL’s line drain.' },
      { kind: 'click', action: 'browse', text: `Press Refresh on ${G}’s screen. The first press is a miss, the next one a hit.` },
      { kind: 'click', action: 'buy', text: 'Press Book: PostgreSQL has room for bookings again.' }
    ],
    facts: [
      'When Coldplay’s India concert tickets went on sale in September 2024, more than a crore people reportedly waited in line online at the same moment.',
      'Memcached, the cache much of the early web leaned on, was written by Brad Fitzpatrick in 2003 for LiveJournal.'
    ],
  },

  // ─────────────────────────────────────────────── LEVEL 7
  {
    id: 'level-7-e-ticket',
    levelNumber: 7,
    title: 'Waiting for the E-Ticket',
    subtitle: 'Why does booking take 3.2 seconds?',
    inOneLine: 'If a step can fail without losing the booking, nobody should wait for it.',
    storyNarrative: `The booking is saved in milliseconds. Then your server makes the PDF e-ticket (1.8 s), sends the SMS and email (1.4 s), and only then answers. That’s synchronous work, and ${G} watches a spinner for 3.2 seconds, scared to press Back.\n\nAsk one question: if the SMS fails, should he lose his berth? No. Then he shouldn’t wait for it.\n\nSo make that part asynchronous. Save the booking, put “send e-ticket” on a job queue such as BullMQ, and answer straight away.\n\nA worker picks the job up a moment later. If the SMS service is down, the job waits and tries again. The berth is already safe.`,
    introduces: ['synchronous', 'asynchronous', 'job-queue', 'worker'],
    hiddenInfra: ['sessions', 'cache'],
    hiddenNote: 'Sessions and the availability cache still run, hidden.',
    initialNodes: [
      browserNode(),
      makeNode('node-balancer', 'balancer', 'Load balancer', 550, 170),
      makeNode('node-fleet', 'server', 'App fleet', 820, 170, { instances: 4, connsPerInstance: 30 }),
      makeNode('node-pool', 'pool', 'PgBouncer', 1090, 60, { poolSize: 20 }),
      makeNode('node-queue', 'queue', 'Job queue', 1090, 340),
      makeNode('node-db-primary', 'database', 'PostgreSQL', 1360, 60, { rows: 2_310_904, maxConnections: 100 })
    ],
    initialWires: [makeWire('node-browser', 'node-balancer'), makeWire('node-balancer', 'node-fleet'), makeWire('node-fleet', 'node-pool'), makeWire('node-pool', 'node-db-primary')],
    simulatedTrafficRps: 600,
    trafficControl: true,
    mechanics: { serverCapacityRps: CAP, connectionLimit: true, slowSideEffects: true },
    goals: [
      { kind: 'wire', from: 'node-fleet', to: 'node-queue', label: 'App fleet → job queue' },
      { kind: 'outcome', action: 'buy', status: 200, maxLatencyMs: 500, label: 'Book and get 200 OK in under 500 ms' }
    ],
    solution: [
      { kind: 'wire', from: 'node-fleet', to: 'node-queue', text: 'Drag from the fleet’s right dot to the job queue.', touch: 'Tap the fleet’s dot, then tap the job queue.' },
      { kind: 'click', action: 'buy', text: 'Press Book: the answer is instant, and the e-ticket follows.' }
    ],
    facts: [
      'UPI went live in 2016. By August 2023 it was handling more than 1,000 crore payments a month.',
      'Ray Tomlinson sent the first network email in 1971 and picked “@” to separate the user from the machine. Email has always been store-and-forward: nobody waits for delivery.'
    ],
  },

  // ─────────────────────────────────────────────── LEVEL 8
  {
    id: 'level-8-sharding-wall',
    levelNumber: 8,
    title: 'The 21-Crore-Row Wall',
    subtitle: 'Too many bookings for one database',
    inOneLine: 'When one database holds too many rows to search quickly, split the rows across several.',
    storyNarrative: `A few years of Tatkal later, your bookings table holds 21 crore rows. PostgreSQL finds a row through its index, a sorted B-tree that is fast only while it fits in RAM. Yours no longer fits, so every booking reads from disk and takes about 2.4 seconds.\n\nSharding splits the table across three separate databases. The shard key decides who lives where: \`shard = user_id % 3\`. ${G} is user 42, and \`42 % 3 = 0\`, so his bookings always live on Shard A. Each index is a third of the size and fits in RAM again.\n\nThe price: “who booked berth 12 today?” isn’t about one user, so you have to ask all three databases.`,
    introduces: ['index', 'shard', 'shard-key', 'consistent-hashing'],
    hiddenInfra: ['sessions', 'cache', 'queue', 'pool'],
    hiddenNote: 'Sessions, the cache, the job queue and PgBouncer still run, hidden.',
    initialNodes: [
      browserNode(),
      makeNode('node-balancer', 'balancer', 'Load balancer', 550, 170),
      makeNode('node-fleet', 'server', 'App fleet', 820, 170, { instances: 4 }),
      makeNode('node-shard-a', 'database', 'Shard A', 1090, -20, { shard: 'A', rows: 210_000_000 }),
      makeNode('node-shard-b', 'database', 'Shard B', 1090, 190, { shard: 'B', rows: 0 }),
      makeNode('node-shard-c', 'database', 'Shard C', 1090, 400, { shard: 'C', rows: 0 })
    ],
    initialWires: [makeWire('node-browser', 'node-balancer'), makeWire('node-balancer', 'node-fleet'), makeWire('node-fleet', 'node-shard-a')],
    simulatedTrafficRps: 600,
    trafficControl: true,
    mechanics: { serverCapacityRps: CAP, sharding: true },
    goals: [
      { kind: 'wire', from: 'node-fleet', to: 'node-shard-b', label: 'App fleet → Shard B' },
      { kind: 'wire', from: 'node-fleet', to: 'node-shard-c', label: 'App fleet → Shard C' },
      { kind: 'outcome', action: 'buy', status: 200, maxLatencyMs: 200, label: 'Book and get 200 OK in under 200 ms' }
    ],
    solution: [
      { kind: 'wire', from: 'node-fleet', to: 'node-shard-b', text: 'Drag from the fleet’s right dot to Shard B. With two shards each still holds 10.5 crore rows.', touch: 'Tap the fleet’s dot, then tap Shard B. With two shards each still holds 10.5 crore rows.' },
      { kind: 'wire', from: 'node-fleet', to: 'node-shard-c', text: 'Drag from the fleet’s right dot to Shard C: 7 crore rows each.', touch: 'Tap the fleet’s dot, then tap Shard C: 7 crore rows each.' },
      { kind: 'click', action: 'buy', text: 'Press Book and watch 42 % 3 pick Shard A.' }
    ],
    facts: [
      'PARAM 8000, India’s first supercomputer, was built by C-DAC in 1991 after India was refused the import of a Cray.',
      'The B-tree was invented by Rudolf Bayer and Edward McCreight at Boeing’s research labs in 1970. Nobody agrees what the B stands for.',
      'Consistent hashing was published at MIT in 1997 by David Karger and colleagues, and became the foundation of Akamai.'
    ],
  }
];
