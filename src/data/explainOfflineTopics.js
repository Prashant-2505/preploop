/**
 * Built-in rich offline Explain guides for popular SWE & System Design topics.
 * Each guide includes plain-English EL5 summary, vivid real-world analogy,
 * animated visualSteps (nodes + activeEdge + caption), deep-dive sections,
 * interview traps, and multi-language code examples.
 */

export const OFFLINE_TOPIC_GUIDES = [
  {
    id: 'topic-consistent-hashing',
    keywords: ['consistent hash', 'hash ring', 'vnode', 'virtual node', 'sharding cache'],
    title: 'Consistent Hashing',
    category: 'System Design · HLD',
    simpleSummary:
      'Consistent hashing is a smart way to divide data across many servers so that if one server crashes or a new one joins, almost NO data has to move.',
    analogy: {
      title: 'The Round Clock Table at a Wedding',
      story:
        'Imagine 3 waiters standing around a big round clock table (at 12, 4, and 8 o’clock). Every guest sits somewhere on the clock and simply gets served by the NEXT waiter walking clockwise. If the waiter at 4 o’clock goes on break, only the guests between 12 and 4 move to the waiter at 8 o’clock — guests between 4 and 12 don’t even notice! With old modulo math (`guest % 3`), almost EVERY guest would have to switch waiters whenever one waiter left.',
    },
    visualSteps: [
      {
        title: '1. Place Servers on a Ring',
        caption: 'Hash each server name (Server A, B, C) onto a circle from 0 to 360°. Think of it like spots on a clock.',
        badge: 'Setup',
        nodes: [
          { id: 'ring', label: 'Hash Ring', sub: '0° → 360°', state: 'active' },
          { id: 'a', label: 'Server A', sub: 'at 30°', state: 'ok' },
          { id: 'b', label: 'Server B', sub: 'at 150°', state: 'ok' },
          { id: 'c', label: 'Server C', sub: 'at 270°', state: 'ok' },
        ],
        activeEdge: ['ring', 'a'],
      },
      {
        title: '2. Hash a Key & Walk Clockwise',
        caption: 'Key "user:42" hashes to 100°. Walk clockwise around the circle until you hit the first server — Server B (150°)!',
        badge: 'Routing',
        nodes: [
          { id: 'k', label: 'user:42', sub: 'hash → 100°', state: 'active' },
          { id: 'a', label: 'Server A', sub: '30°', state: 'idle' },
          { id: 'b', label: 'Server B', sub: '150° ✓', state: 'ok' },
          { id: 'c', label: 'Server C', sub: '270°', state: 'idle' },
        ],
        activeEdge: ['k', 'b'],
      },
      {
        title: '3. Server B Crashes!',
        caption: 'Oh no — Server B goes down! Keys before 30° and after 150° stay completely untouched. Only B’s slice (30°→150°) moves clockwise to Server C.',
        badge: 'Failover',
        nodes: [
          { id: 'k', label: 'user:42', sub: 'still 100°', state: 'active' },
          { id: 'a', label: 'Server A', sub: '30° (unchanged)', state: 'idle' },
          { id: 'b', label: 'Server B', sub: 'OFFLINE ✗', state: 'warn' },
          { id: 'c', label: 'Server C', sub: '270° (takes over)', state: 'ok' },
        ],
        activeEdge: ['k', 'c'],
      },
      {
        title: '4. Add Virtual Nodes (VNodes)',
        caption: 'With only 3 physical servers, gaps can be uneven. Give each server 100–200 "virtual clones" around the ring so every machine gets a fair share!',
        badge: 'Balanced',
        nodes: [
          { id: 'a1', label: 'A#1 / A#2', sub: 'spread evenly', state: 'ok' },
          { id: 'b1', label: 'B#1 / B#2', sub: 'spread evenly', state: 'ok' },
          { id: 'c1', label: 'C#1 / C#2', sub: 'spread evenly', state: 'ok' },
          { id: 'd1', label: 'Skew Drop', sub: '~10% max', state: 'active' },
        ],
        activeEdge: ['a1', 'd1'],
      },
    ],
    deepDive: [
      {
        heading: 'Why Normal Modulo Hashing Breaks',
        body: 'If you store keys using `hash(key) % 3` and Server 3 crashes, the formula changes to `hash(key) % 2`. Nearly **67–90% of keys** suddenly point to the wrong server, causing a massive **cache stampede** against your database.',
      },
      {
        heading: 'How Consistent Hashing Solves It',
        body: 'Both servers and keys live in the same circular number space (like `0` to `2^32 - 1`). A key belongs to the first server found clockwise (implemented with a **sorted array + binary search** or a **TreeMap** in `O(log M)` time). Only `~K / N` keys move when a server joins or leaves.',
      },
      {
        heading: 'Why Virtual Nodes Matter in Production',
        body: 'If Server A, B, C land close together on the ring, one server could accidentally own 70% of all keys. Assigning each real server **100–200 virtual positions** (`hash("ServerA#1")`, `hash("ServerA#2")`, ...) makes the load nearly identical across machines — and lets you give bigger machines *more* vnodes!',
      },
    ],
    traps: [
      'Hot celebrity keys still hammer a single server — vnodes balance *key count*, not traffic per key.',
      'Replicating data to the next `R` distinct *physical* servers clockwise prevents losing copies if one machine owns two adjacent vnodes.',
    ],
    whenToAvoid: 'When you have a tiny fixed cluster that rarely resizes or need range queries (e.g., `age BETWEEN 20 AND 30`), simple range partitioning works better.',
    code: {
      pseudocode: `// 1. Place each server's virtual nodes on the sorted ring\nfor server in servers:\n  for i in 0..VNODES:\n    pos = hash(server + "#" + i)\n    ring.insert(pos, server)\n\n// 2. Route a key to the next clockwise server\nfunction getServer(key):\n  pos = hash(key)\n  idx = binarySearchFirstGreaterOrEqual(ring.keys, pos)\n  if idx == ring.length: idx = 0   // wrap around the circle\n  return ring.values[idx]`,
      javascript: `class ConsistentHashRing {\n  constructor(vnodes = 100) {\n    this.vnodes = vnodes;\n    this.ring = new Map();\n    this.keys = [];\n  }\n  hash(str) {\n    let h = 2166136261;\n    for (let i = 0; i < str.length; i++) {\n      h ^= str.charCodeAt(i);\n      h = Math.imul(h, 16777619);\n    }\n    return h >>> 0;\n  }\n  addNode(node) {\n    for (let i = 0; i < this.vnodes; i++) {\n      const h = this.hash(node + '#' + i);\n      this.ring.set(h, node);\n      this.keys.push(h);\n    }\n    this.keys.sort((a, b) => a - b);\n  }\n  getNode(key) {\n    const h = this.hash(key);\n    let lo = 0, hi = this.keys.length;\n    while (lo < hi) {\n      const mid = (lo + hi) >> 1;\n      if (this.keys[mid] < h) lo = mid + 1;\n      else hi = mid;\n    }\n    return this.ring.get(this.keys[lo % this.keys.length]);\n  }\n}`,
      python: `import bisect, hashlib\n\nclass ConsistentHashRing:\n    def __init__(self, vnodes=100):\n        self.vnodes = vnodes\n        self.keys = []\n        self.ring = {}\n\n    def _hash(self, s: str) -> int:\n        return int(hashlib.md5(s.encode()).hexdigest(), 16)\n\n    def add_node(self, node: str):\n        for i in range(self.vnodes):\n            h = self._hash(f"{node}#{i}")\n            self.ring[h] = node\n            bisect.insort(self.keys, h)\n\n    def get_node(self, key: str) -> str:\n        h = self._hash(key)\n        idx = bisect.bisect_left(self.keys, h) % len(self.keys)\n        return self.ring[self.keys[idx]]`,
      java: `import java.util.*;\n\nclass ConsistentHashRing {\n    private final TreeMap<Integer, String> ring = new TreeMap<>();\n    private final int vnodes;\n\n    ConsistentHashRing(int vnodes) { this.vnodes = vnodes; }\n\n    public void addNode(String node) {\n        for (int i = 0; i < vnodes; i++) {\n            ring.put((node + "#" + i).hashCode(), node);\n        }\n    }\n\n    public String getNode(String key) {\n        if (ring.isEmpty()) return null;\n        Map.Entry<Integer, String> entry = ring.ceilingEntry(key.hashCode());\n        return (entry != null ? entry : ring.firstEntry()).getValue();\n    }\n}`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nclass ConsistentHashRing {\n    map<size_t, string> ring;\n    int vnodes;\npublic:\n    explicit ConsistentHashRing(int v = 100) : vnodes(v) {}\n    void addNode(const string& node) {\n        for (int i = 0; i < vnodes; i++) {\n            ring[hash<string>{}(node + "#" + to_string(i))] = node;\n        }\n    }\n    string getNode(const string& key) {\n        if (ring.empty()) return "";\n        auto it = ring.lower_bound(hash<string>{}(key));\n        if (it == ring.end()) it = ring.begin();\n        return it->second;\n    }\n};`,
      go: `package main\n\nimport (\n  "fmt"\n  "hash/crc32"\n  "sort"\n)\n\ntype Ring struct {\n  keys []uint32\n  m    map[uint32]string\n}\n\nfunc (r *Ring) Get(key string) string {\n  h := crc32.ChecksumIEEE([]byte(key))\n  idx := sort.Search(len(r.keys), func(i int) bool { return r.keys[i] >= h })\n  return r.m[r.keys[idx%len(r.keys)]]\n}`,
    },
  },
  {
    id: 'topic-db-indexing',
    keywords: ['index', 'b-tree', 'btree', 'b+tree', 'sql index', 'database index'],
    title: 'Database B+Tree Indexing',
    category: 'Databases · Backend',
    simpleSummary:
      'A database index is like the sorted index at the back of a thick textbook — it lets the database jump straight to your row in a few hops instead of reading every single page.',
    analogy: {
      title: 'Finding "Photosynthesis" in a 1,000-Page Textbook',
      story:
        'Without an index, finding one word means flipping page 1, page 2, page 3... all the way to 1,000 (**Full Table Scan**). With the alphabetical index at the back, you open straight to "P", see "Photosynthesis → page 412", and flip once! A **B+Tree** does that with multi-level signposts: Root (`A–M | N–Z`) → Branch (`P–R`) → Leaf (`page 412`).',
    },
    visualSteps: [
      {
        title: '1. Query Arrives',
        caption: 'You run: SELECT * FROM users WHERE age = 29. Without an index, the DB reads all 10 million rows.',
        badge: 'Start',
        nodes: [
          { id: 'q', label: 'SQL Query', sub: 'age = 29', state: 'active' },
          { id: 'root', label: 'Root Node', sub: '[20 | 40]', state: 'idle' },
          { id: 'leaf', label: 'Leaf Pages', sub: 'sorted keys', state: 'idle' },
          { id: 'row', label: 'Table Heap', sub: 'actual row', state: 'idle' },
        ],
        activeEdge: ['q', 'root'],
      },
      {
        title: '2. Follow the Root Signpost',
        caption: '29 sits between 20 and 40, so the B+Tree immediately skips everything < 20 and >= 40!',
        badge: 'Hop 1',
        nodes: [
          { id: 'q', label: 'SQL Query', sub: 'age = 29', state: 'idle' },
          { id: 'root', label: 'Root Node', sub: '20 ≤ 29 < 40', state: 'active' },
          { id: 'b2', label: 'Middle Branch', sub: '[25 | 30 | 35]', state: 'ok' },
          { id: 'row', label: 'Table Heap', sub: 'waiting', state: 'idle' },
        ],
        activeEdge: ['root', 'b2'],
      },
      {
        title: '3. Land on Leaf Node (Sorted & Linked)',
        caption: 'Just 3–4 disk hops find key 29 in a 10M-row table! Leaf nodes are linked side-by-side so range queries (`BETWEEN 25 AND 35`) glide right across.',
        badge: 'Hop 3',
        nodes: [
          { id: 'b2', label: 'Branch', sub: '25..30', state: 'idle' },
          { id: 'leaf', label: 'Leaf Page', sub: '[28, 29✓, 30]', state: 'active' },
          { id: 'next', label: 'Next Leaf', sub: '[31, 32, 33]', state: 'ok' },
          { id: 'row', label: 'Row Pointer', sub: 'page 912, #4', state: 'ok' },
        ],
        activeEdge: ['leaf', 'row'],
      },
      {
        title: '4. Trade-Off: Writes Pay the Tax',
        caption: 'Every INSERT/UPDATE/DELETE must also update every index on that table. Too many indexes make writes slower and bloat disk.',
        badge: 'Trade-off',
        nodes: [
          { id: 'read', label: 'Reads', sub: '1000× faster ✓', state: 'ok' },
          { id: 'write', label: 'Writes', sub: 'update B+Tree', state: 'warn' },
          { id: 'disk', label: 'Disk / RAM', sub: 'extra index pages', state: 'warn' },
          { id: 'rule', label: 'Composite Rule', sub: 'Leftmost prefix', state: 'active' },
        ],
        activeEdge: ['write', 'rule'],
      },
    ],
    deepDive: [
      {
        heading: 'Why B+Trees Beat Regular Binary Trees on Disk',
        body: 'A binary tree node holds 1 key (height ≈ 23 for 10M rows = 23 slow disk reads). A **B+Tree** packs **hundreds of keys per 8KB/16KB disk page**, making the tree only **3–4 levels tall** even for hundreds of millions of rows!',
      },
      {
        heading: 'The Leftmost Prefix Rule (Most Asked Interview Rule!)',
        body: 'A composite index on `(status, created_at)` is sorted **first by `status`**, then by `created_at` inside each status. So `WHERE status = "PAID"` and `WHERE status = "PAID" AND created_at > X` **use** the index — but `WHERE created_at > X` alone usually **skips** it.',
      },
      {
        heading: 'Covering Indexes (Index-Only Scan)',
        body: 'If every column in your `SELECT` and `WHERE` lives inside the index (`INCLUDE (email)`), Postgres/MySQL answers the query straight from the index without touching the main table heap at all.',
      },
    ],
    traps: [
      'Wrapping an indexed column in a function like `WHERE LOWER(email) = ...` disables a normal B-Tree index — use a functional index instead.',
      'Leading wildcards like `LIKE "%gmail.com"` cannot use a B-Tree index (use trigram/full-text search).',
    ],
    whenToAvoid: 'Tiny tables (< few thousand rows), columns with very low selectivity (e.g., `boolean` where 50% match), or write-heavy append logs you rarely filter.',
    code: {
      pseudocode: `-- Create composite index (Equality column FIRST, Range/Sort column SECOND)\nCREATE INDEX idx_orders_status_created\n  ON orders (status, created_at DESC);\n\n-- Inspect whether Postgres actually uses it!\nEXPLAIN ANALYZE\nSELECT id, total FROM orders\nWHERE status = 'PAID' AND created_at >= '2026-01-01';`,
      javascript: `// Inspect query plan in Node + pg\nconst { rows } = await pool.query(\n  "EXPLAIN (ANALYZE, BUFFERS) SELECT id, total FROM orders WHERE status = $1 AND created_at >= $2",\n  ['PAID', '2026-01-01']\n);\nconsole.log(rows.map((r) => r['QUERY PLAN']).join('\\n'));`,
      python: `# Covering index avoids extra heap fetches in Postgres\ncur.execute("""\n    CREATE INDEX IF NOT EXISTS idx_orders_cover\n    ON orders (status, created_at DESC) INCLUDE (total);\n""")\ncur.execute("EXPLAIN ANALYZE SELECT total FROM orders WHERE status = 'PAID' ORDER BY created_at DESC LIMIT 20;")\nprint(cur.fetchall())`,
      java: `// Spring Data JPA / Flyway migration example:\n// CREATE INDEX idx_orders_status_created ON orders (status, created_at DESC);\n@Query("SELECT o FROM Order o WHERE o.status = :status AND o.createdAt >= :since ORDER BY o.createdAt DESC")\nList<Order> findRecentByStatus(String status, Instant since);`,
      cpp: `// Conceptual B+Tree lookup in O(log_B N) hops\nNode* search(Node* node, int key) {\n    while (!node->isLeaf) {\n        auto it = upper_bound(node->keys.begin(), node->keys.end(), key);\n        node = node->children[it - node->keys.begin()];\n    }\n    return node; // binary search inside leaf page\n}`,
      go: `// Always verify index usage with EXPLAIN ANALYZE\nrows, _ := db.Query("EXPLAIN ANALYZE SELECT id FROM orders WHERE status = $1", "PAID")\ndefer rows.Close()`,
    },
  },
  {
    id: 'topic-rate-limiter',
    keywords: ['rate limit', 'token bucket', 'leaky bucket', 'sliding window', 'throttle', '429'],
    title: 'Token Bucket Rate Limiter',
    category: 'System Design · Backend',
    simpleSummary:
      'A rate limiter protects your servers from getting flooded by letting each user make only a fair number of requests per second — like a bouncer checking tickets at a club door.',
    analogy: {
      title: 'The Arcade Coin Bucket',
      story:
        'Imagine each player owns a small bucket that holds at most **5 coins**. Every second, a machine drops **1 new coin** into your bucket (never overflowing past 5). Playing a game costs 1 coin. If you saved up 5 coins, you can play 5 quick games in a row (a short burst!), then you must wait 1 second per coin. Bucket empty? Sorry — come back later (`HTTP 429 Too Many Requests`).',
    },
    visualSteps: [
      {
        title: '1. Bucket Starts Full',
        caption: 'User gets capacity = 5 tokens, refill rate = 1 token/sec. Short bursts are allowed smoothly!',
        badge: 'Full (5/5)',
        nodes: [
          { id: 'u', label: 'Client', sub: 'user:99', state: 'idle' },
          { id: 'b', label: 'Token Bucket', sub: '5 / 5 tokens', state: 'ok' },
          { id: 'api', label: 'API Server', sub: 'protected', state: 'ok' },
          { id: 'out', label: 'Status', sub: 'Ready', state: 'idle' },
        ],
        activeEdge: ['u', 'b'],
      },
      {
        title: '2. Request Arrives — Take 1 Token',
        caption: 'First compute lazily how many tokens refilled since last check, add them (capped at 5), then take 1 token → ALLOW!',
        badge: '200 OK',
        nodes: [
          { id: 'u', label: 'Client', sub: 'GET /feed', state: 'active' },
          { id: 'b', label: 'Token Bucket', sub: '4 / 5 tokens', state: 'active' },
          { id: 'api', label: 'API Server', sub: 'serving req', state: 'ok' },
          { id: 'out', label: 'Response', sub: '200 OK ✓', state: 'ok' },
        ],
        activeEdge: ['b', 'api'],
      },
      {
        title: '3. Burst Drains the Bucket',
        caption: 'User fires 5 more requests instantly. Bucket hits 0 tokens → reject immediately before hitting the database!',
        badge: '429 Blocked',
        nodes: [
          { id: 'u', label: 'Client', sub: 'flooding!', state: 'warn' },
          { id: 'b', label: 'Token Bucket', sub: '0 / 5 tokens ✗', state: 'warn' },
          { id: 'api', label: 'API Server', sub: 'stays safe ✓', state: 'ok' },
          { id: 'out', label: 'Response', sub: '429 Retry-After: 1s', state: 'warn' },
        ],
        activeEdge: ['b', 'out'],
      },
      {
        title: '4. Distributed Safe via Redis Lua',
        caption: 'With 20 API servers, run refill + check + decrement inside ONE atomic Redis Lua script so two servers can’t steal the same last token.',
        badge: 'Atomic',
        nodes: [
          { id: 'gw1', label: 'Gateway 1', sub: 'EVALSHA', state: 'active' },
          { id: 'gw2', label: 'Gateway 2', sub: 'EVALSHA', state: 'active' },
          { id: 'redis', label: 'Redis Lua', sub: 'atomic refill+dec', state: 'ok' },
          { id: 'res', label: 'No Race', sub: 'Exact count', state: 'ok' },
        ],
        activeEdge: ['gw1', 'redis'],
      },
    ],
    deepDive: [
      {
        heading: 'Lazy Refill (No Background Timers!)',
        body: 'Never run a `setInterval` loop for 10 million users. Store just `{ tokens, lastRefillMs }` per user. On each request: `tokens = min(capacity, tokens + elapsedSec * refillRate)`.',
      },
      {
        heading: 'Token Bucket vs Fixed Window vs Leaky Bucket',
        body: '**Fixed Window** allows 2× bursts across window edges (5 at `0:59` + 5 at `1:01`). **Token Bucket** allows *controlled* bursts while preserving average rate (AWS/Stripe favorite). **Leaky Bucket** drains strictly at a constant rate (best for smoothing downstream queues).',
      },
    ],
    traps: [
      'Race condition in distributed apps: separate Redis `GET` then `SET` lets two pods both read `tokens = 1` and allow both — always use an atomic Lua script!',
      'Always decide fail-open (allow traffic if Redis dies) vs fail-closed (block for sensitive OTP/login endpoints).',
    ],
    whenToAvoid: 'When you need strict FIFO packet pacing without bursts (use Leaky Bucket) or exact sliding-second auditing (use Sliding Window Log).',
    code: {
      pseudocode: `function allow(userId, now):\n  bucket = store.get(userId) or { tokens: CAPACITY, last: now }\n  elapsed = max(0, now - bucket.last)\n  bucket.tokens = min(CAPACITY, bucket.tokens + elapsed * REFILL_RATE)\n  bucket.last = now\n  if bucket.tokens >= 1:\n    bucket.tokens -= 1\n    return ALLOW (200)\n  return BLOCK (429, retryAfter = (1 - bucket.tokens) / REFILL_RATE)`,
      javascript: `class TokenBucket {\n  constructor(capacity = 5, refillPerSec = 1) {\n    this.capacity = capacity;\n    this.refillPerSec = refillPerSec;\n    this.buckets = new Map();\n  }\n  allow(key, now = Date.now()) {\n    const b = this.buckets.get(key) || { tokens: this.capacity, last: now };\n    const elapsed = Math.max(0, (now - b.last) / 1000);\n    b.tokens = Math.min(this.capacity, b.tokens + elapsed * this.refillPerSec);\n    b.last = now;\n    if (b.tokens >= 1) {\n      b.tokens -= 1;\n      this.buckets.set(key, b);\n      return true;\n    }\n    this.buckets.set(key, b);\n    return false;\n  }\n}`,
      python: `import time\n\nclass TokenBucket:\n    def __init__(self, capacity=5, refill_per_sec=1.0):\n        self.capacity = capacity\n        self.rate = refill_per_sec\n        self.buckets = {}\n\n    def allow(self, key: str) -> bool:\n        now = time.monotonic()\n        tokens, last = self.buckets.get(key, (self.capacity, now))\n        tokens = min(self.capacity, tokens + (now - last) * self.rate)\n        if tokens >= 1:\n            self.buckets[key] = (tokens - 1, now)\n            return True\n        self.buckets[key] = (tokens, now)\n        return False`,
      java: `class TokenBucket {\n    private final double capacity, rate;\n    private double tokens;\n    private long lastMs = System.currentTimeMillis();\n\n    TokenBucket(double capacity, double rate) {\n        this.capacity = this.tokens = capacity;\n        this.rate = rate;\n    }\n    public synchronized boolean allow() {\n        long now = System.currentTimeMillis();\n        tokens = Math.min(capacity, tokens + ((now - lastMs) / 1000.0) * rate);\n        lastMs = now;\n        if (tokens >= 1.0) { tokens -= 1.0; return true; }\n        return false;\n    }\n}`,
      cpp: `class TokenBucket {\n    double capacity, rate, tokens;\n    chrono::steady_clock::time_point last = chrono::steady_clock::now();\npublic:\n    TokenBucket(double cap, double r) : capacity(cap), rate(r), tokens(cap) {}\n    bool allow() {\n        auto now = chrono::steady_clock::now();\n        double elapsed = chrono::duration<double>(now - last).count();\n        tokens = min(capacity, tokens + elapsed * rate);\n        last = now;\n        if (tokens >= 1.0) { tokens -= 1.0; return true; }\n        return false;\n    }\n};`,
      go: `type Bucket struct {\n  cap, rate, tokens float64\n  last              time.Time\n  mu                sync.Mutex\n}\nfunc (b *Bucket) Allow() bool {\n  b.mu.Lock()\n  defer b.mu.Unlock()\n  now := time.Now()\n  b.tokens = math.Min(b.cap, b.tokens+now.Sub(b.last).Seconds()*b.rate)\n  b.last = now\n  if b.tokens >= 1 { b.tokens--; return true }\n  return false\n}`,
    },
  },
  {
    id: 'topic-hashmap',
    keywords: ['hashmap', 'hash map', 'hash table', 'collision', 'treeification', 'java hashmap'],
    title: 'How a HashMap Works Internally',
    category: 'Java & Data Structures',
    simpleSummary:
      'A HashMap lets you find a value by its name in almost instant O(1) time by turning the name into a shelf number using math.',
    analogy: {
      title: 'The Coat-Check Room with Numbered Hooks',
      story:
        'Imagine walking up to a coat-check counter with 16 numbered hooks (`0..15`). Instead of searching every hook to find "Prashant’s jacket", the attendant runs a quick rule on your name (`hash("Prashant") % 16 → Hook #7`) and grabs it instantly! If two guests ever get sent to Hook #7 (**collision**), their coats hang on a neat chain (or switch to a sorted mini-tree if > 8 coats pile up!).',
    },
    visualSteps: [
      {
        title: '1. Hash the Key',
        caption: 'Call key.hashCode(), spread the upper bits (`h ^ (h >>> 16)`), then mask with `bucket = hash & (cap - 1)`.',
        badge: 'Compute',
        nodes: [
          { id: 'k', label: 'Key: "cat"', sub: 'put("cat", 9)', state: 'active' },
          { id: 'fn', label: 'hash()', sub: 'spread bits', state: 'active' },
          { id: 'idx', label: 'Bucket #5', sub: 'cap = 16', state: 'ok' },
          { id: 'val', label: 'Entry', sub: '("cat", 9)', state: 'idle' },
        ],
        activeEdge: ['fn', 'idx'],
      },
      {
        title: '2. Collision Happens at Bucket #5',
        caption: 'Key "dog" also lands on Bucket #5! In Java 8+, it appends to a small linked list in that bucket.',
        badge: 'Collision',
        nodes: [
          { id: 'b', label: 'Bucket #5', sub: 'same index', state: 'warn' },
          { id: 'n1', label: 'Node 1', sub: '"cat" → 9', state: 'ok' },
          { id: 'n2', label: 'Node 2', sub: '"dog" → 4', state: 'active' },
          { id: 'eq', label: 'equals()', sub: 'checks match', state: 'idle' },
        ],
        activeEdge: ['n1', 'n2'],
      },
      {
        title: '3. Java 8+ Treeification',
        caption: 'If one bucket grows beyond 8 nodes (and table size >= 64), it turns into a **Red-Black Tree** so worst-case drops from O(N) → O(log N)!',
        badge: 'O(log N)',
        nodes: [
          { id: 'b', label: 'Bucket #5', sub: '> 8 collisions', state: 'warn' },
          { id: 'll', label: 'Linked List', sub: 'O(N) slow', state: 'idle' },
          { id: 'rbt', label: 'Red-Black Tree', sub: 'O(log N) fast ✓', state: 'ok' },
          { id: 'un', label: 'Untreeify', sub: 'if <= 6 nodes', state: 'idle' },
        ],
        activeEdge: ['ll', 'rbt'],
      },
      {
        title: '4. Load Factor & Resize (0.75)',
        caption: 'Once entries exceed `16 * 0.75 = 12`, capacity doubles to 32 and entries split cleanly between index `i` and `i + 16`.',
        badge: 'Resize 2×',
        nodes: [
          { id: 'lf', label: 'Threshold', sub: '12 / 16 (0.75)', state: 'active' },
          { id: 'newcap', label: 'New Table', sub: 'capacity = 32', state: 'ok' },
          { id: 're', label: 'Split Bit', sub: 'idx or idx + 16', state: 'ok' },
          { id: 'avg', label: 'Average Time', sub: 'O(1) get/put ✓', state: 'ok' },
        ],
        activeEdge: ['lf', 'newcap'],
      },
    ],
    deepDive: [
      {
        heading: 'The `equals()` & `hashCode()` Contract',
        body: 'If `a.equals(b)` is true, they **must** return the same `hashCode()`! Breaking this puts equal objects into different buckets so `map.get(key)` silently returns `null`.',
      },
      {
        heading: 'Why Use Immutable Keys',
        body: 'If you put a mutable object into a HashMap and then change a field used in `hashCode()`, the entry stays stranded in the **old bucket** forever — leaking memory and returning `null` on lookup.',
      },
    ],
    traps: [
      'Regular `HashMap` is NOT thread-safe — concurrent resizes can corrupt entries. Use `ConcurrentHashMap` in multi-threaded Java code.',
      'In Java 7, concurrent HashMap resizes could even cause an **infinite loop** on linked list pointers!',
    ],
    whenToAvoid: 'When you need keys sorted in ascending order (use `TreeMap`) or predictable insertion order (use `LinkedHashMap`).',
    code: {
      pseudocode: `function put(key, value):\n  h = spread(hashCode(key))\n  idx = h & (capacity - 1)\n  if bucket[idx] contains key (using equals): update value\n  else: append (key, value)  // treeify if bucket > 8 and cap >= 64\n  if size > capacity * 0.75: resize(capacity * 2)`,
      javascript: `// JS Map gives O(1) average lookup & preserves insertion order\nconst freq = new Map();\nfor (const ch of "banana") {\n  freq.set(ch, (freq.get(ch) || 0) + 1);\n}\nconsole.log(freq.get('a')); // 3`,
      python: `# Python dict uses open addressing with compact tables\nfreq = {}\nfor ch in "banana":\n    freq[ch] = freq.get(ch, 0) + 1\nprint(freq["a"])  # 3`,
      java: `Map<String, Integer> map = new HashMap<>(16, 0.75f);\nmap.put("cat", 9);\nmap.put("dog", 4);\n// Thread-safe alternative:\nMap<String, Integer> safe = new ConcurrentHashMap<>();`,
      cpp: `#include <unordered_map>\nunordered_map<string, int> mp;\nmp["cat"] = 9;\nmp["dog"] = 4;\n// Tip: reserve(n) upfront to avoid repeated rehashing!`,
      go: `mp := make(map[string]int, 16)\nmp["cat"] = 9\nif v, ok := mp["cat"]; ok {\n  fmt.Println(v)\n}`,
    },
  },
  {
    id: 'topic-jwt-sessions',
    keywords: ['jwt', 'session', 'oauth', 'authentication', 'refresh token', 'cookie'],
    title: 'JWT vs Server-Side Sessions',
    category: 'Backend · Security',
    simpleSummary:
      'Sessions keep a guest list at the hotel desk; JWTs hand you a tamper-proof signed wristband so any guard can verify you without calling the front desk.',
    analogy: {
      title: 'Hotel Key-Card Registry vs Festival Wristband',
      story:
        '**Sessions**: Every time you walk into the pool, gym, or buffet, staff call the front desk: *"Is room key #482 still valid?"* Easy to cancel instantly if stolen! **JWT**: At check-in, the desk stamps a **hologram wristband** ("Name: Sam, VIP, valid until 6 PM"). Guards trust the hologram instantly without calling anyone — fast, but harder to cancel before 6 PM!',
    },
    visualSteps: [
      {
        title: '1. User Logs In',
        caption: 'Server verifies password hash (Argon2id/bcrypt) and creates either a Redis Session ID or a signed JWT.',
        badge: 'Login',
        nodes: [
          { id: 'c', label: 'Browser / App', sub: 'email + password', state: 'active' },
          { id: 'auth', label: 'Auth Server', sub: 'verify password', state: 'active' },
          { id: 'db', label: 'Redis / DB', sub: 'session (optional)', state: 'idle' },
          { id: 'tok', label: 'Signed Token', sub: 'header.payload.sig', state: 'ok' },
        ],
        activeEdge: ['auth', 'tok'],
      },
      {
        title: '2. Next Request Needs Zero DB Call (JWT)',
        caption: 'Any microservice verifies the JWT’s HMAC/RSA signature locally in microseconds — super stateless and horizontally scalable!',
        badge: 'Stateless',
        nodes: [
          { id: 'c', label: 'Client', sub: 'Bearer <jwt>', state: 'active' },
          { id: 'api', label: 'Order Service', sub: 'checks signature', state: 'ok' },
          { id: 'db', label: 'Auth DB', sub: 'NOT called ✓', state: 'idle' },
          { id: 'ok', label: 'Response', sub: '200 OK', state: 'ok' },
        ],
        activeEdge: ['c', 'api'],
      },
      {
        title: '3. Uh-Oh: Token Stolen! Revocation Problem',
        caption: 'Because a pure JWT stays valid until `exp`, you **cannot** instantly kill it unless you keep TTL short (5–15 min) + rotate refresh tokens!',
        badge: 'Security',
        nodes: [
          { id: 'atk', label: 'Stolen JWT', sub: 'valid 7 days ✗', state: 'warn' },
          { id: 'fix', label: 'Best Practice', sub: '15m Access JWT', state: 'ok' },
          { id: 'ref', label: 'Refresh Token', sub: 'HttpOnly + DB', state: 'ok' },
          { id: 'ban', label: 'Instant Logout', sub: 'revoke refresh row', state: 'active' },
        ],
        activeEdge: ['ref', 'ban'],
      },
    ],
    deepDive: [
      {
        heading: 'JWT Payload Is Encoded, NOT Encrypted!',
        body: 'Anyone can Base64-decode the middle section of a JWT and read `userId`, `email`, and `role`. The signature only proves **nobody tampered with it**. Never put passwords or secrets inside a JWT!',
      },
      {
        heading: 'Where to Store Tokens Safely',
        body: 'Prefer **`HttpOnly; Secure; SameSite=Lax` cookies** over `localStorage` so XSS JavaScript cannot steal refresh tokens directly.',
      },
    ],
    traps: [
      'Using a 30-day JWT with no refresh token means banned/logged-out users stay logged in for a whole month!',
      'Always pin the expected signing algorithm (`HS256` / `RS256`) so attackers cannot trick your server with `"alg": "none"`.',
    ],
    whenToAvoid: 'For classic single-origin web apps that need instant admin logout and simple security, Redis sessions + HttpOnly cookies are actually simpler and safer.',
    code: {
      pseudocode: `// Best-practice hybrid flow:\n1. Access JWT: TTL = 15 min (stateless, verified via public key)\n2. Refresh Token: opaque random string in DB/Redis + HttpOnly Secure cookie\n3. On Refresh: rotate token (delete old, issue new). If old token is reused -> revoke whole family!`,
      javascript: `import jwt from 'jsonwebtoken';\n// Sign short-lived access token\nconst accessToken = jwt.sign({ sub: user.id, role: user.role }, PRIVATE_KEY, {\n  algorithm: 'RS256',\n  expiresIn: '15m',\n});\n// Verify strictly pinning algorithm\nconst payload = jwt.verify(accessToken, PUBLIC_KEY, { algorithms: ['RS256'] });`,
      python: `import jwt, datetime\ntoken = jwt.encode(\n    {"sub": user_id, "exp": datetime.datetime.utcnow() + datetime.timedelta(minutes=15)},\n    PRIVATE_KEY, algorithm="RS256"\n)\npayload = jwt.decode(token, PUBLIC_KEY, algorithms=["RS256"])`,
      java: `// Spring Security: pin stateless session policy + HttpOnly cookie for refresh token\nhttp.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n    .authorizeHttpRequests(a -> a.requestMatchers("/auth/**").permitAll().anyRequest().authenticated());`,
      cpp: `// Always validate exp, iss, aud, and exact algorithm (never accept alg: "none").\n// Store session revocations or refresh token families in Redis with TTL.`,
      go: `token := jwt.NewWithClaims(jwt.SigningMethodRS256, jwt.MapClaims{\n  "sub": userID,\n  "exp": time.Now().Add(15 * time.Minute).Unix(),\n})`,
    },
  },
  {
    id: 'topic-spring-transactional',
    keywords: ['transactional', 'spring transaction', 'self invocation', 'proxy', 'rollback'],
    title: 'Spring @Transactional & Self-Invocation Trap',
    category: 'Spring Boot · Java',
    simpleSummary:
      'Spring’s `@Transactional` doesn’t actually change your method — it wraps your class in a secret bodyguard (proxy) that opens and commits the database transaction at the doorway.',
    analogy: {
      title: 'The VIP Security Gate',
      story:
        'Imagine a bank vault door with a security guard outside who logs your visit and locks the door behind you. When **another service** visits you, they pass through the guard (**proxy**) and get a transaction! When your own method calls `this.otherMethod()` directly from **inside** the vault, you walk straight across the room — the guard never even sees it, so NO transaction starts!',
    },
    visualSteps: [
      {
        title: '1. External Call Passes Through Proxy',
        caption: 'Controller calls `orderService.placeOrder()` → hits Spring’s CGLIB Proxy → opens DB TX → runs method → commits!',
        badge: 'Works ✓',
        nodes: [
          { id: 'ctrl', label: 'Controller', sub: 'external caller', state: 'active' },
          { id: 'proxy', label: 'Spring Proxy', sub: 'BEGIN / COMMIT', state: 'ok' },
          { id: 'svc', label: 'OrderService', sub: 'real bean', state: 'ok' },
          { id: 'db', label: 'Postgres DB', sub: 'ACID TX ✓', state: 'ok' },
        ],
        activeEdge: ['ctrl', 'proxy'],
      },
      {
        title: '2. Internal `this.saveLog()` Bypasses Proxy!',
        caption: 'When `placeOrder()` calls `this.saveLog()` directly, it skips the proxy completely — `@Transactional(REQUIRES_NEW)` is **silently ignored**!',
        badge: 'Trap ✗',
        nodes: [
          { id: 'proxy', label: 'Spring Proxy', sub: 'SKIPPED ✗', state: 'warn' },
          { id: 'm1', label: 'placeOrder()', sub: 'calls this.saveLog()', state: 'active' },
          { id: 'm2', label: 'saveLog()', sub: 'NO new TX!', state: 'warn' },
          { id: 'fix', label: 'Fix', sub: 'extract separate bean', state: 'ok' },
        ],
        activeEdge: ['m1', 'm2'],
      },
      {
        title: '3. Checked Exception Does NOT Roll Back!',
        caption: 'By default, Spring only rolls back on unchecked `RuntimeException` & `Error`. A checked `IOException` commits partial writes unless you add `rollbackFor = Exception.class`!',
        badge: 'Rollback Rule',
        nodes: [
          { id: 'rt', label: 'RuntimeException', sub: 'ROLLBACK ✓', state: 'ok' },
          { id: 'chk', label: 'Checked Exception', sub: 'COMMITS by default ✗', state: 'warn' },
          { id: 'fix', label: 'rollbackFor', sub: '= Exception.class', state: 'ok' },
          { id: 'priv', label: 'private method', sub: 'also skipped ✗', state: 'warn' },
        ],
        activeEdge: ['chk', 'fix'],
      },
    ],
    deepDive: [
      {
        heading: 'Three Ways `@Transactional` Silently Fails',
        body: '1. **Self-invocation** (`this.foo()` inside the same bean).\n2. **`private` / `final` / `static` methods** (CGLIB subclass proxies cannot override them).\n3. **Swallowing the exception** in a `try/catch` without rethrowing (Spring thinks the method succeeded and commits!).',
      },
      {
        heading: 'How to Fix Self-Invocation Cleanly',
        body: 'Extract the inner transactional method into its **own Spring bean** (best practice) or use `TransactionTemplate` for explicit programmatic boundaries.',
      },
    ],
    traps: [
      'Never hold an open `@Transactional` while making a slow external HTTP call (Stripe/email) — you will exhaust your DB connection pool!',
      '`readOnly = true` is a performance hint (skips Hibernate dirty-checking), NOT a security lock.',
    ],
    whenToAvoid: 'Around pure CPU work, external REST calls, or Kafka publishes (use Transactional Outbox instead!).',
    code: {
      pseudocode: `// BAD: self-invocation bypasses Spring proxy!\nclass OrderService:\n  function create():\n    this.saveAudit() // @Transactional(REQUIRES_NEW) IGNORED!\n\n// GOOD: extract separate AuditService bean so call crosses the proxy\nclass OrderService(auditService):\n  @Transactional(rollbackFor = Exception.class)\n  function create():\n    auditService.saveAudit() // passes through proxy ✓`,
      java: `@Service\npublic class OrderService {\n    private final AuditService auditService;\n\n    @Transactional(rollbackFor = Exception.class)\n    public void placeOrder(Order order) {\n        orderRepo.save(order);\n        auditService.logOrder(order.getId()); // crosses proxy!\n    }\n}\n\n@Service\nclass AuditService {\n    @Transactional(propagation = Propagation.REQUIRES_NEW)\n    public void logOrder(Long orderId) { /* independent TX */ }\n}`,
      javascript: `// Conceptual equivalent using explicit transaction boundary (Prisma/pg)\nawait db.transaction(async (tx) => {\n  await tx.orders.create({ data: order });\n  // Keep external HTTP calls OUTSIDE this callback!\n});`,
      python: `# Django / SQLAlchemy equivalent: atomic context manager\nwith db.begin():\n    db.add(order)\n    # Exception automatically triggers ROLLBACK`,
      cpp: `// Explicit RAII transaction guard pattern\nstruct TxGuard { DB& db; bool committed = false;\n  ~TxGuard() { if (!committed) db.rollback(); }\n};`,
      go: `tx, err := db.BeginTx(ctx, nil)\ndefer tx.Rollback() // safe no-op after Commit\n// ... queries ...\nerr = tx.Commit()`,
    },
  },
];
