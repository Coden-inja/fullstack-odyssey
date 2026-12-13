# TodJod: the games

Story-driven backend games. In each one you wire up a working system yourself, push it until it breaks, and fix it. Every level opens with its problem live and the fix unwired. Each game is a story from everyday India.

README.md and CURRICULUM_USER_JOURNEY.md describe the first plan (ten separate labs, October 2026), which was dropped. This file is the current plan.

---

## Game 1: Tatkal Rush (live)

Bukesh from Indore needs a berth on the Avantika Express to Mumbai, booked on a made-up site, RailKhidki, when Tatkal opens at 10:00 AM and lakhs of people press Book at once.

What it teaches, one level each:
1. A first request: client, server, port, HTTP, SQL, status codes, latency.
2. Overload: capacity, a waiting line, Little's Law, `504` after 10 s.
3. Horizontal scaling and a load balancer (round-robin).
4. Sessions: a stateful server breaks; sessions move to Redis.
5. Too many connections: PostgreSQL's limit, PgBouncer.
6. A read-heavy page: caching with a TTL, and the cache stampede that follows.
7. Slow side effects: a job queue and a worker, so the booking doesn't wait for the SMS.
8. A table too big for its index: sharding by `user_id % 3`.

How it plays: requests travel hop by hop along the wires, with a request log that says each hop in words. A crowd model treats each server as a waiting line. A concept ledger stops any level from using a word it hasn't taught yet. Each node's code is generated from the current wiring. Sources (ByteByteGo, Hussein Nasser, Gaurav Sen, Hello Interview and others) are linked from each level in `src/canvas/data/curriculum.ts`.

## Game 2: Sharma Sweets, Behind the Screen (lost)

Ginni puts her family's Chandni Chowk sweet shop online before Diwali. The player follows one real request through DevTools, a server terminal and a real PostgreSQL. Planned topics: HTTP, APIs, SQL, indexes, race conditions.

It was built on a local branch, `game/mithai`, that was never pushed, and the machine it was on is gone. Only its card on the landing page (`src/landing/Landing.tsx`) survives. Not being rebuilt for now.

## Game 3: networking (idea, December 2026)

Base source: [give me 22 minutes, you'll never struggle with networking again](https://youtu.be/ejzVUectnc4) by Paolo Reyes.

How the research goes, in this order:
1. Pull the transcript of the base video and read it end to end.
2. Write down its flow: what it teaches first, what builds on what. That order is the spine of the levels.
3. Then search for more good videos and articles for each step, the way Game 1 did.

Story, setting and levels are not decided yet.

---

## Shared across all games

### The name and logo (decided December 2026)

TodJod, Hindi for "break and join": every game breaks a working system first, then you join the pieces to fix it. The name states the teaching method, not a metaphor, so no game has to fit it. Each game keeps its own name beside it in the top bar: "TodJod / Tatkal Rush".

Logo: "Tod" in ink, "Jod" in the accent blue, and the whole sandwich mascot standing in for the o of Jod (`Wordmark.tsx`). App icon and favicon: the whole sandwich on a blue tile (`public/`). Large transparent logo: `public/logo.png`.

### The mascot (started December 2026)

One animated character for the whole site, the same in every game. It acts out what the player is doing, so the system change has a moment you can see:
- cuts a database into 2 or 4 pieces when you shard,
- brings more server instances with a spell when you scale out,
- celebrates when a level is cleared, on the page between levels and on the confirmed ticket,
- gives the hints: it sits in the hint card and speaks the step.

Rules from DESIGN.md still apply: its motion has to show what is happening in the system (content), not decorate. It never covers the node it is acting on, and it can be switched off.

Decided: no sound. It gives hints and celebrates. It is there so the site feels personal, the way a language-learning app's mascot makes daily practice feel friendly, but it is our own character, not a copy of anyone's.

Character: a sandwich seen from above, slightly realistic but minimal. Its layers stand for a stack, which fits every game on the site, not just one. It has five still poses (peek, explain, confused, congrats, hint), cut from one AI-generated sheet into `src/canvas/assets/mascot/`. `Mascot.tsx` draws them everywhere: the hint card, the result card, the page between levels, the intro, the confirmed ticket, and the peek that follows a request from card to card (see DESIGN.md).

Still open: its name, the site's new name (decided after the mascot), and the acting-out moments (cutting the database, the scaling spell). Those may use short animations made from a generated video and turned into a sprite sheet, only where needed.
