/**
 * Additional 14 real-reported SWE interview questions expanding PrepLoop's source coverage across:
 * AmbitionBox, Glassdoor, TeamBlind, Reddit / r/developersIndia, WorkAt.Tech,
 * GreatFrontEnd / BigFrontEnd, HelloInterview / ByteByteGo, TakeUForward (Striver), and InterviewBit.
 */

export const SOURCE_EXPANSION_QUESTIONS = [
  {
    id: 'src-ambitionbox-swiggy-eta',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'Design Real-Time Food Delivery ETA Prediction & Live Tracking',
    difficulty: 'Medium-Hard',
    recency: '2025–2026 Report',
    reportedCompany: 'Swiggy',
    askedInCompanies: ['Swiggy', 'Zomato', 'Uber', 'DoorDash'],
    sourcePlatform: 'AmbitionBox',
    sourceUrl: 'https://www.ambitionbox.com/interviews',
    sourceNote: 'Reported in Swiggy SDE-2 Backend system design interviews on AmbitionBox.',
    companyStyles: ['indian_product', 'startup', 'faang'],
    domains: ['backend', 'sde', 'fullstack', 'ml_ai'],
    roles: ['sde2', 'sde3', 'staff'],
    companiesHint: 'Swiggy, Zomato, Uber, DoorDash',
    tags: ['HLD', 'GeoHash', 'WebSockets', 'Streaming'],
    prompt: `Design the backend for **live order tracking & ETA prediction** serving **2M concurrent orders** during peak dinner/IPL hours.

Cover:
- Ingesting rider GPS pings every 4 seconds (~500K writes/sec) without overloading the primary DB.
- Computing and updating dynamic ETA (prep time + traffic + distance) accurately.
- Streaming live rider coordinates to customers with low battery/bandwidth overhead.
- Handling stale GPS pings, tunnel drops, and multi-region failover.`,
    constraints: [
      'GPS write throughput: ~500K pings/sec at peak',
      'Customer tracking update latency < 2 seconds p95',
      'Historical route data retained for 90 days for dispute resolution',
    ],
    examples: [
      { input: 'Rider ping {orderId, lat, lng, ts}', output: 'Customer sees live marker move + updated ETA (18 min -> 16 min)' },
    ],
    hints: [
      'Separate the hot live-location store (Redis Geo / in-memory shard by GeoHash) from cold batch telemetry (Kafka -> S3/ClickHouse).',
      'Throttle customer WebSocket/SSE pushes when GPS moves < 15m to cut fan-out cost.',
    ],
    starterCode: {},
    followUps: [
      'How do you avoid hot-sharding when one city area surges during a cricket final?',
      'Should customer tracking use WebSockets, SSE, or short polling on flaky 4G?',
    ],
    referenceApproach:
      'Edge Gateway -> Kafka (partitioned by city/geohash) -> Location Service updating Redis Geo + ETA Worker calling cached road-graph/ML prep-time service -> SSE/WebSocket Gateway pushing throttled deltas to clients. Async consumer batches full trajectory into object storage for audit.',
    expectedKeywords: ['kafka', 'redis', 'geohash', 'websocket', 'sse', 'throttle', 'shard', 'eta', 'latency', 'failover'],
  },
  {
    id: 'src-ambitionbox-razorpay-ledger',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'Design a Double-Entry Payment Ledger & Settlement System',
    difficulty: 'Hard',
    recency: '2025–2026 Report',
    reportedCompany: 'Razorpay',
    askedInCompanies: ['Razorpay', 'Stripe', 'PhonePe', 'PayPal'],
    sourcePlatform: 'AmbitionBox',
    sourceUrl: 'https://www.ambitionbox.com/interviews',
    sourceNote: 'Reported across Razorpay & PhonePe SDE-2/3 backend interviews on AmbitionBox.',
    companyStyles: ['indian_product', 'startup', 'faang'],
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde2', 'sde3', 'staff'],
    companiesHint: 'Razorpay, Stripe, PhonePe, Fintech',
    tags: ['HLD', 'Fintech', 'Idempotency', 'ACID'],
    prompt: `Design an **immutable double-entry ledger** supporting payments, refunds, chargebacks, and T+1 merchant settlements.

Cover:
- Schema for accounts, journal entries, and balanced debit/credit postings (sum = 0 invariant).
- Preventing double charges on retries using idempotency keys.
- Safe concurrent balance updates without lost updates or deadlocks.
- Reconciliation job comparing internal ledger against external bank settlement files.`,
    constraints: [
      'Zero lost or duplicated money — strict serializable/ACID consistency on postings',
      'Immutable audit trail (corrections via reversing entries only)',
      '10K transactions/sec peak',
    ],
    examples: [
      { input: 'POST /transfers {idempotencyKey: "k1", amount: 50000}', output: 'Debit user_wallet 50000, Credit merchant_escrow 50000' },
    ],
    hints: [
      'Order account locks deterministically by account_id to eliminate deadlocks on transfers.',
      'Store balance snapshots periodically so querying current balance never scans millions of historical rows.',
    ],
    starterCode: {},
    followUps: [
      'How do you detect and heal a mismatch between bank settlement CSV and your internal ledger?',
      'When do you prefer pessimistic row locks (`SELECT ... FOR UPDATE`) vs optimistic versioning?',
    ],
    referenceApproach:
      'Use append-only journal + posting tables in PostgreSQL with unique idempotency_key constraint, deterministic lock ordering for multi-account debits/credits, periodic balance checkpoints, outbox pattern to Kafka for notifications/settlements, and daily T+1 three-way reconciliation.',
    expectedKeywords: ['double-entry', 'idempotency', 'acid', 'immutable', 'postgres', 'deadlock', 'reconciliation', 'outbox', 'settlement'],
  },
  {
    id: 'src-glassdoor-atlassian-cost',
    type: 'lld',
    roundCategory: 'lld',
    title: 'LLD: Cloud Cost Explorer & Monthly Subscription Proration Engine',
    difficulty: 'Medium',
    recency: '2025–2026 Report',
    reportedCompany: 'Atlassian',
    askedInCompanies: ['Atlassian', 'Stripe', 'Salesforce'],
    sourcePlatform: 'Glassdoor',
    sourceUrl: 'https://www.glassdoor.co.in/Interview/index.htm',
    sourceNote: 'Widely reported Atlassian P4/P5 coding & LLD round on Glassdoor.',
    companyStyles: ['faang', 'startup', 'indian_product'],
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3'],
    companiesHint: 'Atlassian, SaaS, B2B Cloud',
    tags: ['LLD', 'Clean Code', 'Dates', 'SOLID'],
    prompt: `Design an extensible **Cost Explorer** for a SaaS suite (Jira, Confluence, Loom) that calculates:
- Monthly cost breakdown for a calendar year given a customer's plan, start date, and mid-year upgrades/downgrades.
- Annual total projection including free trials and promotional discounts.
- Exact day-based proration using integer cents (never floating point).`,
    constraints: [
      'Avoid floating-point rounding drift — represent money in smallest currency unit (cents/paise)',
      'Support adding new pricing tiers or discount policies without editing core calculator code',
    ],
    examples: [
      { input: 'BASIC ($9.99/mo) started 2026-04-01', output: 'Jan–Mar: 0, Apr–Dec: 999 cents/mo, Annual: 8991 cents' },
    ],
    hints: [
      'Model PricingPlan, Subscription, PlanChangeEvent, and DiscountStrategy as clean separated types.',
      'Inject a Clock/Calendar helper so leap years and month lengths are unit-testable.',
    ],
    starterCode: {
      javascript: `class CostExplorer {\n  constructor(subscription, plans) {\n    this.subscription = subscription;\n    this.plans = plans;\n  }\n  monthlyCostList(year) {\n    // Return array of 12 integers (cents)\n  }\n  annualCost(year) {\n    return this.monthlyCostList(year).reduce((a, b) => a + b, 0);\n  }\n}`,
      python: `class CostExplorer:\n    def __init__(self, subscription, plans):\n        self.subscription = subscription\n        self.plans = plans\n\n    def monthly_cost_list(self, year: int) -> list[int]:\n        pass\n\n    def annual_cost(self, year: int) -> int:\n        return sum(self.monthly_cost_list(year))`,
    },
    followUps: [
      'How would you handle mid-month seat upgrades with proration?',
      'How would you store refunds without mutating past closed invoices?',
    ],
    referenceApproach:
      'Use integer cents everywhere, Strategy pattern for trial/coupon/volume discounts, event timeline sorted by effective date for mid-year plan transitions, and explicit BillingPeriod helper to handle month boundaries and leap years.',
    expectedKeywords: ['cents', 'strategy', 'proration', 'solid', 'extensible', 'leap', 'discount', 'immutable'],
  },
  {
    id: 'src-blind-meta-feed-hld',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'Design a Multi-Tenant Social News Feed with Celebrity Fan-Out',
    difficulty: 'Hard',
    recency: '2025–2026 Report',
    reportedCompany: 'Meta',
    askedInCompanies: ['Meta', 'X / Twitter', 'LinkedIn', 'Instagram'],
    sourcePlatform: 'TeamBlind',
    sourceUrl: 'https://www.teamblind.com/',
    sourceNote: 'Frequently debriefed in Meta E5 & LinkedIn Senior HLD loops on TeamBlind.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde2', 'sde3', 'staff'],
    companiesHint: 'Meta, LinkedIn, Social Scale',
    tags: ['HLD', 'Fan-out', 'Ranking', 'Caching'],
    prompt: `Design a **personalized social feed** for **500M DAU** combining normal users (~300 followers) and celebrities (50M+ followers).

Address:
- Hybrid **fan-out-on-write (push)** vs **fan-out-on-read (pull)** architecture.
- Ranking pipeline (candidate generation -> feature hydration -> ML ranking -> diversity/dedup).
- Cursor-based pagination so new posts never cause duplicate/skipped items during scroll.
- Storage layout for posts, media, social graph, and precomputed timeline caches.`,
    constraints: [
      'Feed read latency p95 < 250ms',
      'New post visible to active followers within 5 seconds',
    ],
    examples: [
      { input: 'Celebrity with 30M followers publishes post', output: 'Stored in author outbox; merged on read instead of 30M cache writes' },
    ],
    hints: [
      'Precompute timeline IDs (not full post JSON!) in Redis lists/sorted sets, then hydrate post bodies in parallel.',
      'Only push to recently active followers to save RAM.',
    ],
    starterCode: {},
    followUps: [
      'How do you prevent a viral post from causing cache stampedes when its TTL expires?',
      'What happens when a user blocks/mutes someone — filter at write time or read time?',
    ],
    referenceApproach:
      'Hybrid fan-out: async workers push post IDs to active followers’ Redis timeline caches for normal authors; celebrity posts stay in author timeline and are merged on read. Separate ranking service scores candidates and returns cursor-paginated hydrated responses.',
    expectedKeywords: ['fan-out', 'celebrity', 'push', 'pull', 'redis', 'cursor', 'ranking', 'cache', 'active', 'stampede'],
  },
  {
    id: 'src-blind-google-undo-tree',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Design Branching Undo/Redo History & Text Buffer (Gap Buffer / Rope)',
    difficulty: 'Medium-Hard',
    recency: '2025–2026 Report',
    reportedCompany: 'Google',
    askedInCompanies: ['Google', 'Figma', 'Notion', 'Atlassian'],
    sourcePlatform: 'TeamBlind',
    sourceUrl: 'https://www.teamblind.com/',
    sourceNote: 'Reported in Google L5 frontend/core editor debriefs on TeamBlind.',
    companyStyles: ['faang', 'startup'],
    domains: ['sde', 'frontend', 'fullstack', 'backend'],
    roles: ['sde2', 'sde3', 'staff'],
    companiesHint: 'Google, Notion, Figma',
    tags: ['DSA', 'Trees', 'Design', 'Amortized'],
    prompt: `Design an **Undo/Redo manager** supporting linear undo/redo **and** preserving overwritten branches (like Git/Vim undo tree) with bounded memory.

Implement:
- \`apply(op)\`: applies edit and appends a new node under current cursor.
- \`undo(steps)\` / \`redo(steps)\`: move cursor cleanly.
- \`checkout(versionId)\`: jump directly to any historical node.
- Explain how you store **inverse diffs** instead of full document snapshots.`,
    constraints: [
      'Avoid storing full document copy on every keystroke',
      'Coalesce rapid character typing into single word-level undo groups',
    ],
    examples: [
      { input: 'apply("a"), apply("b"), undo(), apply("c")', output: 'Branch preserved: root -> a -> [b, c]' },
    ],
    hints: [
      'Store a parent pointer + children array per node plus a Map from versionId to node for O(1) lookup.',
      'Reconstruct jump between two branches via Lowest Common Ancestor (LCA).',
    ],
    starterCode: {
      javascript: `class UndoTree {\n  constructor() {\n    this.root = { id: 0, parent: null, children: [], op: null };\n    this.curr = this.root;\n    this.nodes = new Map([[0, this.root]]);\n  }\n  apply(op) {}\n  undo() {}\n  redo() {}\n}`,
      python: `class UndoTree:\n    def __init__(self):\n        self.root = {"id": 0, "parent": None, "children": [], "op": None}\n        self.curr = self.root\n        self.nodes = {0: self.root}\n\n    def apply(self, op):\n        pass`,
    },
    followUps: [
      'How do you extend this to multi-user collaborative editing (OT vs CRDT)?',
      'How would you evict old nodes when memory exceeds 100MB?',
    ],
    referenceApproach:
      'Represent history as a rooted tree with parent links and inverse patches. Undo walks up applying inverse ops; checkout(id) computes LCA path to reverse up and replay down. Coalesce consecutive typing ops within a debounce window and checkpoint every K nodes.',
    expectedKeywords: ['lca', 'tree', 'inverse', 'diff', 'coalesce', 'checkpoint', 'crdt', 'ot', 'memory'],
  },
  {
    id: 'src-reddit-cred-rewards',
    type: 'machine_coding',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: Credit Card Reward Rule & Cashback Engine',
    difficulty: 'Medium-Hard',
    recency: '2025–2026 Report',
    reportedCompany: 'CRED',
    askedInCompanies: ['CRED', 'Flipkart', 'Slice', 'Amazon'],
    sourcePlatform: 'Reddit / r/developersIndia',
    sourceUrl: 'https://www.reddit.com/r/developersIndia/',
    sourceNote: 'Reported in recent India fintech machine coding debriefs on r/developersIndia.',
    companyStyles: ['indian_product', 'startup'],
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3'],
    companiesHint: 'CRED, Flipkart, India Fintech',
    tags: ['Machine Coding', 'LLD', 'Rule Engine', 'Strategy'],
    prompt: `Build an in-memory **Reward & Cashback Engine** (90-minute machine coding style):
- Support configurable rules: merchant category cashback, minimum spend bonus, monthly cap per user, and rule priority/stackability.
- Input a transaction \`{ userId, cardTier, category, amountCents, ts }\` and compute the exact cashback + breakdown of which rules fired.
- Ensure adding a new rule type takes **zero edits** to the evaluation loop.`,
    constraints: [
      'Enforce per-user monthly caps accurately across multiple transactions',
      'Handle exclusive vs stackable rules deterministically by priority',
      'Keep everything unit-testable with clean modular classes',
    ],
    examples: [
      { input: 'txn: { category: "DINING", amount: 2000, capRemaining: 150 }', output: '10% rule gives 200 -> capped at 150' },
    ],
    hints: [
      'Use Rule interface (`matches(ctx)`, `computeReward(ctx)`) + a CapLedger store injected into the RewardEvaluator.',
    ],
    starterCode: {
      javascript: `class RewardEngine {\n  constructor(rules = []) {\n    this.rules = rules;\n    this.usedMonthly = new Map();\n  }\n  evaluate(txn) {\n    // Sort rules by priority, enforce stackability & monthly caps\n  }\n}`,
      python: `class RewardEngine:\n    def __init__(self, rules=None):\n        self.rules = rules or []\n        self.used_monthly = {}\n\n    def evaluate(self, txn: dict) -> dict:\n        pass`,
    },
    followUps: [
      'How do you prevent race conditions when two concurrent transactions hit the same monthly cap?',
      'How would you dry-run a new marketing rule on last week’s traffic?',
    ],
    referenceApproach:
      'Decouple Rule definitions (Strategy/Specification pattern), UserCapTracker (keyed by userId+ruleId+YYYY-MM), and RewardEvaluator sorting by priority and handling stackable vs exclusive stop-flags. Add atomic compare-and-reserve for concurrency.',
    expectedKeywords: ['strategy', 'priority', 'cap', 'stackable', 'exclusive', 'atomic', 'ledger', 'extensible'],
  },
  {
    id: 'src-reddit-uber-geohash',
    type: 'domain_deep_dive',
    roundCategory: 'domain_deep_dive',
    title: 'Geospatial Indexing Deep-Dive: GeoHash vs S2 vs H3 for Nearby Drivers',
    difficulty: 'Medium-Hard',
    recency: '2025–2026 Report',
    reportedCompany: 'Uber',
    askedInCompanies: ['Uber', 'Rapido', 'Swiggy', 'Ola'],
    sourcePlatform: 'Reddit / r/developersIndia',
    sourceUrl: 'https://www.reddit.com/r/developersIndia/',
    sourceNote: 'Common backend domain round debriefed on r/developersIndia for mobility companies.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    domains: ['backend', 'sde'],
    roles: ['sde2', 'sde3', 'staff'],
    companiesHint: 'Uber, Rapido, Swiggy, Mobility Tech',
    tags: ['Backend', 'Geospatial', 'Redis', 'Architecture'],
    prompt: `Compare **QuadTree**, **GeoHash**, **Google S2**, and **Uber H3** for finding the **10 nearest available drivers** within 3 km of a rider.

Explain:
- Boundary edge-case handling (rider near a cell corner/border).
- Update frequency trade-offs (100K moving drivers/sec vs static restaurant pins).
- Why Uber moved from GeoHash/rectangles to hexagonal H3 grids.
- How you prevent two riders from being matched to the exact same driver concurrently.`,
    constraints: [
      'Compare both read-heavy nearby search and high-frequency location updates',
      'Include concurrency/locking strategy at dispatch time',
    ],
    examples: [
      { input: 'Rider at cell border', output: 'Query center cell + 8 (GeoHash) or 6 (H3) immediate neighbor cells' },
    ],
    hints: [
      'Hexagons have equidistant neighbors (no diagonal corner distortion like squares!).',
      'Use an atomic Redis Lua script / conditional DB state transition (`AVAILABLE -> OFFERED`) for driver reservation.',
    ],
    starterCode: {},
    followUps: [
      'How would you use H3 cells for dynamic surge pricing across a city?',
    ],
    referenceApproach:
      'QuadTrees excel for static uneven density but lock/rebalance poorly under high writes. GeoHash enables prefix lookups in Redis/B-Trees but has border/diagonal distortion (needs 8 neighbors). H3 hexagons give uniform neighbor distances, fast k-ring expansion, and cleaner surge aggregation. Dispatch reserves drivers atomically via TTL lock.',
    expectedKeywords: ['geohash', 'h3', 'quadtree', 'hexagon', 'neighbor', 'border', 'redis', 'atomic', 'surge'],
  },
  {
    id: 'src-workattech-parking-lot',
    type: 'machine_coding',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: Multi-Floor Parking Lot with Spot Strategies & Ticketing',
    difficulty: 'Medium',
    recency: 'Classic Repeated Pattern',
    reportedCompany: 'Flipkart',
    askedInCompanies: ['Flipkart', 'Amazon', 'PhonePe', 'Gojek'],
    sourcePlatform: 'WorkAt.Tech',
    sourceUrl: 'https://workat.tech/machine-coding/practice/design-parking-lot-qm6hwq4wkhp8',
    sourceNote: 'One of the most practiced real machine coding specs on WorkAt.Tech.',
    companyStyles: ['indian_product', 'startup', 'faang'],
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    companiesHint: 'Flipkart, PhonePe, Amazon, Gojek',
    tags: ['Machine Coding', 'LLD', 'OOP', 'Concurrency'],
    prompt: `Design and implement a **multi-floor Parking Lot** supporting:
- Vehicle types: \`CAR\`, \`BIKE\`, \`TRUCK\` with matching slot types and EV charging spots.
- Multiple entry/exit gates issuing tickets \`<lotId>_<floor>_<slot>\`.
- Pluggable slot-allocation strategies (lowest floor nearest gate, spread evenly, smallest-fit).
- Commands: \`park_vehicle\`, \`unpark_vehicle\`, \`display free_count / free_slots / occupied_slots\`.`,
    constraints: [
      'Handle two cars entering different gates simultaneously without assigning the same slot',
      'Clean separation of models, strategies, and repository/service layers',
    ],
    examples: [
      { input: 'park_vehicle CAR KA01AB1234', output: 'Parked vehicle. Ticket ID: PR1234_1_4' },
    ],
    hints: [
      'Index free slots per floor and vehicle type using a sorted set / min-heap for fast nearest-slot assignment.',
    ],
    starterCode: {
      javascript: `class ParkingLot {\n  constructor(id, floors, slotsPerFloor) {\n    this.id = id;\n    this.floors = floors;\n    this.slotsPerFloor = slotsPerFloor;\n  }\n  park(vehicleType, regNo, color) {}\n  unpark(ticketId) {}\n}`,
      python: `class ParkingLot:\n    def __init__(self, lot_id: str, floors: int, slots_per_floor: int):\n        self.lot_id = lot_id\n\n    def park(self, vehicle_type: str, reg_no: str, color: str):\n        pass\n\n    def unpark(self, ticket_id: str):\n        pass`,
    },
    followUps: [
      'How would you add hourly tiered pricing without changing `ParkingLot`?',
    ],
    referenceApproach:
      'Entities: Vehicle, Slot, Floor, Ticket. Interfaces: SlotAllocationStrategy (Nearest, BestFit) and FeeStrategy (Hourly, Flat, Weekend). Service layer guards slot reservation per floor/type with lock or atomic pop to stay race-free.',
    expectedKeywords: ['strategy', 'ticket', 'floor', 'slot', 'concurrency', 'lock', 'pricing', 'solid', 'heap'],
  },
  {
    id: 'src-workattech-snake-ladder',
    type: 'machine_coding',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: Configurable Snake & Ladder Game Engine',
    difficulty: 'Easy-Medium',
    recency: 'Classic Repeated Pattern',
    reportedCompany: 'Flipkart',
    askedInCompanies: ['Flipkart', 'Swiggy', 'Udaan', 'Zomato'],
    sourcePlatform: 'WorkAt.Tech',
    sourceUrl: 'https://workat.tech/machine-coding/practice/snake-and-ladder-problem-zgtac9lxwntg',
    sourceNote: 'Popular SDE-1/Intern machine coding problem documented on WorkAt.Tech.',
    companyStyles: ['indian_product', 'startup'],
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1'],
    companiesHint: 'Flipkart, Swiggy, SDE-1 / Intern',
    tags: ['Machine Coding', 'OOP', 'State', 'Clean Code'],
    prompt: `Build a clean, extensible **Snake & Ladder Game** engine:
- Support configurable board size (default 100), arbitrary snakes & ladders, N players, and multi-dice rolling.
- Exact roll to reach the final square (stay put if overshooting).
- Chain jumps cleanly (e.g., ladder top lands on a snake head).
- Validate invalid inputs (cycles between snakes/ladders, duplicate start positions).`,
    constraints: [
      'Decouple DiceService, Board, Player, and GameEngine so tests are deterministic',
      'Detect potential infinite snake-ladder loops during setup',
    ],
    examples: [
      { input: 'Player at 97 rolls 4 on 100-cell board', output: 'Exceeds 100 -> stays at 97' },
    ],
    hints: [
      'Store jumps in a single `Map<startPos, endPos>` and loop while `jumps.has(pos)` (with a visited Set to guard against cycles).',
    ],
    starterCode: {
      javascript: `class SnakeAndLadderGame {\n  constructor({ size = 100, snakes = [], ladders = [], players = [], diceCount = 1 }) {\n    this.size = size;\n    this.jumps = new Map();\n    this.players = players;\n    this.diceCount = diceCount;\n  }\n  movePlayer(player, roll) {}\n}`,
      python: `class SnakeAndLadderGame:\n    def __init__(self, size=100, snakes=None, ladders=None, players=None, dice_count=1):\n        self.size = size\n        self.jumps = {}\n        self.players = players or []\n\n    def move_player(self, player: str, roll: int) -> int:\n        pass`,
    },
    followUps: [
      'How would you support "continue until only 1 player remains" (ranking leaderboard)?',
    ],
    referenceApproach:
      'Use JumpEntity/Map lookup for both snakes and ladders with cycle detection on board build. Inject a Dice interface for deterministic unit tests, track active turn queue (Queue/Deque), and emit clean turn events instead of hardcoding console output.',
    expectedKeywords: ['dice', 'queue', 'map', 'chain', 'cycle', 'overshoot', 'inject', 'testable', 'oop'],
  },
  {
    id: 'src-bfe-deep-clone',
    type: 'practical_coding',
    roundCategory: 'practical_coding',
    title: 'Frontend JS: Implement deepClone() Handling Circular References, Date, Map & Set',
    difficulty: 'Medium',
    recency: '2025–2026 Report',
    reportedCompany: 'Atlassian',
    askedInCompanies: ['Atlassian', 'Meta', 'Airbnb', 'Razorpay', 'Flipkart'],
    sourcePlatform: 'GreatFrontEnd / BigFrontEnd',
    sourceUrl: 'https://www.greatfrontend.com/questions/javascript/deep-clone',
    sourceNote: 'High-frequency JavaScript interview coding prompt from GreatFrontEnd & BFE.dev.',
    companyStyles: ['faang', 'startup', 'indian_product'],
    domains: ['frontend', 'fullstack', 'sde'],
    roles: ['entry', 'sde1', 'sde2', 'sde3'],
    companiesHint: 'Frontend / Full-Stack (Big Tech & India Product)',
    tags: ['JavaScript', 'Frontend', 'Recursion', 'WeakMap'],
    prompt: `Implement \`deepClone(value)\` in JavaScript without calling \`structuredClone\` or \`JSON.parse(JSON.stringify(...))\`.

Must properly clone:
- Primitives, \`null\`, \`undefined\`, plain Objects, and Arrays.
- \`Date\`, \`RegExp\`, \`Map\`, and \`Set\`.
- **Circular references** (without hitting \`Maximum call stack size exceeded\`).
- Preserve \`Symbol\` keys if present.`,
    constraints: [
      'O(N) time and space where N is total reachable nodes/properties',
      'Must handle self-referential objects like `a.self = a`',
    ],
    examples: [
      { input: 'const a = { d: new Date(0) }; a.self = a;', output: 'cloned.self === cloned && cloned !== a' },
    ],
    hints: [
      'Pass a `WeakMap` cache mapping original object reference -> cloned object BEFORE recursing into its properties.',
    ],
    starterCode: {
      javascript: `function deepClone(value, seen = new WeakMap()) {\n  if (value === null || typeof value !== 'object') return value;\n  if (seen.has(value)) return seen.get(value);\n  // Handle Date, RegExp, Map, Set, Array, plain Object\n}`,
      python: `def deep_clone(value, seen=None):\n    # Analogous recursive clone using memo dict keyed by id(value)\n    pass`,
    },
    followUps: [
      'How do you avoid stack overflow on a deeply nested object (100K levels)?',
      'What are the limitations of `JSON.parse(JSON.stringify(x))`?',
    ],
    referenceApproach:
      'Use a WeakMap keyed by source object reference to break cycles safely without memory leaks. Handle primitives early, clone Date/RegExp directly, allocate empty Array/Map/Set/Object, store in WeakMap immediately, then recursively clone entries and own keys (including Reflect.ownKeys for symbols).',
    expectedKeywords: ['weakmap', 'circular', 'date', 'regexp', 'map', 'set', 'symbol', 'recursion', 'structuredclone'],
  },
  {
    id: 'src-gfe-virtual-list',
    type: 'domain_deep_dive',
    roundCategory: 'domain_deep_dive',
    title: 'Frontend Architecture: Virtualized List Rendering 100K Rows at 60 FPS',
    difficulty: 'Medium-Hard',
    recency: '2025–2026 Report',
    reportedCompany: 'Meta',
    askedInCompanies: ['Meta', 'Atlassian', 'Linear', 'Figma', 'Swiggy'],
    sourcePlatform: 'GreatFrontEnd / BigFrontEnd',
    sourceUrl: 'https://www.greatfrontend.com/questions',
    sourceNote: 'Core frontend performance deep-dive reported across GreatFrontEnd & Big Tech loops.',
    companyStyles: ['faang', 'startup', 'indian_product'],
    domains: ['frontend', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    companiesHint: 'Frontend / Full-Stack',
    tags: ['React', 'Performance', 'DOM', 'Accessibility'],
    prompt: `Explain how to design a **windowed/virtualized list** rendering **100,000 items** smoothly at 60 FPS in React.

Cover:
- Fixed vs **variable dynamic row heights** (binary search on prefix-sum offset array).
- Overscan buffer to prevent blank flashes during fast wheel/touch scroll.
- Positioning via CSS \`transform: translateY(...)\` instead of \`top\` to avoid layout thrashing.
- Preserving **keyboard navigation, Ctrl+F limitations, and screen-reader accessibility** (\`aria-setsize\`, \`aria-posinset\`).`,
    constraints: [
      'DOM node count stays bounded (~25–50 visible nodes regardless of 100K total)',
      'Frame budget < 16ms during rapid scrolling',
    ],
    examples: [
      { input: 'scrollTop = 12000px, rowHeight = 40px, viewport = 600px', output: 'Render rows 295..320 (overscan=5) with transform offset' },
    ],
    hints: [
      'Store a prefix-sum array of measured row heights and binary search `scrollTop` in O(log N) for variable heights.',
    ],
    starterCode: {},
    followUps: [
      'How do you avoid losing scroll position when images inside rows load asynchronously?',
    ],
    referenceApproach:
      'Render a spacer container sized to total estimated height plus only visible slice + overscan positioned via translateY on a GPU compositor layer. Use ResizeObserver to cache actual row heights into a prefix-sum array queried with binary search. Keep semantic aria-rowcount/aria-posinset attributes for accessibility.',
    expectedKeywords: ['overscan', 'transform', 'translatey', 'prefix', 'binary search', 'resizeobserver', 'layout', 'aria', '60'],
  },
  {
    id: 'src-hello-ticketmaster',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'Design Ticketmaster / BookMyShow High-Contention Seat Booking',
    difficulty: 'Hard',
    recency: '2025–2026 Report',
    reportedCompany: 'BookMyShow',
    askedInCompanies: ['BookMyShow', 'Ticketmaster', 'Amazon', 'Razorpay', 'Flipkart'],
    sourcePlatform: 'HelloInterview / ByteByteGo',
    sourceUrl: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster',
    sourceNote: 'Gold-standard HLD breakdown popularized by HelloInterview & widely asked in India/Global loops.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    companiesHint: 'BookMyShow, Ticketmaster, High-Contention Systems',
    tags: ['HLD', 'Distributed Locks', 'Waiting Room', 'Concurrency'],
    prompt: `Design **BookMyShow / Ticketmaster** where **1 million users** rush simultaneously for **50,000 concert seats** (IPL / Coldplay drop).

Cover:
- Virtual **Waiting Room / Admission Queue** protecting downstream services from stampedes.
- Two-phase **Temporary Seat Hold (TTL 10 min)** -> Payment -> Permanent Booking.
- Preventing **double-booking** under massive contention (Redis lock vs DB conditional UPDATE vs isolation).
- Releasing expired holds reliably and handling payment webhook arriving *after* hold expiry.`,
    constraints: [
      'Zero double-booked seats guaranteed',
      'Seat map reads stay responsive (< 200ms p95) while writes spike',
    ],
    examples: [
      { input: '2 users click seat A12 at same millisecond', output: 'Exactly 1 acquires HELD lock for 10 min; other gets 409 Conflict' },
    ],
    hints: [
      'Use conditional SQL update `UPDATE seats SET status=HELD WHERE id=? AND status=AVAILABLE` or Redis Lua + unique DB constraint as final source of truth.',
    ],
    starterCode: {},
    followUps: [
      'How do you refund automatically if a payment succeeds 30 seconds after the hold expired and another user bought the seat?',
    ],
    referenceApproach:
      'CDN caches static venue layout; virtual waiting room gates traffic with signed admission tokens. Seat hold uses Postgres row-level atomic transition (or Redis TTL lease backed by DB unique constraint on show_id+seat_id). Background sweeper / delayed queue releases expired holds; payment webhook checks hold status and triggers auto-refund if already reassigned.',
    expectedKeywords: ['waiting room', 'ttl', 'hold', 'double-booking', 'redis', 'conditional', 'lock', 'webhook', 'refund', 'cdn'],
  },
  {
    id: 'src-tuf-koko-bananas',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Binary Search on Answer: Minimum Eating / Processing Speed',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Amazon',
    askedInCompanies: ['Amazon', 'Google', 'Flipkart', 'Microsoft', 'PhonePe'],
    sourcePlatform: 'TakeUForward (Striver)',
    sourceUrl: 'https://takeuforward.org/binary-search/koko-eating-bananas/',
    sourceNote: 'Core Binary Search on Answer pattern featured in Striver A2Z / TakeUForward SDE sheet.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    domains: ['sde', 'backend', 'fullstack', 'frontend', 'ml_ai'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    companiesHint: 'Amazon, Google, Flipkart, Microsoft',
    tags: ['DSA', 'Binary Search', 'Greedy'],
    prompt: `Given array \`piles\` (or job batch sizes) and deadline \`h\` hours, find the **minimum integer rate \`k\`** per hour such that every pile finishes within \`h\` hours. You can only work on **one pile per hour** (taking \`ceil(pile / k)\` hours).

Explain:
- Why the search space \`[1, max(piles)]\` is **monotonic**.
- Exact integer ceiling division without floating-point precision loss.
- How this generalizes to *Allocate Minimum Pages* and *Capacity to Ship Packages*.`,
    constraints: [
      '1 <= piles.length <= 10^4',
      'piles.length <= h <= 10^9',
      'Target O(n log(max(piles))) time and O(1) extra space',
    ],
    examples: [
      { input: 'piles = [3, 6, 7, 11], h = 8', output: '4' },
      { input: 'piles = [30, 11, 23, 4, 20], h = 5', output: '30' },
    ],
    hints: [
      'Integer ceil(a / b) = Math.floor((a + b - 1) / b).',
      'If `hoursNeeded(mid) <= h`, try smaller speeds (`hi = mid`); otherwise `lo = mid + 1`.',
    ],
    starterCode: {
      javascript: `function minEatingSpeed(piles, h) {\n  let lo = 1;\n  let hi = Math.max(...piles);\n  // Binary search smallest feasible speed\n}`,
      python: `def min_eating_speed(piles: list[int], h: int) -> int:\n    lo, hi = 1, max(piles)\n    pass`,
    },
    followUps: [
      'What if you could switch piles mid-hour instead of wasting leftover time?',
    ],
    referenceApproach:
      'Feasibility predicate `sum(ceil(p / k)) <= h` is monotonic non-increasing in `k`. Binary search `[1, max(piles)]` using integer ceiling `(p + k - 1) // k` to find the smallest valid `k` in O(n log M) time and O(1) space.',
    expectedKeywords: ['binary search', 'monotonic', 'ceil', 'log', 'space', 'predicate', 'allocate', 'ship'],
  },
  {
    id: 'src-ib-gas-station',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Circular Gas Station Tour & Greedy Reset Invariant',
    difficulty: 'Medium',
    recency: 'Classic Repeated Pattern',
    reportedCompany: 'Microsoft',
    askedInCompanies: ['Microsoft', 'Amazon', 'Google', 'Uber', 'Adobe'],
    sourcePlatform: 'InterviewBit',
    sourceUrl: 'https://www.interviewbit.com/problems/gas-station/',
    sourceNote: 'High-frequency greedy proof problem tagged across InterviewBit company experiences.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    domains: ['sde', 'backend', 'fullstack', 'ml_ai'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    companiesHint: 'Microsoft, Amazon, Google, Uber',
    tags: ['DSA', 'Greedy', 'Arrays', 'Proof'],
    prompt: `There are \`n\` gas stations along a circle. Station \`i\` provides \`gas[i]\` fuel and traveling to \`i + 1\` costs \`cost[i]\`. Return the **unique starting station index** to complete the full loop clockwise, or \`-1\` if impossible.

Key interview expectation: **prove clearly why resetting \`start = i + 1\` never skips a valid answer**.`,
    constraints: [
      'O(n) single pass time, O(1) extra space',
      'Explain both global feasibility and local reset invariant',
    ],
    examples: [
      { input: 'gas = [1,2,3,4,5], cost = [3,4,5,1,2]', output: '3' },
      { input: 'gas = [2,3,4], cost = [3,4,3]', output: '-1' },
    ],
    hints: [
      'If `sum(gas) < sum(cost)`, no start works. If `sum(gas) >= sum(cost)`, a valid start always exists.',
      'Whenever running tank drops below 0 between `start` and `i`, NO station in `[start..i]` can reach `i + 1`.',
    ],
    starterCode: {
      javascript: `function canCompleteCircuit(gas, cost) {\n  let total = 0, tank = 0, start = 0;\n  for (let i = 0; i < gas.length; i++) {\n    const diff = gas[i] - cost[i];\n    total += diff;\n    tank += diff;\n    if (tank < 0) {\n      start = i + 1;\n      tank = 0;\n    }\n  }\n  return total >= 0 ? start : -1;\n}`,
      python: `def can_complete_circuit(gas: list[int], cost: list[int]) -> int:\n    total = tank = start = 0\n    for i, (g, c) in enumerate(zip(gas, cost)):\n        diff = g - c\n        total += diff\n        tank += diff\n        if tank < 0:\n            start = i + 1\n            tank = 0\n    return start if total >= 0 else -1`,
    },
    followUps: [
      'How would the problem change if you can return ANY valid starting index when fuel equals cost along ties?',
    ],
    referenceApproach:
      'Maintain `total` (sum of `gas[i] - cost[i]`), `tank` (running fuel from `start`), and `start`. If `tank < 0` at `i`, every intermediate station started with non-negative surplus, so starting there would have strictly less fuel and also fail at `i`. Reset `start = i + 1, tank = 0`. Return `start` if `total >= 0` else `-1`.',
    expectedKeywords: ['greedy', 'invariant', 'proof', 'total', 'tank', 'reset', 'o(n)', 'o(1)', 'surplus'],
  },
];
