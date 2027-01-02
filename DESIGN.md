# TodJod: design rules

Taste: a well-made tool, not a generated demo. Discipline through spacing, alignment and restraint.
Fewer controls, short words, one way to do each thing.

## Write for someone seeing this for the first time

Ask of every screen: what would overwhelm a new player? Show one next step at a time, use plain words, and hide what they do not need yet. If a panel repeats what is already on screen, remove it. If a label needs explaining, it is the wrong label. Teaching text can be long; the UI around it stays small.

## Focus comes first (minimal ≠ invisible)

Strip the chrome, not the content. Attention, from first to last:
1. The canvas and what happens on it (nodes, wires, travelling requests).
2. The current goal and next step.
3. The controls the player needs right now.
4. Everything else (nav, glossary).

Selected, active, being dragged, wiring in progress, error and success must be unmistakable: a 2px ring, a fill or a 3px stroke, never a faint tint. If a rule below would make one of these harder to see, the rule loses.

How this shows up: the Book button is solid ink; the selected berth is a filled accent square, the same size as the others; the wire carrying a request is 3px accent; the node holding it gets a 2px accent ring; packets are 7px dots with a measured, type-coloured label; the current trace step is bold with an accent number; a card lifts with the one soft shadow while you drag it.

## Say less, and say it to one person
- Delete text until something breaks, then put that one thing back. Never say the same thing in two places.
- Talk to the player ("your server"), and say what happened to Bukesh. Short words, short sentences.
- One idea per message. If a number is on the canvas already, repeat it only when it is the point.

## Inside components
- Text keeps clear of every cut, notch and tear line, not only of the box edge. The golden ticket's print starts 10 units in, because the notch is 5 deep. The downloaded PNG uses the same numbers.
- A bar sits directly under the row it measures.
- A number carries its own colour dot, so there is no separate legend.
- The price is right above Book. The site's message has a slot of one line that is always reserved.
- Nothing moves when a value changes: fixed width or height for anything that swaps.
- A failed step gets an X, never a check.
- No coloured left borders, no badge unless it marks an exception, no dialog inside a dialog. If a row does something, the full row is clickable.

## Tokens (src/index.css)

| Token | Use |
|---|---|
| `--bg` | canvas, code blocks, sold seats, hover fills |
| `--surface` | panels, nodes, buttons |
| `--line` | hairline separators only (1.3:1), never the only edge of a control |
| `--edge` | outline of anything you click or drag (3.5:1) |
| `--text` / `--text-dim` | text (17:1 / 6.0:1); `--text` also fills primary buttons and the monitor bezel |
| `--accent` | state: current level, active control, done goal, selected seat, the request in flight |
| `--success` / `--warning` / `--danger` | simulation outcomes: 2xx and booked / 4xx and waiting / 5xx, no connection, overload, gave up |
| `--type-web` / `--type-data` / `--type-cache` / `--type-queue` | what a node is and what a packet carries: servers and HTTP / PostgreSQL, PgBouncer and SQL / Redis / job queue |

Every text colour is at least 4.5:1 on `--surface` and `--bg`; every control outline is at least 3:1. Every colour in the CSS is a token, or `color-mix()` of one.

Space `--s1…--s7` = 4 · 8 · 12 · 16 · 24 · 32 · 48, for CSS spacing only (never simulation coordinates or zoom). Radius `--r-lg / --r-md / --r-sm` = 12 / 8 / 4.
Type: Inter for all text (400 / 600 / 700); JetBrains Mono for code, HTTP, URLs, status codes and SQL, keeping their real case.
Sizes: body 15 and 13; h1 24; h2 18; h3 15/600.

## The rules

### Space
1. Spacing scale: 4 · 8 · 12 · 16 · 24 · 32 · 48 px only, for every margin, padding, gap and offset.
2. A heading sits closer to what follows it than to what came before it (space above ≥ 2 × space below).
3. Same kind of thing, same gap. Container padding is equal on all sides, or 12 × 16.
4. Inner radius = outer radius − padding: 12 / 8 / 4. No other radii.

### Alignment
5. The sidebar sections share one left edge and one internal rhythm. The nav, sidebar and dock align to a shared grid.
6. Icon buttons are square, icon centred: 32 with an 18 icon, or 28 with a 16 icon (lucide, stroke 1.8). Two sizes only.
7. Hover never shifts the layout. Reserve space and change only opacity or background.

### Restraint
8. The accent colour means state only (current level, active control, done goal), never decoration.
9. No gradients, no glows, no emoji, no UPPERCASE letter-spaced eyebrows, no pill badges, no pastel bento tints, no hover lift or shadow on content.
10. Type: one text family. Two body sizes, 15 and 13, plus one size per heading level. Hierarchy from size and weight, not colour. Headings tightened −0.01 to −0.02em.
11. Labels and tooltips are 1–2 words. No cheerful copy.
12. Every control earns its place. Rarely used things (the full glossary) go behind a disclosure. One way to do each thing.

### Surfaces
13. Sidebar, nav and dock are calm flat panels with a 1px hairline. Only things that float over the canvas (dock, modal, toast, inspector, trace, hint) get a shadow, and they share one soft shadow.
14. Canvas background: a 1px dot grid every 24px, low contrast. No colour blobs, no animated backgrounds.

### Motion
15. Motion that shows the simulation (packets on wires, crowd dots, the queue draining, the hint hand showing a drag) is content. Keep it, consistent.
16. Decorative motion goes: confetti, bursts, bouncing, pulsing, glowing. Level completion is a calm state change: a check mark, the stepper advancing, one line of text.

### Theme
17. Light only. The palette is the eight tokens above.

## Where the rules do not apply

- **Teaching content follows the writing rules too** (changed December 2026). Stories, definitions and explanations in `src/canvas/data/*` may be shortened and rewritten, but every fact and number must stay correct and no level may use a word it has not introduced (`utils/conceptLint.ts`).
- **Colours that encode meaning stay distinct** (status tones, seat states, node types, packet kinds, new-concept highlights). They have their own tokens and are never folded into grey or the accent.
- **Functional motion stays:** the hint hand acting out a step, packets on wires, crowd dots, the queue draining, the SMS arriving, loading spinners, and the goal `is-flash` highlight (now a fade, no bounce).
- **Learning aids stay visible:** goals, Hint and Solve, and the current step are never behind a disclosure. Only the full glossary is.
- **Interactive objects may lift:** a card being dragged gets the floating shadow; a hovered card darkens its outline.

## Canvas constraints

- Node cards are 230px wide, matching the WireRenderer fallback for a port that has not been measured yet. Wires otherwise use the measured `[data-port-id]` centres.
- Packet labels are measured with canvas `measureText` in the font `.packet-chip-text` uses (`LABEL_FONT` in WireRenderer.tsx). Change both together.
- The dock wraps on narrow canvases. Its real bottom edge is published as `--dock-bottom`; fit-to-screen and the toast position read it. The bottom strip (`TRACE_RESERVE`, 160px) is kept free of nodes, so the hint card (left) and the trace (right) live there. The trace is on the right because the left of the canvas always holds Bukesh's computer. If the graph only fits at the minimum zoom, fit pins it to the top-left instead of centring it, so nothing slides under the dock.
- The monitor's network jack and the node ports are anchored to the top of their cards, not to the middle, so they stay put when the result block appears and the card grows.

## Phone (December 2026)

A phone is 760px wide or less, or a touch screen 480px tall or less (`utils/useMedia.ts`, which sets `.is-compact`; CSS reads the class, not its own media query).

- The lesson and the canvas each get the whole screen. A bar at the bottom switches between them and always holds the next goal and Hint. Every level opens on its lesson.
- Upright (`.is-stacked`), cards stack in the order a request travels and wires run top to bottom. Rows are set per level in `data/phoneLayout.ts`; sides are picked so no wire hides behind a card it does not connect to. Sideways (`.is-wide`), the desktop layout stays and the floating cards sit on the right.
- Text stays readable instead of fitting everything: the camera follows the request, the hint and the answer. Fit switches between the whole system and the close view.
- Touch: tap a dot, then tap a card (dragging works too). One finger pans from anywhere, two fingers zoom. Dots have a 48px touch area. The ✕ on a wire is always visible, as there is no hover.
- One floating card at a time. "Connected" messages go in the bottom bar, so they never cover the next dot; only errors float.
- Hint steps that say drag or hover have a `touch` wording in `curriculum.ts`.

## Decisions made during the redesign

- Dark mode and its toggle removed (rule 17: light only).
- Zoom in / zoom out buttons removed: the wheel already zooms (one way to do each thing). Fit stays.
- Completion: the in-canvas burst and ribbon are gone. The sidebar shows "Level cleared." and Next level, and the stepper marks the level with a check. 1.2 s after the winning response lands, a full page opens between the levels (`LevelCleared.tsx`, on `--bg`): the mascot cheering, the first failed try next to the winning result, "You can now explain" and "Where you'll meet it" (from `data/journey.ts`), Bukesh's ticket filling up by one more level (after 0.7 s), and the next level's title. Stay on this level or Next level; Escape stays. After the last level the button is "See your ticket".
- Progress is Bukesh's ticket (`Ticket.tsx`). Before Restart sits a small ticket outline (`LiquidTicket`) that fills with liquid from left to right, one eighth per level cleared: accent while filling, `--success` when full. No number on it; the tooltip says how many levels are done. The wave on the liquid's edge moves only while it rises after a level is cleared (1.6 s), never at rest, and not at all with reduced motion. The same ticket, twice the size, fills from the old level to the new one on the page between levels. Clicking it opens the ticket, laid out like a real reservation slip: brand (the PNR appears only on the golden ticket: it is the day and time the player finished, readable, like 03JAN27-0148, `pnrFrom`); the route from Indore to Mumbai as a line with one stop per level, done stops filled with the accent; train, class and quota; a passenger row with Booking status (WL 8) and Current status; a dashed tear line; and "Built so far", a plain checklist. Once every level is cleared it becomes the golden ticket (`GoldenTicket`): the same outline, notches and perforation as the top-bar ticket, as wide as the screen allows. In the finale the liquid fills the last level, the ticket turns to gold, a shine runs across it (then every 6 s), and the booking is printed on it in dark gold ink: Confirmed, Bukesh, Indore → Mumbai, the train, the berth on the stub, the PNR, and "Booked by" with the player's name if they type one. Above it one line, "Bukesh is going to Mumbai."; below it the name field, Download (a PNG of the golden ticket) and Share. The chip opens the same golden ticket afterwards, without the fill. Gold, its gradient and the shine are an exception to rule 9, asked for by the user, and live only here.
- Sources are not shown in the game. They are kept for reference in `src/canvas/data/sources.ts`, which nothing imports and git ignores.
- The mascot is a sandwich seen from above (bread, lettuce, filling: the layers of a stack). It is for the whole site, not one game. Five still poses cut from one AI-generated sheet: peek, explain, confused, congrats, hint (`src/canvas/assets/mascot/`, drawn by `Mascot.tsx`). No sound, and no idle animation.
- While a request runs, the mascot peeks over the top edge of whichever card is working, hands on the edge, and says one short line above it (`MascotGuide.tsx`). It replaces the old activity bubbles on cards. When the work moves on, it ducks behind that card (a small lift, then down, 0.2 s) and pops up behind the next one (rises, overshoots about 14% of its height, settles, 0.34 s). The card's top edge clips it, so it really comes from behind the card. With reduced motion it simply appears. Its size follows the canvas zoom. The bubble takes whichever spot around it covers the fewest cards and panels.
- This pop-up is the one decorative motion we keep (an exception to rule 16), because it also shows where the request is.
- After a request, a result card at bottom-left holds the mascot (congrats or confused, 72px), the status and time, and one or two short sentences with the one thing worth learning from that request. The trace lists the hops, so the card never does. Explanations live there and in the mascot's lines, never on Bukesh's screen.
- Cards on the canvas no longer drag. Each level places its nodes, and the lesson is the wiring, so moving cards had no purpose and could tangle the wires. The view still pans and zooms: on a small screen the graph is shrunk and you may need to read a card up close. Fit puts it back.
- First visit: the problem types itself out on a full light page (`Intro.tsx`): "9:59 AM.", who Bukesh is, lakhs pressing Book at 10:00, one server, then "Keep it alive. Break it first, then fix it." About 35 characters a second with a beat between lines; the caret marks where the typing is. Every letter is laid out from the start and the caret takes no space, so nothing moves while it types. Any key or click finishes it at once; with reduced motion it is all there from the start. Start Level 1 then shows with the mascot. It replaced the five-step control tour (the sidebar's Try this, Hint and Solve already teach the controls). Seen once (`odyssey_toured`).
- The seat map is the inside of a train coach from above: per bay, two facing benches of lower, middle and upper berths from the window to the aisle, and the two side berths across the aisle. Each seat shows its number and type letter (L, M, U, SL, SU), so the player sees window, aisle or middle before booking. It is taller than wide, which fits many berths in little width.
- Level stories are split into one paragraph per beat (scene, why it breaks, fix, catch) with blank lines in `storyNarrative`; domain notation is wrapped in backticks and rendered in mono; the sentence that tells the player what to do moved to `tryThis`, shown beside the goals; naming a node in the story outlines it on the canvas. The words were tightened in December 2026.
- Bukesh books on the same kind of device the player is holding: a laptop (screen about 16:10, 460px wide, on a keyboard base) on wide screens and on a phone held sideways, a phone (240 × 520, the 9:19.5 of a real one, one column) on a phone held upright. Text that both can see says "Bukesh's browser" or "screen", never computer, monitor or phone. Inside, a real browser: one bar with back, forward, reload (a spinner while loading), the address and window buttons. The page is only what the booking site would show: the coach map, the train, the berth and fare, Book now, and under it the site's own short message ("Berth 12 is yours.", "No internet connection."). No DevTools, no explanations. The phone looks like one made now: a thin even border (4px), corners that share one centre, a status bar with a camera hole, a side button and the home bar. Never a thick frame or a chin. The message slot is always reserved, so the screen never changes size.
- Cards use the real product name (PostgreSQL, PgBouncer, Redis), with the role in small text when the name doesn't say it ("PostgreSQL database", "PgBouncer pool"). A learner who meets a real name can look it up, and will recognise it at work; a generic "Database" teaches the role but not the name. Tried and reverted.

## Audit before the redesign (2026-12-13)

Measured on the running app before the redesign: default view, level in progress with the trace, level cleared, recap modal, quiz.

**Global.** Four type families loaded (Bricolage Grotesque, Inter, Source Serif 4, JetBrains Mono), and Gasoek One / Plus Jakarta Sans declared but never loaded. Two competing token sets (`--c-*` "Ink & Brass" in canvas.css, `--bg-*`/`--bento-*` "Creem" in index.css). 368 CSS classes nothing referenced. A dark theme that doubles every token. Brass accent used as decoration (brand icon, primary buttons, node ports, hint border).

**Nav.** Current level is a filled circle that also scales up 1.08 (layout shift). Passed levels are pastel green circles. A theme toggle that isn't needed. "Restart level" uses an icon and two words.

**Sidebar.** UPPERCASE mono letter-spaced eyebrows on every section ("LEVEL 1 OF 8", "YOUR GOALS", "WHAT'S GOING ON"). Display font for the title. The one-line summary sits in a tinted box with a 3px brass bar. Goals are a bordered card that turns pastel green when done, and goals bounce when they complete. Story text in a serif face. New words as pill chips. The fact sits in a dashed box with a sparkle icon. Sources always on display. Body sizes of 12.5, 13, 13.5, 14, 14.5 and 15.5.

**Canvas and dock.** The dock is two separate floating cards, each with its own shadow; labels are UPPERCASE mono at 9 and 10.5px. Node cards have shadows and pastel tinted icon tiles (sky, mint, coral, lavender). Wires have a sky halo, a glow animation when new, a running dash while dragging and a hover scale on the cut chip. Ports and the network jack pulse. Overloaded nodes pulse a red glow. Packets have a 25% halo and pill labels in five pastel hues. The monitor has traffic-light dots, a gradient stand and berth labels at 8.5px.

**Overlays.** Level cleared fires confetti twice (in the canvas and again behind the modal), a ribbon with a green glow ring and a popping badge with a double ring. The recap modal is centred, with an UPPERCASE eyebrow and pill chips. The quiz had a pill eyebrow with a dot, letter badges, tinted cards and a nested "SOURCE" card. Toasts and the hint card use 4px coloured side bars. The inspector's eyebrow is UPPERCASE; its code block uses a hard-coded dark brown.

## Brand

- The logo is `Wordmark.tsx`, sized in em, so it scales with the font size around it (20px in the top bar). Inter 900, letter-spacing −0.045em; the sandwich is 0.96em tall and replaces the o of Jod. Don't rebuild it from text plus an emoji, and don't recolour Tod or Jod.
- The icon (favicon, app icon) is the whole sandwich on the accent tile, 84% of the tile, corner radius 23%. It never peeks over anything: peeking is for the game.
- On narrow screens the game name drops first; the logo stays.

## Tried and rejected

- **Quizzes** (the "Check yourself" button, the quiz modal, the quiz chip in the sidebar and the quiz data in the curriculum). Removed completely at the user's request.
- **The old level-complete popup** (goals, new words, a fact). It repeated the sidebar. Replaced by the level-cleared card below.
- **Add buttons in the dock** (Add server, cache, queue and so on). No level needed them: each level already places its nodes. Removed.
- **Trace at bottom-left.** It always sat over Bukesh's computer. Moved to the right.
- **A laptop with DevTools.** It was taller than wide, nothing like a real laptop, and the split with a DevTools panel was cramped. Became a monitor, then a laptop of real proportions without DevTools.
- **Explanations on Bukesh's screen, or in a card over it.** The screen is the site; explanations moved to the mascot and the result card.
- **The robot mascot** (a blue server box with a face). It looked robotic and tied the mascot to servers. **Hand-drawn SVG sandwiches** also looked wrong; the poses are AI-generated images instead.
- **A hopping mascot.** Replaced by still poses plus the peek motion.
- **Site names:** Fullstack Odyssey, Web Rasoi (a kitchen metaphor every game would have had to fit), Chaipi, Jhaank, Sab OK, Stackwala and others. TodJod won because it names the method.
- **The first ticket design.** A blue header band and blue pill chips for the levels (accent as decoration, pill badges), a weight-900 status at 32px, a rotating CONFIRMED stamp that bounced in, the mascot in its footer, and a dark full-screen intro with off-scale type. All broke the rules above; rebuilt as the reservation slip.
- **A waitlist number as the top-bar progress** (WL 8, WL 7…). The progress should be seen, not read: replaced by the ticket filling with liquid.
- **The five-step tour** (a ring around one control at a time). Replaced by the typed intro.
- **Logos:** the peeking sandwich over the word or over a card, Tod and Jod as two wired cards, and icons where the sandwich peeks over a blank card (it peeked at nothing).

## Shared pictures
- **Link preview** (`public/og.png`, 1200 × 630, tags in `index.html`): the logo, one line, Bukesh's real phone screen showing the failure, and the mascot. Remake it when the booking site changes.
- **Golden ticket**: the mascot stands on it, on the page and in the PNG. Share sends the PNG where the browser can share files, otherwise the link.
