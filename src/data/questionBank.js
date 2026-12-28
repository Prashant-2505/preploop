/**
 * Curated realistic software engineering interview question bank (2025–2026 hiring patterns).
 * Used immediately in Demo/Fallback mode AND as grounded context/seed for Live AI judging
 * when no fresh question generation is requested.
 */

import { EXTRA_QUESTIONS } from './questionBankExtra.js';
import { SOURCE_EXPANSION_QUESTIONS } from './questionBankSources.js';

export const QUESTION_BANK = [
  // ================= DSA & PROBLEM SOLVING =================
  {
    id: 'dsa-lru-ttl',
    type: 'dsa',
    title: 'Thread-Safe LRU Cache with Per-Key TTL',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Amazon, Flipkart, Swiggy, Datadog style',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    tags: ['Hash Map', 'Doubly Linked List', 'Expiry', 'Concurrency'],
    prompt: `Design and implement an in-memory \`LRUCache\` with a fixed \`capacity\` that also supports optional per-key time-to-live (TTL).

Implement the following API:
- \`constructor(capacity)\`
- \`get(key, nowMs)\`: Return the value if the key exists and has **not expired** (\`expiresAt > nowMs\`), otherwise return \`-1\`. Accessing a live key marks it as most recently used.
- \`put(key, value, ttlMs, nowMs)\`: Insert or update the key with optional TTL in milliseconds (\`null\` or \`0\` means no expiration). If the cache exceeds \`capacity\`, first evict expired entries if feasible, otherwise evict the **least recently used** entry.

Target **O(1)** amortized time for both \`get\` and \`put\`. Explain how you would make it safe for concurrent readers/writers in production.`,
    constraints: [
      '1 ≤ capacity ≤ 10^5',
      'Up to 2 × 10^5 operations',
      'nowMs is monotonically non-decreasing in tests (discuss clock skew in follow-up)',
      'Handle zero/negative capacity or re-inserting an existing key cleanly',
    ],
    examples: [
      {
        input: 'cache = new LRUCache(2)\ncache.put("a", 1, 5000, 0)\ncache.put("b", 2, null, 100)\ncache.get("a", 200) -> 1\ncache.put("c", 3, null, 300) // evicts "b"\ncache.get("b", 400) -> -1\ncache.get("a", 5001) -> -1 // expired',
        output: '1, -1, -1',
      },
    ],
    hints: [
      'Combine a hash map (key -> doubly linked list node) with sentinel head/tail pointers so eviction and move-to-front are strictly O(1).',
      'To avoid O(N) scanning for expired keys on every put, use lazy expiry on get plus a min-heap or periodic background sweeper (explain the O(log N) vs amortized O(1) trade-off).',
    ],
    starterCode: {
      javascript: `class Node {\n  constructor(key, value, expiresAt = Infinity) {\n    this.key = key;\n    this.value = value;\n    this.expiresAt = expiresAt;\n    this.prev = null;\n    this.next = null;\n  }\n}\n\nclass LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n    // Initialize map & sentinel doubly linked list\n  }\n\n  get(key, nowMs = Date.now()) {\n    // TODO: check expiry & move to MRU\n  }\n\n  put(key, value, ttlMs = null, nowMs = Date.now()) {\n    // TODO: insert/update & evict\n  }\n}`,
      python: `import math\n\nclass Node:\n    def __init__(self, key=None, value=None, expires_at=math.inf):\n        self.key = key\n        self.value = value\n        self.expires_at = expires_at\n        self.prev = None\n        self.next = None\n\nclass LRUCache:\n    def __init__(self, capacity: int):\n        self.capacity = capacity\n        # Initialize map & sentinel nodes\n\n    def get(self, key, now_ms: int) -> int:\n        pass\n\n    def put(self, key, value, ttl_ms=None, now_ms: int = 0) -> None:\n        pass`,
      java: `class LRUCache {\n    public LRUCache(int capacity) {\n        // Initialize\n    }\n    public int get(String key, long nowMs) {\n        return -1;\n    }\n    public void put(String key, int value, Long ttlMs, long nowMs) {\n    }\n}`,
    },
    followUps: [
      'If a hot key expires under 50k RPS, how do you prevent a cache stampede (thundering herd)?',
      'Would you use a single global mutex, striped locks (sharded LRU), or read-write locks? How does read-heavy LRU mutation break naive RWLock assumptions?',
    ],
    referenceApproach: `1. Maintain a HashMap<Key, Node> + Doubly Linked List with dummy head (MRU) and tail (LRU).\n2. On get(key, nowMs): if missing, return -1. If node.expiresAt <= nowMs, unlink + delete from map + return -1. Else move node to head and return value.\n3. On put(key, value, ttlMs, nowMs): if existing, update value/expiry and move to head. Otherwise insert new node at head; if size > capacity, sample/check tail or maintain a min-heap / timer wheel for proactive TTL eviction, else evict tail.\n4. Complexity: O(1) time without min-heap (lazy expiry), O(capacity) space; with min-heap O(log N) on put/evict.\n5. Concurrency: Sharded cache segments (e.g., 16/64 shards hashed by key) drastically reduce lock contention; acknowledge get() mutates list pointers so RWLock alone needs deferred promotion or striped mutexes.`,
    expectedKeywords: ['hashmap', 'doubly linked', 'sentinel', 'o(1)', 'ttl', 'evict', 'lazy', 'heap', 'lock', 'shard', 'stampede', 'mutex', 'head', 'tail'],
  },
  {
    id: 'dsa-merge-k-intervals',
    type: 'dsa',
    title: 'Meeting Rooms & Overlapping Slot Allocation',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    companyStyles: ['faang', 'indian_product'],
    companiesHint: 'Google, Meta, Microsoft, PhonePe style',
    domains: ['sde', 'backend', 'fullstack', 'frontend'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['Intervals', 'Sorting', 'Min-Heap', 'Greedy'],
    prompt: `Given an array of meeting intervals \`intervals[i] = [start, end]\`, solve two parts:

1. Return the **minimum number of conference rooms** required so all meetings can run without conflict.
2. Extend your solution to **return the actual room assignment** (which room index \`0..k-1\` gets each meeting) and handle a follow-up requirement where meetings have an optional **room cleanup buffer** of \`B\` minutes after \`end\`.

State the time and space complexity clearly and trace one tricky edge case (back-to-back meetings like \`[0, 30]\` and \`[30, 60]\`).`,
    constraints: [
      '0 ≤ intervals.length ≤ 10^5',
      '0 ≤ start < end ≤ 10^9',
      'Back-to-back meetings [a, b] and [b, c] do NOT conflict when buffer B = 0',
      'Empty input must return 0 rooms and empty assignments',
    ],
    examples: [
      {
        input: 'intervals = [[0, 30], [5, 10], [15, 20]], B = 0',
        output: 'rooms = 2, assignments = [0, 1, 1]',
      },
      {
        input: 'intervals = [[0, 10], [10, 20]], B = 5',
        output: 'rooms = 2 (cleanup buffer makes room 0 free at 15)',
      },
    ],
    hints: [
      'Sort meetings by start time. Keep a min-heap ordered by effective end time (end + buffer).',
      'When the earliest-freeing room has freeAt <= currentStart, pop and reuse that room index; otherwise allocate a new room index.',
    ],
    starterCode: {
      javascript: `function allocateRooms(intervals, buffer = 0) {\n  if (!intervals.length) return { rooms: 0, assignments: [] };\n  // Preserve original indices before sorting\n  // Use a min-heap of [freeAt, roomId]\n}`,
      python: `import heapq\n\ndef allocate_rooms(intervals: list[list[int]], buffer: int = 0):\n    if not intervals:\n        return 0, []\n    # Preserve original indices, sort by start time\n    pass`,
      java: `class Solution {\n    public int[] allocateRooms(int[][] intervals, int buffer) {\n        // Use PriorityQueue<long[]> of {freeAt, roomId}\n        return new int[0];\n    }\n}`,
    },
    followUps: [
      'What if we want to minimize the *total* idle gap across rooms or prioritize VIP rooms with larger capacity?',
      'If intervals arrive as a real-time stream where you cannot pre-sort globally, how does your approach change?',
    ],
    referenceApproach: `1. Store (start, end, originalIndex) and sort by start time ascending (tie-break by end).\n2. Maintain a min-heap of (freeAt, roomId). For each meeting:\n   - If heap is non-empty and heap.top().freeAt <= start: pop and reuse roomId.\n   - Else: allocate roomId = nextRoomId++.\n   - Push (end + buffer, roomId) and record assignments[originalIndex] = roomId.\n3. Time: O(N log N) for sort + heap ops. Space: O(N).\n4. Note: Sweep-line with +1/-1 events gives room count easily, but min-heap is cleaner for concrete room ID assignment and buffer extensions.`,
    expectedKeywords: ['sort', 'heap', 'priority queue', 'o(n log n)', 'buffer', 'original index', 'sweep line', 'back-to-back', 'reuse', 'o(n)'],
  },
  {
    id: 'dsa-task-scheduler-dag',
    type: 'dsa',
    title: 'Parallel Build Task Scheduler with Dependency DAG & Cycles',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Google, Uber India, Atlassian, Stripe style',
    domains: ['sde', 'backend', 'devops', 'fullstack', 'ml'],
    roles: ['entry', 'sde1', 'sde2', 'sde3'],
    tags: ['Topological Sort', 'DAG', 'Graph', 'Kahn BFS'],
    prompt: `A CI/CD build system has \`N\` tasks with durations \`duration[i]\` and directed dependencies \`[u, v]\` meaning task \`u\` **must finish before** task \`v\` starts.

Assuming **unlimited parallel workers**, write a function that returns:
1. The **minimum total time** to complete all tasks.
2. Any **valid execution order** (topological order).
3. If a **circular dependency** exists, detect it and return the cycle (or throw a clear error indicating cyclic dependency).

Also briefly explain how you would adapt this if you only had **\`W\` parallel workers** instead of unlimited workers.`,
    constraints: [
      '1 ≤ N ≤ 10^5',
      '0 ≤ edges.length ≤ 2 × 10^5',
      '1 ≤ duration[i] ≤ 10^4',
      'Disconnected components and duplicate edges must be handled safely',
    ],
    examples: [
      {
        input: 'durations = [3, 2, 5, 4], edges = [[0, 2], [1, 2], [2, 3]]',
        output: 'minTime = 12 (max(3, 2) + 5 + 4), validOrder = [0, 1, 2, 3]',
      },
      {
        input: 'durations = [2, 2], edges = [[0, 1], [1, 0]]',
        output: 'Cycle detected error',
      },
    ],
    hints: [
      'Run Kahn’s BFS topological sort tracking indegree[] and finishTime[v] = max(finishTime[v], finishTime[u] + duration[v]).',
      'If processedCount < N, a cycle exists. Deduplicate edges with a Set if needed so indegree counts stay exact.',
    ],
    starterCode: {
      javascript: `function scheduleBuild(durations, edges) {\n  const n = durations.length;\n  const adj = Array.from({ length: n }, () => []);\n  const indegree = new Array(n).fill(0);\n  // TODO: deduplicate edges, Kahn BFS, compute earliest finish times\n}`,
      python: `from collections import deque\n\ndef schedule_build(durations: list[int], edges: list[list[int]]):\n    n = len(durations)\n    # TODO: deduplicate edges, Kahn's algorithm + longest path DP\n    pass`,
    },
    followUps: [
      'With at most W workers, is greedy "pick shortest/longest ready task" always optimal? What heuristic is used in real CI schedulers?',
      'Which nodes lie on the critical path? How would you return all tasks whose delay increases total build time?',
    ],
    referenceApproach: `1. Deduplicate edges using a Set or per-node Set before building adj[] and indegree[].\n2. Initialize queue with all nodes having indegree 0, setting earliestFinish[i] = durations[i].\n3. Pop u, append to order; for each neighbor v: earliestFinish[v] = max(earliestFinish[v], earliestFinish[u] + durations[v]), decrement indegree[v], enqueue when 0.\n4. If order.length < n, a cycle exists (find exact cycle via DFS 3-color marking).\n5. Answer = max(earliestFinish). Time: O(V + E), Space: O(V + E).\n6. Fixed W workers is NP-hard (makespan scheduling); practical heuristic uses Critical Path / Longest Remaining Path priority queue.`,
    expectedKeywords: ['topological', 'kahn', 'indegree', 'bfs', 'cycle', 'o(v + e)', 'dp', 'critical path', 'duplicate', 'worker'],
  },
  {
    id: 'dsa-frontend-debounce-promise',
    type: 'dsa',
    title: 'Rate-Limited Async Task Runner with Cancellation & Retries',
    difficulty: 'Medium',
    recency: '2026 Pattern',
    companyStyles: ['startup', 'faang', 'indian_product'],
    companiesHint: 'Stripe, Vercel, Atlassian, Airbnb style',
    domains: ['frontend', 'fullstack', 'sde', 'backend'],
    roles: ['entry', 'sde1', 'sde2', 'sde3'],
    tags: ['Async', 'Concurrency Limit', 'Promises', 'Retry'],
    prompt: `Implement \`runWithLimit(tasks, limit, options)\` where \`tasks\` is an array of lazy async functions \`() => Promise<T>\` and at most \`limit\` tasks may run concurrently.

Requirements:
- Preserve the **exact result ordering** matching the input \`tasks\` array (like \`Promise.all\`).
- Support \`options.retries\` (retry failed tasks with exponential backoff) and \`options.signal\` (\`AbortSignal\`) to cancel queued tasks.
- Avoid starting a new task once aborted, and handle one failing task cleanly via \`results[i] = { status: 'fulfilled' | 'rejected', value | reason }\` (settled semantics) OR fail-fast toggle.`,
    constraints: [
      '1 ≤ limit ≤ tasks.length (handle limit > tasks.length and tasks = [])',
      'Must never exceed `limit` simultaneous active promises',
      'No busy-wait polling loops',
    ],
    examples: [
      {
        input: 'tasks = [t0(300ms), t1(100ms), t2(100ms)], limit = 2',
        output: 't0 & t1 start at t=0; t2 starts at t=100ms when t1 finishes; output order is [r0, r1, r2]',
      },
    ],
    hints: [
      'Spawn min(limit, tasks.length) async worker loops that pull nextIndex++ synchronously before awaiting.',
      'Wrap individual task execution in a retry helper checking signal.aborted before each retry and sleep.',
    ],
    starterCode: {
      javascript: `async function runWithLimit(tasks, limit, options = {}) {\n  const { retries = 0, baseDelayMs = 100, signal } = options;\n  const results = new Array(tasks.length);\n  let nextIndex = 0;\n\n  async function worker() {\n    // TODO: pull task index atomically and execute with retry + abort\n  }\n\n  // Launch workers\n}`,
      typescript: `type TaskResult<T> =\n  | { status: 'fulfilled'; value: T }\n  | { status: 'rejected'; reason: unknown };\n\nexport async function runWithLimit<T>(\n  tasks: Array<() => Promise<T>>,\n  limit: number,\n  options?: { retries?: number; baseDelayMs?: number; signal?: AbortSignal }\n): Promise<TaskResult<T>[]> {\n  // TODO\n  return [];\n}`,
    },
    followUps: [
      'How would you add a jittered backoff to avoid synchronized retry storms across thousands of clients?',
      'What happens if a user passes an already-aborted AbortSignal or a task hangs forever without timeout?',
    ],
    referenceApproach: `1. Edge cases: if tasks.length === 0 return []; validate limit >= 1.\n2. Maintain nextIndex = 0 and results = new Array(tasks.length). Launch Math.min(limit, tasks.length) worker promises.\n3. In worker(), loop while nextIndex < tasks.length and !signal?.aborted. Capture const idx = nextIndex++ synchronously before any await.\n4. Execute task with exponential backoff retry (delay = baseDelay * 2**attempt + jitter) and respect AbortSignal via listener.\n5. Record fulfilled/rejected at results[idx]. Await Promise.all(workers). Mark unstarted aborted tasks clearly.`,
    expectedKeywords: ['worker', 'nextindex', 'abort', 'signal', 'backoff', 'jitter', 'order', 'settled', 'promise.all', 'concurrency'],
  },
  {
    id: 'dsa-ml-topk-cosine',
    type: 'dsa',
    title: 'Streaming Top-K Cosine Similarity Search',
    difficulty: 'Medium',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'OpenAI, Google, Amazon, Flipkart Search style',
    domains: ['ml', 'backend', 'sde'],
    roles: ['entry', 'sde1', 'sde2', 'sde3'],
    tags: ['Vectors', 'Min-Heap', 'Cosine Similarity', 'Numerical Stability'],
    prompt: `You are building a lightweight semantic search reranker. Given a query embedding vector \`q\` of dimension \`D\`, a stream of \`N\` document embeddings \`(docId, vec)\`, and an integer \`K\`, return the **top K document IDs** sorted by descending cosine similarity.

Requirements:
- Optimize memory so you do **not** store all \`N\` documents in memory.
- Handle edge cases: zero-norm vectors, NaN/Inf values, \`K > N\`, and dimension mismatches.
- Explain how pre-normalizing vectors changes runtime and how you would scale beyond 10M vectors (ANN / HNSW / IVF).`,
    constraints: [
      'D up to 1536, N up to 10^6 in streaming fashion',
      '1 ≤ K ≤ 1000',
      'Memory complexity must be O(K + D)',
    ],
    examples: [
      {
        input: 'q = [1, 0], docs = [(d1, [0.9, 0.1]), (d2, [0, 1]), (d3, [1, 0])], K = 2',
        output: '["d3", "d1"]',
      },
    ],
    hints: [
      'Keep a size-K min-heap keyed by similarity score so memory stays O(K).',
      'Precompute ||q|| once outside the loop; skip/guard zero-norm vectors.',
    ],
    starterCode: {
      python: `import heapq, math\n\ndef top_k_cosine(query: list[float], docs_stream, k: int):\n    # Compute query norm once, guard zero vector\n    # Maintain size-k min-heap of (score, doc_id)\n    pass`,
      javascript: `function topKCosine(query, docsStream, k) {\n  // Precompute ||query|| and maintain size-k min-heap\n}`,
    },
    followUps: [
      'How do float16 / int8 scalar quantization and product quantization impact recall vs. memory at 50M vectors?',
      'In HNSW, what do M and efSearch tune?',
    ],
    referenceApproach: `1. Precompute query norm once; if 0 or non-finite, return [].\n2. Stream each (docId, vec): validate length === D, compute dot(q, vec) and ||vec|| (skip if 0/NaN).\n3. Maintain min-heap of size K holding (score, docId); push if len < K else if score > heap[0][0] replace.\n4. Sort final K elements descending. Time: O(N * D + N log K), Space: O(K).\n5. With L2-normalized vectors, cosine simplifies to dot product. At 10M+ scale use ANN (HNSW or IVF-PQ) with SIMD/GPU batching.`,
    expectedKeywords: ['min-heap', 'norm', 'zero', 'o(k)', 'o(n', 'normalize', 'dot product', 'hnsw', 'ivf', 'quantization', 'ann'],
  },

  // ================= PRACTICAL CODING & DEBUGGING =================
  {
    id: 'prac-rate-limiter',
    type: 'practical_coding',
    title: 'Implement a Production Rate Limiter Middleware (Token Bucket)',
    difficulty: 'Medium',
    recency: '2026 Pattern',
    companyStyles: ['startup', 'indian_product', 'faang'],
    companiesHint: 'Stripe, Cloudflare, Razorpay, Datadog style',
    domains: ['backend', 'fullstack', 'sde', 'devops'],
    roles: ['entry', 'sde1', 'sde2', 'sde3'],
    tags: ['Middleware', 'Token Bucket', 'Headers', 'Distributed'],
    prompt: `Build a per-API-key rate limiter middleware using the **Token Bucket** algorithm.

Your implementation must:
1. Allow configuring \`capacity\` (burst limit) and \`refillRatePerSec\`.
2. Return \`{ allowed: boolean, remaining: number, retryAfterSec: number }\` and attach standard headers (\`X-RateLimit-Remaining\`, \`Retry-After\`).
3. Evict inactive keys so memory cannot grow unboundedly.
4. Explain the exact **Redis + Lua** change required when running across 20 stateless API pods so checks are atomic without race conditions.`,
    constraints: [
      'No per-second setInterval refill loop (compute tokens lazily from elapsed time)',
      'Handle fractional token accumulation accurately',
      'Return consistent integer Retry-After seconds',
    ],
    examples: [
      {
        input: 'capacity = 5, refillRatePerSec = 1\n6 rapid requests at t=0.0s',
        output: 'First 5 allowed (remaining 4..0); 6th rejected with retryAfterSec = 1',
      },
    ],
    hints: [
      'On each check: elapsed = max(0, now - entry.lastRefill); tokens = min(capacity, entry.tokens + elapsed * refillRate).',
      'Use a single Redis Lua script or atomic hash update so GET + COMPUTE + SET executes without TOCTOU races.',
    ],
    starterCode: {
      javascript: `class TokenBucketLimiter {\n  constructor({ capacity, refillRatePerSec, idleTtlMs = 60000 }) {\n    this.capacity = capacity;\n    this.refillRate = refillRatePerSec;\n    this.idleTtlMs = idleTtlMs;\n    this.buckets = new Map();\n  }\n\n  check(key, nowMs = Date.now()) {\n    // TODO: lazy refill, consume 1 token, return headers payload\n  }\n}`,
      python: `import time, math\n\nclass TokenBucketLimiter:\n    def __init__(self, capacity: int, refill_rate_per_sec: float):\n        self.capacity = capacity\n        self.refill_rate = refill_rate_per_sec\n        self.buckets = {}\n\n    def check(self, key: str, now_s: float | None = None) -> dict:\n        pass`,
    },
    followUps: [
      'What happens if Redis goes down — should your gateway fail-open or fail-closed? Differentiate auth endpoints vs. read APIs.',
      'Compare Token Bucket vs. Sliding Window Log vs. Sliding Window Counter for burst fairness and memory.',
    ],
    referenceApproach: `1. Store { tokens, lastRefillMs } per key in a Map (or LRU). On check(key, nowMs):\n   - Lazily compute elapsedSec = Math.max(0, (nowMs - lastRefillMs) / 1000).\n   - tokens = Math.min(capacity, tokens + elapsedSec * refillRate).\n   - If tokens >= 1: decrement, update lastRefillMs, allow = true.\n   - Else: allow = false, retryAfterSec = Math.ceil((1 - tokens) / refillRate).\n2. Clean stale buckets lazily or via periodic sweep using idleTtlMs (or Redis EXPIRE).\n3. Distributed: run a single atomic Redis Lua script executing TIME/HMGET/refill/HMSET/EXPIRE to eliminate race conditions.`,
    expectedKeywords: ['lazy', 'refill', 'redis', 'lua', 'atomic', 'retry-after', 'race', 'fail-open', 'fail-closed', 'sliding window', 'evict', 'ttl'],
  },
  {
    id: 'prac-react-typeahead',
    type: 'practical_coding',
    title: 'Debug & Refactor a Race-Condition-Free Search Typeahead Hook',
    difficulty: 'Medium',
    recency: '2026 Pattern',
    companyStyles: ['startup', 'faang', 'indian_product'],
    companiesHint: 'Linear, Airbnb, Swiggy, Meta Frontend style',
    domains: ['frontend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['React', 'Race Conditions', 'AbortController', 'Debounce', 'A11y'],
    prompt: `A production search box exhibits three bugs:
1. Typing \`"rea"\` → \`"react"\` sometimes displays **stale results for \`"rea"\`** if that network call resolves slower.
2. Users hammering Backspace trigger unnecessary duplicate API requests and cause **UI flicker**.
3. Screen readers and keyboard users cannot navigate results with \`ArrowDown\` / \`ArrowUp\` / \`Enter\` / \`Escape\`.

Write a clean \`useTypeahead(query, fetchFn, options)\` hook (plus brief ARIA wiring notes) that eliminates race conditions, debounces properly, caches recent queries, and cancels in-flight requests cleanly.`,
    constraints: [
      'Handle component unmount without setting state on stale requests',
      'Ignore AbortError instead of showing an error banner',
      'Minimum query length & in-memory cache (TTL or bounded LRU)',
    ],
    examples: [
      {
        input: 't=0ms query="rea" (resolves at 600ms)\nt=120ms query="react" (resolves at 250ms)',
        output: '"react" wins and stays rendered; "rea" request is aborted and ignored',
      },
    ],
    hints: [
      'Combine AbortController in useEffect cleanup with a monotonic requestId ref as defense-in-depth.',
      'Check cache before firing a debounced fetch; wire role="combobox", aria-expanded, and aria-activedescendant.',
    ],
    starterCode: {
      javascript: `import { useEffect, useRef, useState } from 'react';\n\nexport function useTypeahead(query, fetchFn, { delayMs = 220, minLen = 2 } = {}) {\n  const [state, setState] = useState({ items: [], loading: false, error: null });\n  const cacheRef = useRef(new Map());\n\n  useEffect(() => {\n    // TODO: minLen guard, cache hit, debounce timer, AbortController cleanup\n  }, [query, fetchFn, delayMs, minLen]);\n\n  return state;\n}`,
    },
    followUps: [
      'Why is AbortController alone sometimes not enough if fetchFn uses a cached Promise or custom transport?',
      'How would you support IME composition (e.g., Japanese/Hindi input) without firing mid-composition queries?',
    ],
    referenceApproach: `1. Normalize query (trim/lowercase). If len < minLen reset state and skip fetch.\n2. Check bounded cacheRef first (return immediately if fresh).\n3. Debounce with setTimeout(delayMs); inside timer create AbortController and increment requestIdRef.\n4. Only update state if !controller.signal.aborted && id === requestIdRef.current.\n5. Catch errors ignoring err.name === 'AbortError'. Cleanup clears timer and calls controller.abort().\n6. A11y: role="combobox", aria-controls, aria-expanded, aria-activedescendant pointing to active option id, role="listbox"/"option", Arrow/Enter/Escape handlers.`,
    expectedKeywords: ['abortcontroller', 'aborterror', 'debounce', 'cleanup', 'cache', 'requestid', 'stale', 'combobox', 'aria-activedescendant', 'race'],
  },
  {
    id: 'prac-sql-webhook-idempotency',
    type: 'practical_coding',
    title: 'Idempotent Payment Webhook Processor & SQL Reconciliation',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['startup', 'indian_product'],
    companiesHint: 'Stripe, Razorpay, PhonePe, CRED style',
    domains: ['backend', 'fullstack', 'sde'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['Idempotency', 'Transactions', 'Webhooks', 'SQL', 'Security'],
    prompt: `A payment gateway retries webhooks with **at-least-once delivery**, so your \`POST /webhooks/payments\` endpoint frequently receives duplicate events and out-of-order status transitions (e.g., \`payment.captured\` arriving *before* \`payment.authorized\`).

Write the **handler pseudocode/implementation** and **PostgreSQL schema** that guarantees:
1. Webhook signature verification (HMAC + timing-safe compare + replay window).
2. Strict **idempotency** so a payment is credited **exactly once** even under concurrent duplicate retries.
3. Monotonic state machine handling out-of-order events safely.
4. Fast HTTP 200 ACK with reliable async downstream fulfillment (Transactional Outbox).`,
    constraints: [
      'Two identical webhook requests may hit two different server instances at the exact same millisecond',
      'Must never silently drop a failed downstream fulfillment job',
    ],
    examples: [
      {
        input: 'Duplicate event evt_901 arrives simultaneously on Pod A and Pod B',
        output: 'Only 1 ledger credit row & 1 outbox row committed; both pods return 200 OK',
      },
    ],
    hints: [
      'Use a UNIQUE constraint on (provider, event_id) inside the same DB transaction as your ledger update.',
      'Use INSERT ... ON CONFLICT DO NOTHING or SELECT ... FOR UPDATE on the payment row, and validate allowed state transitions.',
    ],
    starterCode: {
      sql: `-- Define tables: processed_events, payments, ledger_entries, outbox_events\nCREATE TABLE processed_events (\n  provider TEXT NOT NULL,\n  event_id TEXT NOT NULL,\n  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),\n  PRIMARY KEY (provider, event_id)\n);\n\n-- Add payments, ledger_entries, outbox_events with safe constraints`,
      javascript: `async function handlePaymentWebhook(rawBody, signatureHeader, db) {\n  // 1. Verify HMAC signature with timingSafeEqual & timestamp tolerance\n  // 2. Single DB transaction: insert event_id, lock payment, guard state transition, write ledger + outbox\n  // 3. Return 200 OK (including for duplicates)\n}`,
    },
    followUps: [
      'Why must you verify the HMAC against the raw request bytes rather than JSON.stringify(req.body)?',
      'What is the difference between a dead-letter queue (DLQ) strategy for poison messages vs. transient downstream 5xx failures?',
    ],
    referenceApproach: `1. Verify HMAC on raw body using crypto.timingSafeEqual + reject stale timestamps (replay attack protection).\n2. Open DB transaction: INSERT INTO processed_events(provider, event_id) ON CONFLICT DO NOTHING RETURNING event_id. If no row returned, commit & return 200 (already processed).\n3. Lock payment row SELECT ... FOR UPDATE; enforce monotonic transition order (e.g., created -> authorized -> captured -> refunded); ignore older out-of-order states while still storing audit event.\n4. Insert double-entry ledger row and outbox_events row in the SAME transaction.\n5. Background worker relays outbox events to Kafka/SQS with idempotent consumers.`,
    expectedKeywords: ['unique', 'on conflict', 'transaction', 'hmac', 'timingsafeequal', 'raw body', 'outbox', 'for update', 'state machine', 'ledger', '200'],
  },

  // ================= MACHINE CODING & LLD =================
  {
    id: 'lld-splitwise',
    type: 'lld',
    title: 'Machine Coding: Expense Sharing System (Splitwise-Style)',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['indian_product', 'startup', 'faang'],
    companiesHint: 'Flipkart, Swiggy, PhonePe, CRED, Atlassian India style',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    tags: ['OOP', 'Strategy Pattern', 'Precision Math', 'Settlement'],
    prompt: `Design and write the core **Low-Level Design (class structure + working logic)** for an expense-sharing backend (like Splitwise).

Functional requirements:
1. Users can create groups and add expenses paid by one (or multiple) users.
2. Support **3 split types** cleanly extensible for future types: \`EQUAL\`, \`EXACT\`, \`PERCENT\`.
3. Handle **rounding / paisa-cent drift** (e.g. ₹100 split equally among 3 users must sum to exactly ₹100.00!).
4. Show net balance for a user or group, AND implement **Simplify Debts** to minimize the number of settlement transactions.

Demonstrate clean separation of concerns, input validation, and design patterns.`,
    constraints: [
      'Avoid floating-point arithmetic bugs (use integer minor units / paise / cents)',
      'PERCENT shares must sum strictly to 100%',
      'Adding a new split strategy (e.g., SHARES) must not modify core ExpenseService logic (OCP)',
    ],
    examples: [
      {
        input: 'Expense ₹100 paid by U1, EQUAL split among [U1, U2, U3]',
        output: 'Shares: [3334, 3333, 3333] paise (exact sum = 10000); U2 owes U1 ₹33.33, U3 owes U1 ₹33.33',
      },
    ],
    hints: [
      'Use a SplitStrategy interface + factory so EqualSplitStrategy, ExactSplitStrategy, and PercentSplitStrategy are interchangeable.',
      'For Simplify Debts, compute net balance per user and greedily match largest debtor with largest creditor (max-heaps) — note optimal minimum transactions is NP-hard (subset sum).',
    ],
    starterCode: {
      javascript: `// Represent all money in integer minor units (e.g. paise / cents)\nclass SplitStrategy {\n  computeAndValidate(totalMinor, participants, metadata) {\n    throw new Error('Implement');\n  }\n}\n\nclass ExpenseService {\n  constructor(strategies) {\n    this.strategies = strategies;\n    this.balances = new Map(); // groupId -> Map<userId, netMinor>\n  }\n  addExpense(groupId, payerId, totalMinor, splitType, participants, metadata) {}\n  simplifyDebts(groupId) {}\n}`,
      java: `interface SplitStrategy {\n    List<Split> compute(long totalMinor, List<String> users, Map<String, Object> meta);\n}\n\nclass ExpenseService {\n    // Use BigDecimal or long minor units (paise/cents)\n}`,
    },
    followUps: [
      'If U1 pays ₹500 and U2 pays ₹200 for the same bill, how does your model support multiple payers cleanly?',
      'How would you guarantee concurrent expense additions in a large group do not corrupt cached balances?',
    ],
    referenceApproach: `1. Entities: User, Group, Expense, Split, Settlement, LedgerEntry (all amounts stored as integer minor units / paise).\n2. Patterns: Strategy Pattern for SplitStrategy (Equal, Exact, Percent, Shares) + Factory lookup; Service + Repository layers.\n3. Rounding: integer division base = total / n, remainder = total % n distributed +1 to first remainder users (deterministic order).\n4. Balances: maintain per-group net map (positive = creditor, negative = debtor) so sum(net) == 0 invariant holds.\n5. Simplify Debts: greedy max-creditor/max-debtor heaps yield <= N-1 transactions in O(N log N); mention NP-hard optimal subset-sum caveat.`,
    expectedKeywords: ['strategy', 'minor', 'paise', 'cent', 'rounding', 'remainder', 'simplify', 'heap', 'net balance', 'ocp', 'factory', 'immutable', 'invariant'],
  },
  {
    id: 'lld-parking-lot',
    type: 'lld',
    title: 'Machine Coding: Multi-Floor Smart Parking Lot',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    companyStyles: ['indian_product', 'faang'],
    companiesHint: 'Flipkart, Amazon, Zomato, Microsoft style',
    domains: ['sde', 'backend'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['OOP', 'Concurrency', 'Strategy Pattern', 'State'],
    prompt: `Design and code the core classes for a **Multi-Floor Parking Lot** supporting multiple entry/exit gates, vehicle types (\`BIKE\`, \`CAR\`, \`TRUCK\`, \`EV_CAR\`), and dynamic spot allocation + fee calculation.

Requirements:
- Allocate the **nearest available compatible spot** to the entry gate (e.g., \`BIKE\` can fit in \`SMALL\`, \`EV_CAR\` prefers \`EV_CHARGING\`).
- Issue a \`Ticket\` on entry; compute fee on exit using an extensible **PricingStrategy** (hourly + peak multiplier + EV charging).
- Prevent **double-booking** the same spot when two vehicles enter simultaneously at Gate 1 and Gate 2.`,
    constraints: [
      'Spot allocation must be thread-safe / atomic',
      'Cleanly reject entry when lot is full without partial state mutation',
    ],
    examples: [
      {
        input: 'park(CAR, gate=1) -> Ticket(spot=F1-C02), exit(ticket, duration=2h15m)',
        output: 'Fee billed for 3 hours (ceiling) & spot F1-C02 marked free atomically',
      },
    ],
    hints: [
      'Separate SpotAllocationStrategy, PricingStrategy, and PaymentProcessor behind interfaces.',
      'Use per-spot atomic CAS / synchronized lock or priority queues keyed by distance per gate.',
    ],
    starterCode: {
      javascript: `class ParkingLotService {\n  constructor(floors, allocationStrategy, pricingStrategy) {\n    this.floors = floors;\n    this.allocationStrategy = allocationStrategy;\n    this.pricingStrategy = pricingStrategy;\n    this.activeTickets = new Map();\n  }\n  enter(vehicle, gateId, nowMs) {}\n  exit(ticketId, nowMs) {}\n}`,
      python: `from abc import ABC, abstractmethod\n\nclass AllocationStrategy(ABC):\n    @abstractmethod\n    def find_spot(self, vehicle, gate_id: str): pass\n\nclass PricingStrategy(ABC):\n    @abstractmethod\n    def calculate_fee(self, ticket, exit_time_ms: int) -> int: pass`,
    },
    followUps: [
      'How would you support display boards showing live free spot counts per floor without locking the whole lot?',
      'What happens when a ticket is lost or payment fails at the exit barrier?',
    ],
    referenceApproach: `1. Core models: Vehicle(plate, type), ParkingSpot(id, floor, size, status, gateDistances), ParkingFloor, Gate, Ticket(id, spotId, entryTime, status), Payment.\n2. Strategies: AllocationStrategy (NearestGateMinHeap, BestFitSmallestSpot) and PricingStrategy (Hourly, Flat, Surge, EVAddon).\n3. Concurrency: Atomic reservation (mutex per floor/spot-type bucket or DB conditional UPDATE WHERE status='FREE').\n4. Observability: Observer pattern notifies floor DisplayBoards on state change using atomic counters.`,
    expectedKeywords: ['strategy', 'atomic', 'lock', 'ticket', 'observer', 'display', 'pricing', 'allocation', 'compatible', 'vehicle', 'enum'],
  },
  {
    id: 'lld-ui-kanban',
    type: 'lld',
    title: 'Frontend Machine Coding: Accessible Drag-and-Drop Kanban Board',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['indian_product', 'startup', 'faang'],
    companiesHint: 'Atlassian, Linear, Flipkart UI, Notion style',
    domains: ['frontend', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['State Normalization', 'Optimistic UI', 'A11y', 'Ordering'],
    prompt: `Design the **state architecture, core reducer/API layer, and component breakdown** for a collaborative Kanban board (think Linear / Jira) supporting 5 columns and **2,000+ cards**.

Cover:
1. Normalized state shape avoiding deeply nested re-renders.
2. **Fractional indexing** (lexicographic rank) so moving a card updates **1 row** on the server instead of re-indexing an entire column.
3. Optimistic UI drag-and-drop with rollback on API failure.
4. Keyboard accessibility (move cards across columns without a mouse) and list virtualization.`,
    constraints: [
      'Dragging 1 card must NOT re-render all 2,000 cards',
      'Offline/failed PATCH must cleanly roll back to prior server state',
    ],
    examples: [
      {
        input: 'Move card C42 between C10 (rank="a") and C11 (rank="c")',
        output: 'C42 receives rank="b"; single PATCH /cards/C42 { columnId, rank: "b" }',
      },
    ],
    hints: [
      'Store entitiesById + columnOrder + column.cardIds (or sorted by fractional rank).',
      'Wrap Card components with React.memo and select only cardId data via granular selectors.',
    ],
    starterCode: {
      javascript: `// Normalized board store shape + optimistic moveCard reducer\nconst initialState = {\n  columns: { /* id -> { id, title, cardIds: [] } */ },\n  cards: { /* id -> { id, title, rank, columnId } */ },\n  columnOrder: [],\n};\n\nfunction moveCardOptimistic(state, { cardId, toColumnId, newRank }) {\n  // TODO: return immutable updated state + rollback snapshot\n}`,
    },
    followUps: [
      'What happens when fractional rank strings get too long after 100 consecutive insertions in the same gap?',
      'How do you handle two teammates moving the same card simultaneously over WebSockets?',
    ],
    referenceApproach: `1. Normalized state: cardsById, columnsById (with sorted cardIds), columnOrder. Only dragged card & source/target columns re-render.\n2. Fractional indexing (e.g., LexoRank / midpoint string) yields O(1) DB write per reorder; periodic background rebalance handles long rank strings.\n3. Optimistic updates capture inverse patch / snapshot; on 4xx/5xx revert and surface toast notification.\n4. Virtualize large columns (windowing), keep pointer drag + keyboard Space/Arrow move mode + ARIA live announcements for screen readers.\n5. Collaboration: vector clock / version number per card for optimistic concurrency conflict resolution.`,
    expectedKeywords: ['normaliz', 'fractional', 'lexorank', 'optimistic', 'rollback', 'memo', 'virtual', 'keyboard', 'aria', 'websocket', 'conflict'],
  },

  // ================= SYSTEM DESIGN (HLD) =================
  {
    id: 'hld-notification-system',
    type: 'system_design',
    title: 'Design a Multi-Channel Real-Time Notification Platform',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Amazon, Swiggy, Zomato, Uber, Slack style',
    domains: ['backend', 'sde', 'fullstack', 'devops'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['Kafka', 'Fan-out', 'Rate Limiting', 'Idempotency', 'Retries'],
    prompt: `Design a multi-channel notification platform delivering **Push (FCM/APNs), SMS, Email, and WhatsApp** notifications for **50M daily active users** (~1B notifications/day, with 10x spikes during flash sales or cricket finals).

Cover:
1. Functional & non-functional requirements + back-of-the-envelope QPS / storage estimates.
2. High-level architecture (API, Priority Queues, Channel Workers, Provider Adapters, Template & User Preferences Service).
3. **Deduplication / idempotency**, per-user frequency capping, **priority isolation** (OTP must never wait behind marketing blasts!), and retry + DLQ strategy.
4. Data model, observability, and graceful degradation when an external SMS/Push vendor degrades.`,
    constraints: [
      'P99 latency < 2s for Critical/OTP notifications',
      'At-least-once delivery with client-side/provider-side deduplication',
      'Support user opt-out, quiet hours, and multi-language templates',
    ],
    examples: [
      {
        input: 'Average = 1B / 86400 ≈ 11.5k notif/sec; 10x spike ≈ 115k notif/sec',
        output: 'Separate Kafka topics for P0 (OTP/Security), P1 (Order updates), and P2 (Promotions)',
      },
    ],
    hints: [
      'Isolate priority lanes physically (separate topics + worker pools) so marketing campaigns never starve OTPs.',
      'Use a provider circuit breaker + dynamic failover (e.g., Twilio -> secondary SMS vendor) driven by delivery webhook telemetry.',
    ],
    starterCode: {
      pseudocode: `// Sketch your ASCII Architecture & Core Tables here:\n// Producer -> Notification API -> [Idempotency + Prefs] -> Kafka(P0/P1/P2)\n//   -> Channel Workers (Push / SMS / Email) -> Vendor Adapters\n//   -> Delivery Receipts -> Status DB + Analytics + Retry/DLQ\n\nPOST /v1/notifications\n{\n  "idempotencyKey": "...",\n  "userId": "...",\n  "channel": ["sms", "push"],\n  "priority": "P0",\n  "templateId": "otp_login",\n  "params": {}\n}`,
    },
    followUps: [
      'How do you handle a marketing broadcast to 20M users without blowing up the primary Postgres preferences DB?',
      'A user receives duplicate OTP SMS because provider ACK timed out — how do you minimize duplicate sends?',
    ],
    referenceApproach: `1. Scale math: 1B/day ≈ 12k/s avg, 120k/s peak; payload ~1KB -> ~1TB/day raw event logs (hot store 7-30d, cold S3/Parquet).\n2. Lanes: Physically isolated Kafka topics & worker autoscaling pools for P0 (OTP/Auth), P1 (Transactional), P2 (Bulk/Promo).\n3. Core services: Ingestion API (auth + schema + rate limit), Deduplication (Redis SETNX idempotencyKey with TTL), Preference/Quiet-Hours cache (Redis + Cassandra/Postgres), Template renderer, Channel Workers.\n4. Resilience: Exponential retry queues + DLQ, circuit breakers + multi-vendor SMS/email failover.\n5. Bulk fan-out: async splitter jobs streaming segmented user batches into P2 topic with read-replicas/cached opt-outs.\n6. Metrics: E2E latency by priority, vendor delivery rate, bounce/opt-out rate, DLQ depth, lag.`,
    expectedKeywords: ['kafka', 'priority', 'otp', 'dlq', 'retry', 'circuit breaker', 'idempoten', 'preference', 'rate limit', 'failover', 'qps', 'partition', 'observability'],
  },
  {
    id: 'hld-rag-assistant',
    type: 'system_design',
    title: 'Design an Enterprise RAG & Codebase AI Assistant Platform',
    difficulty: 'Hard',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Google, Anthropic/OpenAI, Cursor, Atlassian, Microsoft style',
    domains: ['ml', 'backend', 'fullstack', 'sde'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['RAG', 'Embeddings', 'Hybrid Search', 'ACL', 'Evaluation'],
    prompt: `Design an enterprise internal AI assistant that answers questions over **50M private documents** (Docs, Jira, Slack, GitHub PRs) with **strict document-level access control (RBAC/ACLs)**, inline citations, and streaming responses.

Address:
1. **Ingestion & Chunking Pipeline**: incremental updates, deletions, semantic/AST chunking, embedding model versioning.
2. **Retrieval Architecture**: Hybrid search (BM25 + dense vectors), reciprocal rank fusion (RRF), cross-encoder reranking, and **pre-filtering ACLs** so unauthorized chunks NEVER enter the LLM context!
3. **Serving, Caching & Cost Control**: streaming TTFT < 1.2s, prompt caching, semantic cache (with ACL scoping!), token budgets, and fallback model routing.
4. **Offline & Online Evaluation**: faithfulness/hallucination detection, Recall@K, citation accuracy, and prompt-injection defenses.`,
    constraints: [
      'Zero data leakage across tenants or revoked ACLs (revoke effective < 60s)',
      'TTFT < 1.2s p95, citation grounding required for factual claims',
    ],
    examples: [
      {
        input: 'User asks: "What is our Q4 refund SLA change?" (user has access to Finance docs, NOT Executive folder)',
        output: 'Hybrid retriever filters ACLs pre-retrieval -> reranks top 8 chunks -> LLM answers with clickable doc citations',
      },
    ],
    hints: [
      'Never post-filter ACLs after fetching top-K (leaks existence + destroys recall). Use metadata ACL tags or late-bound live permission check on document IDs before prompt assembly.',
      'Separate retrieval metrics (Recall@K, MRR/NDCG) from generation metrics (Faithfulness, Answer Relevance).',
    ],
    starterCode: {
      pseudocode: `// Ingestion: Connectors -> CDC/Webhook -> Chunker -> Embedder -> [Vector DB + BM25 Index + Metadata/ACL]\n// Query: Auth -> Query Rewrite -> Hybrid Retrieve (ACL-filtered) -> RRF -> Reranker -> Prompt Builder -> LLM Stream -> Citations + Guardrails`,
    },
    followUps: [
      'A user is removed from a private Slack channel — how do you guarantee the semantic response cache cannot serve cached answers derived from that channel?',
      'How would you zero-downtime migrate 50M chunks to a new embedding model?',
    ],
    referenceApproach: `1. Ingestion: Event-driven connectors (CDC/webhooks) -> dedupe hash -> structure-aware chunking (headers/code AST) -> metadata enrichment (tenantId, docId, aclGroupIds, version) -> dual write BM25 + Vector DB.\n2. Security/ACL: Pre-filter by tenantId + user group IDs during retrieval AND verify live permissions for high-sensitivity docs before LLM injection. Avoid cross-user semantic caches unless keyed by ACL hash/doc versions.\n3. Hybrid Retrieval: Dense vector + BM25 merged via RRF -> lightweight cross-encoder reranker (top 50 -> top 8) -> prompt stuffing with source IDs.\n4. Latency/Cost: Semantic query routing (small model vs large model), prefix prompt caching, streaming SSE.\n5. Safety & Eval: Defend indirect prompt injection via untrusted context delimiters + tool permissions. Eval harness tracking Recall@10, MRR, faithfulness, citation validity, and regression sets in CI.`,
    expectedKeywords: ['hybrid', 'bm25', 'rrf', 'rerank', 'acl', 'pre-filter', 'chunk', 'citation', 'ttft', 'hallucination', 'recall', 'injection', 'semantic cache', 'migration'],
  },
  {
    id: 'hld-realtime-collab-feed',
    type: 'system_design',
    title: 'Design a Real-Time Hyperlocal Order Tracking System',
    difficulty: 'Hard',
    recency: '2026 Pattern',
    companyStyles: ['indian_product', 'faang', 'startup'],
    companiesHint: 'Swiggy, Zomato, Uber India, DoorDash style',
    domains: ['backend', 'fullstack', 'sde', 'devops'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['Geospatial', 'WebSockets', 'Kafka', 'GPS Ingestion'],
    prompt: `Design the live delivery rider tracking backend for a food/grocery delivery app serving **500K active riders** sending GPS pings every **4 seconds**, with **2M concurrent customers** watching their live order map during dinner peak.

Design:
1. Capacity math for ingestion QPS and fan-out bandwidth.
2. Ingestion pipeline handling flaky mobile networks, out-of-order GPS timestamps, and battery-aware throttling.
3. Geospatial indexing (H3 / S2 / Geohash) for nearby rider dispatch queries vs. active order live streaming.
4. Client fan-out over WebSocket/SSE/MQTT with graceful reconnect and server-side ETA smoothing.`,
    constraints: [
      'Ingestion ~125k GPS updates/sec during peak',
      'Customer map update latency < 2s p95',
      'Only keep high-frequency raw pings hot for short windows; compact for trip replay/audit',
    ],
    examples: [
      {
        input: '500K riders / 4s = 125K writes/sec (~12.5 MB/s raw JSON, smaller in Protobuf)',
        output: 'WS Gateway cluster decoupled via Redis Pub/Sub or Kafka partitioned by orderId/cityCell',
      },
    ],
    hints: [
      'Separate hot live location (in-memory/Redis GEO/H3 with short TTL) from cold historical trajectory (S3/ClickHouse/TimescaleDB batch writes).',
      'Use Protobuf/binary framing and sequence numbers/timestamps to drop out-of-order stale GPS coordinates.',
    ],
    starterCode: {
      pseudocode: `// Rider App -> Edge LB -> Location Ingestion API -> Kafka(city_id/rider_id)\n//   -> State Updater (Redis Hot Location + ETA Service)\n//   -> Fan-out Broker -> WS/SSE Gateways -> Customer App\n//   -> Batch Writer -> Cold Trip History (Parquet/ClickHouse)`,
    },
    followUps: [
      'How do you prevent a single hot event (city-wide storm or stadium concert) from overloading one shard?',
      'A rider goes through a tunnel for 45 seconds — how do you avoid showing a teleporting pin or wild ETA spike?',
    ],
    referenceApproach: `1. Math: 500k/4s = 125k RPS ingest; 2M active watchers -> 2M persistent WS connections (~40-60 gateway nodes at 40k-50k conn/node). Use Protobuf to slash mobile bandwidth.\n2. Storage: Hot state in sharded Redis (rider_id -> {lat, lon, ts, orderId}, H3 cell index) with TTL; Cold trajectory batched to Kafka -> ClickHouse/S3.\n3. Fan-out: Customer subscribes to orderId channel; ingestion maps riderId -> active orderId and publishes only to subscribed WS gateway shards (avoid broadcasting globally).\n4. Resilience: Drop out-of-order pings via monotonic timestamp/seq; Kalman filter / map-matching smooths tunnel drift; adaptive ping frequency slows idle riders; client reconnects with exponential backoff + jitter.`,
    expectedKeywords: ['h3', 'geohash', 'websocket', 'kafka', 'redis', 'qps', 'out-of-order', 'timestamp', 'protobuf', 'kalman', 'cold', 'shard', 'reconnect', 'eta'],
  },
  {
    id: 'hld-frontend-design-system',
    type: 'system_design',
    title: 'Frontend Architecture: High-Performance Collaborative Dashboard',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['startup', 'faang', 'indian_product'],
    companiesHint: 'Datadog, Vercel, Stripe, Meta, Razorpay style',
    domains: ['frontend', 'fullstack'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['Web Performance', 'CWV', 'Caching', 'State', 'Security'],
    prompt: `Architect the frontend for an analytics dashboard displaying **20+ real-time charts & tables** (100k+ rows via server pagination/virtualization) across global enterprise customers on mixed networks.

Address:
1. Rendering strategy (SSR vs SPA vs streaming RSC), code splitting, and bundle budget.
2. Client data layer: SWR/TanStack Query caching, request deduplication, WebSocket delta merging vs polling fallback.
3. Core Web Vitals optimization (**LCP < 1.8s, INP < 150ms, CLS < 0.05**) and high-FPS chart rendering (Canvas/WebGL vs SVG).
4. Multi-tenant security (CSP, XSS sanitization), feature flags, error boundaries, and RUM observability.`,
    constraints: [
      'Initial JS bundle budget < 200KB gzipped',
      'Must stay responsive at 60fps during live 2s telemetry ticks',
    ],
    examples: [
      {
        input: 'User opens dashboard -> shell & skeleton LCP < 1.2s -> charts hydrate progressively',
        output: 'Non-blocking Suspense boundaries + Web Worker aggregation + Canvas chart rendering',
      },
    ],
    hints: [
      'Batch incoming WebSocket updates via requestAnimationFrame or 250ms throttling buffer instead of calling React setState per message.',
      'Use Canvas/WebGL for high-density time series (>1k SVG nodes cripples DOM layout/paint).',
    ],
    starterCode: {
      pseudocode: `// App Shell (SSR/RSC) -> Layout + Auth + Critical CSS\n//   -> Suspense Widget Grid (lazy chunks per chart type)\n//   -> Data Store (Query cache + WS Ring Buffer -> rAF batch flush)\n//   -> Web Worker (filtering/csv export) -> Canvas/WebGL Renderer`,
    },
    followUps: [
      'How would you diagnose and fix a sudden INP regression from 90ms to 420ms reported in production RUM?',
      'Compare iframe micro-frontends vs Module Federation vs Monorepo packages for 8 frontend squads.',
    ],
    referenceApproach: `1. Shell & Bundle: SSR/streaming shell for fast LCP; route & widget-level lazy splitting; tree-shake chart libs; enforce CI bundle budgets.\n2. Data & Live Updates: Unified cache (React Query/SWR) + WS multiplexed stream buffered in memory and flushed via rAF/250ms batches to prevent render storms; exponential reconnect + polling fallback.\n3. Rendering & CWV: Canvas/WebGL for dense time series, virtualization for large tables, Web Workers for sorting/parsing, explicit aspect-ratio boxes for zero CLS, Suspense + ErrorBoundaries per widget.\n4. Security & Telemetry: Strict CSP, sanitize user HTML/tooltips, HttpOnly cookies + CSRF protection, Web Vitals RUM beacon segmented by route/device.`,
    expectedKeywords: ['lcp', 'inp', 'cls', 'canvas', 'worker', 'batch', 'requestanimationframe', 'virtualiz', 'suspense', 'bundle', 'csp', 'xss', 'error boundary', 'rum'],
  },

  // ================= DOMAIN DEEP-DIVES =================
  {
    id: 'dd-ml-llm-finetune-eval',
    type: 'domain_deep_dive',
    title: 'LLM Engineering: Prompting vs RAG vs Fine-Tuning & Production Eval',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Google, OpenAI, Anthropic, Flipkart AI, Sarvam style',
    domains: ['ml'],
    roles: ['intern', 'entry', 'sde1', 'sde2', 'sde3', 'staff'],
    tags: ['LLM', 'LoRA', 'RAG', 'Evaluation', 'Latency'],
    prompt: `A fintech support team wants to automate ticket triage & draft policy-grounded replies with **99% factual policy compliance** and **policies changing weekly**.

Walk through:
1. How you decide between **Prompt Engineering, RAG, and Fine-Tuning (LoRA/QLoRA)** — and why fine-tuning alone is risky for weekly policy updates.
2. How to handle **structured JSON output reliability**, PII redaction, and low-latency inference (quantization, batching, KV cache).
3. Your concrete **offline evaluation suite** and online monitoring strategy (detecting silent drift and hallucinations).`,
    constraints: [
      'Policies update weekly with strict auditability',
      'Responses must include policy clause citations and never invent refund amounts',
    ],
    examples: [
      {
        input: 'Ticket: "My UPI payment debited twice 3 hours ago"',
        output: 'Structured triage JSON { category, urgency, citedPolicyIds, draftReply, confidence }',
      },
    ],
    hints: [
      'Use RAG for dynamic factual knowledge & citations; use fine-tuning (or distillation) primarily for tone, domain classification format, or latency/cost reduction.',
      'Mention golden human-annotated eval sets, LLM-as-judge calibration against human ratings, and deterministic policy rule checks.',
    ],
    starterCode: {
      python: `# Sketch your triage pipeline or eval rubric metric calculation\ndef evaluate_triage(predictions, golden_set):\n    # Compute classification F1, citation recall, hallucination rate, p95 latency\n    pass`,
    },
    followUps: [
      'Explain how LoRA cuts trainable parameters and memory without changing inference latency once merged.',
      'Your LLM-as-judge shows 94% pass rate, yet users report bad refund advice — what biases could skew the judge?',
    ],
    referenceApproach: `1. Strategy: RAG for weekly-changing policy facts + audit citations; Prompting/structured outputs (JSON schema/constrained decoding) for triage; Fine-tuning (LoRA/distilled small model) only once stable labeled data exists to improve style/routing latency & cost — never bake volatile facts into weights.\n2. Safety & Latency: PII tokenization pre-LLM, deterministic rule engine for hard refund caps, KV-cache prefix caching, continuous batching (vLLM), quantized serving where accuracy holds.\n3. Eval: Golden human-labeled test set covering edge policies; separate retrieval metrics (Recall@K) from generation metrics (faithfulness, citation accuracy, refusal calibration); human-aligned LLM-as-judge guarding position/verbosity bias; shadow rollout + human escalation on low confidence.`,
    expectedKeywords: ['rag', 'lora', 'fine-tun', 'constrained', 'json', 'pii', 'kv cache', 'quantiz', 'batching', 'golden', 'faithfulness', 'judge', 'drift', 'citation', 'bias'],
  },
  {
    id: 'dd-backend-db-indexing',
    type: 'domain_deep_dive',
    title: 'Database Internals: Slow Query Diagnosis, Indexing & Isolation Levels',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Razorpay, Stripe, Amazon, Datadog, PhonePe style',
    domains: ['backend', 'fullstack', 'sde', 'devops'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    tags: ['PostgreSQL', 'B-Tree', 'MVCC', 'Isolation', 'Query Plan'],
    prompt: `A critical PostgreSQL table \`orders\` has **180M rows**. A dashboard query started timing out (>12s):
\`\`\`sql
SELECT id, status, total_amount, created_at
FROM orders
WHERE tenant_id = $1 AND status IN ('PENDING', 'FAILED')
ORDER BY created_at DESC
LIMIT 50 OFFSET 20000;
\`\`\`

Diagnose every performance bottleneck and explain:
1. What **composite / partial covering index** you would create (and exact **column order** rationale!).
2. Why \`OFFSET 20000\` degrades latency and how to rewrite it with **keyset (cursor) pagination**.
3. How **MVCC** and **Transaction Isolation Levels** (\`READ COMMITTED\` vs \`REPEATABLE READ\` vs \`SERIALIZABLE\`) prevent lost updates and double-spend bugs on concurrent order status changes.`,
    constraints: [
      'Cannot lock writes on the 180M-row table during index creation',
      'Must remain stable even when new rows are inserted between page requests',
    ],
    examples: [
      {
        input: 'CREATE INDEX CONCURRENTLY idx_orders_open_tenant_created ...',
        output: 'Explain equality -> range/sort column ordering + INCLUDE covering columns + partial WHERE clause',
      },
    ],
    hints: [
      'Equality column first (tenant_id), then status or partial predicate WHERE status IN (...), then sort column (created_at DESC, id DESC).',
      'Use CREATE INDEX CONCURRENTLY in Postgres to avoid blocking writes.',
    ],
    starterCode: {
      sql: `-- 1. Write the optimal PostgreSQL index (zero-downtime)\n\n-- 2. Rewrite query using keyset / cursor pagination`,
    },
    followUps: [
      'Explain table bloat and autovacuum in Postgres MVCC when a hot row receives 1,000 updates/sec.',
      'Why does adding too many indexes hurt write throughput and write amplification?',
    ],
    referenceApproach: `1. Index: CREATE INDEX CONCURRENTLY idx_orders_tenant_status_created ON orders (tenant_id, created_at DESC, id DESC) INCLUDE (status, total_amount) WHERE status IN ('PENDING', 'FAILED'); — partial index dramatically shrinks B-tree if most rows are COMPLETED; equality prefix (tenant_id) + sort key avoids filesort; INCLUDE enables Index-Only Scan.\n2. Pagination: OFFSET 20000 forces scanning & discarding 20k rows (and drifts under inserts). Replace with keyset tuple comparison: WHERE (created_at, id) < ($cursor_ts, $cursor_id) ORDER BY created_at DESC, id DESC LIMIT 50.\n3. Check EXPLAIN (ANALYZE, BUFFERS) for seq scan / heap fetches / visibility map.\n4. Isolation: READ COMMITTED allows non-repeatable reads & lost updates without SELECT ... FOR UPDATE / atomic conditional UPDATE / optimistic version; SERIALIZABLE (SSI) prevents write skew at retry cost. Mention MVCC dead tuples & autovacuum.`,
    expectedKeywords: ['concurrently', 'partial', 'composite', 'include', 'index-only', 'keyset', 'cursor', 'offset', 'explain', 'analyze', 'mvcc', 'vacuum', 'repeatable read', 'serializable', 'for update', 'write skew'],
  },
  {
    id: 'dd-frontend-browser-perf',
    type: 'domain_deep_dive',
    title: 'JavaScript Event Loop, Rendering Pipeline & Memory Leak Debugging',
    difficulty: 'Medium',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Google, Meta, Atlassian, Swiggy UI style',
    domains: ['frontend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['Event Loop', 'Microtasks', 'Rendering', 'Memory Leaks'],
    prompt: `Explain clearly with concrete examples:
1. Execution order between the **Call Stack, Microtask Queue (\`Promise.then\`, \`queueMicrotask\`), Macrotask Queue (\`setTimeout\`, I/O), and \`requestAnimationFrame\`** — and how a runaway microtask loop freezes the entire tab.
2. What causes **Layout Thrashing (Forced Synchronous Layout)** inside the browser rendering pipeline (Style → Layout → Paint → Composite) and how you eliminate it.
3. Three real-world **React/SPA memory leaks** and the exact Chrome DevTools workflow (Heap Snapshots / Retainers) you use to isolate them.`,
    constraints: [
      'Give exact output order for a short JS snippet mixing setTimeout, Promise.then, async/await, and sync logs',
    ],
    examples: [
      {
        input: 'console.log("1"); setTimeout(()=>console.log("2"),0); Promise.resolve().then(()=>console.log("3")); console.log("4");',
        output: '1, 4, 3, 2 (explain why)',
      },
    ],
    hints: [
      'After every synchronous turn/macrotask, the JS engine drains the ENTIRE microtask queue before rendering or running the next macrotask.',
      'Avoid interleaving DOM reads (offsetHeight/getBoundingClientRect) and writes (style.top) inside loops; animate transform/opacity on the compositor.',
    ],
    starterCode: {
      javascript: `// Fix this layout thrashing loop and describe the pipeline steps avoided:\nfunction resizeBoxes(boxes) {\n  for (const box of boxes) {\n    const h = box.offsetHeight;\n    box.style.height = h + 10 + 'px';\n  }\n}`,
    },
    followUps: [
      'Compare WeakMap / WeakRef vs Map for caching DOM node metadata.',
      'What does "contain: layout style paint" or will-change do, and why can overusing will-change blow up GPU memory?',
    ],
    referenceApproach: `1. Event loop: sync call stack -> drain ALL microtasks (Promises, MutationObserver) -> rAF & render pipeline -> next macrotask. Infinite microtasks starve paint & input completely.\n2. Layout thrashing: alternating read (offsetHeight) & write (style.height) forces synchronous reflow per iteration. Batch all reads first, then batch all writes (or rAF). Prefer transform/opacity to stay on Composite layer.\n3. Memory leaks: (a) forgotten eventListener/setInterval/WS subscription, (b) detached DOM nodes retained by closures/global caches, (c) unbounded module-level Map/array cache. Debug via 3-snapshot DevTools heap comparison focusing on Detached elements & Retainer path.`,
    expectedKeywords: ['microtask', 'macrotask', 'call stack', 'reflow', 'layout thrash', 'composite', 'transform', 'requestanimationframe', 'heap snapshot', 'detached', 'retainer', 'closure', 'listener', 'weakmap'],
  },
  {
    id: 'dd-devops-incident',
    type: 'domain_deep_dive',
    title: 'SRE Incident Debugging: Sudden P99 Spike & Cascading Timeouts',
    difficulty: 'Medium-Hard',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Datadog, Google SRE, Razorpay, Amazon style',
    domains: ['devops', 'backend', 'sde'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    tags: ['SRE', 'Observability', 'Kubernetes', 'Mitigation', 'Postmortem'],
    prompt: `At 7:30 PM peak traffic, your pager fires: **Checkout API P99 jumped from 180ms to 8.5s**, error rate hit **14% (504s)**, and CPU across pods is surprisingly only **25%**. No deployment happened in the last 6 hours.

Walk through your **structured incident response**:
1. First 5 minutes: How you **triage and mitigate** immediately (stopping the bleeding before root-causing!).
2. Systematic diagnosis: Why **low CPU + high latency** screams I/O wait, thread-pool/DB connection pool exhaustion, lock contention, GC pauses, or retry storms.
3. Exact commands / telemetry signals (Golden Signals, traces, Kubernetes checks, DB locks).
4. Blameless postmortem fixes to prevent recurrence (timeouts, circuit breakers, load shedding, SLO burn alerts).`,
    constraints: [
      'Assume you are Incident Commander; prioritize restoring user checkout before deep forensic analysis',
    ],
    examples: [
      {
        input: 'Symptom: 25% CPU, 14% HTTP 504, no recent deploy',
        output: 'Distributed trace reveals checkout pods blocking 7.9s waiting for pg connection pool / upstream fraud API',
      },
    ],
    hints: [
      'Check Golden Signals (latency, traffic, errors, saturation) + distributed traces to pinpoint which hop holds the 8 seconds.',
      'Check DB active connections, pg_stat_activity locks, upstream vendor status, DNS/NAT port exhaustion, and retry amplification.',
    ],
    starterCode: {
      pseudocode: `# Useful triage commands / checks you would run:\n# 1. Traces: p99 breakdown by span\n# 2. K8s: kubectl get pods, top, describe, events\n# 3. DB: active connections, lock waits, slow queries\n# 4. Mitigation lever: feature flag / circuit breaker / shed non-critical traffic`,
    },
    followUps: [
      'Why can naive auto-scaling (HPA) actually make a database saturation outage *worse*?',
      'Explain retry budgets and jittered exponential backoff in preventing retry storms.',
    ],
    referenceApproach: `1. Mitigate first: Declare IC, assess blast radius, shed non-critical load/feature flags, tighten upstream timeouts, circuit-break failing dependency, temporarily cap retries.\n2. Diagnose low CPU + high latency: Saturated downstream I/O, connection pool exhaustion, lock waits, DNS/conntrack limits, or upstream throttling. Use distributed traces (span waterfall) + Golden Signals + DB pg_stat_activity / pool metrics + K8s events/OOM/network throttling.\n3. Post-incident: Enforce strict deadline propagation, jittered backoff + retry budget, bulkheads/separate pools, SLO burn-rate alerts, chaos/load testing, and note that HPA scaling multiplies DB connection pressure unless pooled (PgBouncer).`,
    expectedKeywords: ['mitigat', 'trace', 'golden signal', 'connection pool', 'lock', 'circuit breaker', 'timeout', 'retry storm', 'backoff', 'jitter', 'load shed', 'bulkhead', 'hpa', 'pgbouncer', 'postmortem', 'slo'],
  },

  // ================= BEHAVIORAL / HIRING MANAGER =================
  {
    id: 'beh-disagreement-ownership',
    type: 'behavioral',
    title: 'High-Stakes Technical Disagreement & Measurable Production Impact',
    difficulty: 'All Levels',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Amazon LPs, Google Googleyness, Stripe, Atlassian, Flipkart HM style',
    domains: ['sde', 'frontend', 'backend', 'fullstack', 'ml', 'devops'],
    roles: ['intern', 'entry', 'sde1', 'sde2', 'sde3', 'staff'],
    tags: ['STAR', 'Ownership', 'Conflict', 'Trade-offs', 'Impact'],
    prompt: `Answer **both** prompts using concrete examples from your actual engineering experience (projects, internships, or production systems — **use STAR: Situation, Task, Action, Result**):

1. **Disagree & Commit / Influence Without Authority**: Tell me about a time you strongly disagreed with a senior engineer, PM, or tech lead on an architectural or technical decision. How did you evaluate trade-offs with data, what decision was made, and what happened afterward?
2. **Hardest Technical Mistake or Outage**: Describe a bug, poor design choice, or production incident you owned. What root-cause fix did you ship, and what systemic guardrails changed so it couldn't happen again?`,
    constraints: [
      'Use "I" for your specific contributions (avoid vague "we" only)',
      'Include quantified metrics wherever possible (latency, cost, conversion, incident MTTR, team velocity)',
    ],
    examples: [
      {
        input: 'Weak: "We argued about MongoDB vs Postgres and picked Postgres."',
        output: 'Strong: "I ran a benchmark with 5M rows showing 3x join latency improvement and modeled migration risk, leading to..."',
      },
    ],
    hints: [
      'Quantify the baseline and after-state clearly (e.g., "reduced p95 from 840ms to 190ms", "saved $4.2k/mo").',
      'For the mistake story, own it without blaming teammates, and highlight the permanent automated guardrail you added.',
    ],
    starterCode: {
      pseudocode: `## Story 1 — Technical Disagreement (STAR)\n- Situation:\n- Task:\n- Action (data/prototype/trade-offs I drove):\n- Result (metrics & learning):\n\n## Story 2 — Mistake / Incident Ownership (STAR)\n- Situation:\n- Task:\n- Action (fix + systemic guardrail):\n- Result:`,
    },
    followUps: [
      'Looking back today with 20/20 hindsight, what single part of your disagreement conversation would you handle differently?',
      'If leadership overruled your benchmark anyway, how do you rally the team behind a decision you personally disagree with?',
    ],
    referenceApproach: `Strong answers demonstrate:\n1. Clear STAR structure with concise context and crisp ownership ("I built the PoC", "I led the incident comms").\n2. Data-driven disagreement (benchmarks, RFC/design doc, cost/risk matrix, listening to opposing constraints, disagree-and-commit).\n3. Quantified outcomes (latency, reliability, revenue, developer time saved).\n4. Mature self-awareness & systemic engineering thinking (automated CI check, canary rollout, alert, runbook) rather than "I'll be more careful next time".`,
    expectedKeywords: ['situation', 'task', 'action', 'result', 'star', 'metric', '%', 'ms', 'trade-off', 'data', 'benchmark', 'rfc', 'guardrail', 'commit', 'learned', 'rollback', 'canary', 'i '],
  },
  {
    id: 'beh-ambiguity-leadership',
    type: 'behavioral',
    title: 'Driving an Ambiguous Project End-to-End Under Tight Deadlines',
    difficulty: 'Senior / Staff+',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Google L5/L6, Meta, Amazon Bar Raiser, PhonePe HM style',
    domains: ['sde', 'frontend', 'backend', 'fullstack', 'ml', 'devops'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['Ambiguity', 'Cross-Team', 'Scoping', 'Architecture'],
    prompt: `Tell me about the most **ambiguous, high-impact technical initiative** you drove from an unclear problem statement to shipped production outcome.

Make sure to cover:
1. How you **de-risked unknowns**, defined success metrics, and cut scope deliberately without sacrificing correctness.
2. How you aligned stakeholders across teams (Product, Design, Infra, Security, QA) and unblocked bottlenecks.
3. Concrete **before vs. after impact** and what you would change at 10x scale.`,
    constraints: [
      'Focus on decision-making frameworks, trade-offs, and measurable results',
      'Be explicit about what you personally owned vs delegated/mentored',
    ],
    examples: [
      {
        input: 'Highlight explicit scope trade-offs (v1 vs v2) and rollout safety strategy',
        output: 'Shows senior judgment beyond just writing code',
      },
    ],
    hints: [
      'State the north-star metric up front, explain 1-2 explicit options you rejected and why, and note rollout safety (feature flags / shadow traffic).',
    ],
    starterCode: {
      pseudocode: `## Ambiguous Project Deep-Dive\n- Context & Ambiguity:\n- Options Considered & Trade-offs:\n- Execution & Cross-Team Alignment:\n- Scope Cuts / Rollout Plan:\n- Quantified Outcome & Lessons:`,
    },
    followUps: [
      'What risk did you knowingly accept to hit the deadline, and what was your contingency plan if it triggered?',
      'How did you mentor junior engineers or raise the engineering bar for the team during this project?',
    ],
    referenceApproach: `Strong senior+ answers clearly articulate: framing ambiguity into concrete milestones & success metrics, explicit alternatives rejected with reasoning, cross-team alignment via written RFC/reviews, safe incremental rollout (shadow/canary/flags), measurable business & engineering impact, and force-multiplying mentorship/documentation.`,
    expectedKeywords: ['rfc', 'milestone', 'metric', 'trade-off', 'scope', 'canary', 'feature flag', 'shadow', 'stakeholder', 'mentor', 'align', 'result', 'impact', 'risk', 'rollback'],
  },
  {
    id: 'dsa-sliding-window-logs',
    type: 'dsa',
    title: 'Minimum Window Substring / Log Anomaly Detector',
    difficulty: 'Easy-Medium',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Google, Microsoft, Amazon, Flipkart Intern/SDE-1 style',
    domains: ['sde', 'backend', 'frontend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1'],
    tags: ['Sliding Window', 'Hash Map', 'Two Pointers', 'Strings'],
    prompt: `Given a log string \`events\` and a target string \`required\` of unique or repeated alert codes, find the **shortest contiguous substring** of \`events\` that contains **every character of \`required\`** (including multiplicities). If none exists, return \`""\`.

Explain:
1. Why the brute-force approach is O(N² · M) and how the two-pointer sliding window reaches **O(N + M)**.
2. How you handle repeated characters in \`required\`, empty strings, and \`required.length > events.length\`.`,
    constraints: [
      '1 ≤ events.length, required.length ≤ 10^5',
      'Characters are printable ASCII',
      'Target O(N + M) time and O(K) space where K = unique chars in required',
    ],
    examples: [
      {
        input: 'events = "ADOBECODEBANC", required = "ABC"',
        output: '"BANC"',
      },
      {
        input: 'events = "a", required = "aa"',
        output: '""',
      },
    ],
    hints: [
      'Track a frequency map `need` and a running count `formed` of distinct characters meeting their required multiplicity.',
      'Expand `right` until `formed === requiredUnique`, then shrink `left` greedily while updating best window length.',
    ],
    starterCode: {
      javascript: `function minWindow(events, required) {\n  if (!required || required.length > events.length) return '';\n  // Two-pointer sliding window with need/window counts\n}`,
      python: `from collections import Counter\n\ndef min_window(events: str, required: str) -> str:\n    if not required or len(required) > len(events):\n        return ""\n    pass`,
    },
    followUps: [
      'If `events` arrives as a live stream instead of a fixed string in memory, what changes?',
      'How would you optimize slightly if `events` contains 95% irrelevant characters?',
    ],
    referenceApproach: `1. Count required character frequencies in need. Track requiredUnique = need.size, formed = 0.\n2. Expand right: increment window[ch]; when window[ch] === need[ch], increment formed.\n3. While formed === requiredUnique: update shortest [bestL, bestR], decrement window[events[left]]; if it drops below need[left], decrement formed; move left++.\n4. Return slice or "". Time: O(N + M), Space: O(U).\n5. Optimization: pre-filter events to list of (index, ch) pairs where ch in need.`,
    expectedKeywords: ['sliding window', 'two pointer', 'o(n', 'frequency', 'map', 'formed', 'shrink', 'expand', 'duplicate', 'empty'],
  },
  {
    id: 'prac-intern-api-bug',
    type: 'practical_coding',
    title: 'Design & Debug a Paginated REST Endpoint + Input Validation',
    difficulty: 'Easy-Medium',
    recency: '2026 Pattern',
    companyStyles: ['startup', 'indian_product', 'faang'],
    companiesHint: 'Razorpay, Swiggy, Shopify, Atlassian Intern/New Grad style',
    domains: ['backend', 'fullstack', 'sde'],
    roles: ['intern', 'entry', 'sde1'],
    tags: ['REST API', 'Validation', 'Pagination', 'Error Handling'],
    prompt: `Write a clean \`GET /api/products\` endpoint handler that supports:
- Query filters: \`category\`, \`minPrice\`, \`maxPrice\`, \`search\`
- Sorting: \`sortBy\` (\`price\` | \`createdAt\`) and \`order\` (\`asc\` | \`desc\`)
- Safe pagination: \`page\` (default 1) and \`limit\` (default 20, **max 100**)

Make sure to address:
1. Preventing **SQL injection** via allow-listed sort fields & parameterized queries.
2. Returning clear **400 validation errors** (e.g., \`minPrice > maxPrice\`, negative limit, invalid sortBy).
3. Clean JSON response envelope including pagination metadata (\`items\`, \`page\`, \`limit\`, \`total\`, \`hasNext\`).`,
    constraints: [
      'Never interpolate user strings directly into SQL ORDER BY or WHERE',
      'Always cap limit to protect database memory',
    ],
    examples: [
      {
        input: 'GET /api/products?category=laptops&minPrice=500&limit=500',
        output: '400 Bad Request OR clamped/validated limit <= 100 with clean error payload',
      },
    ],
    hints: [
      'Use an explicit ALLOW_SORT_MAP dictionary translating safe query tokens to column names.',
      'Bind all filter values as parameterized placeholders ($1, $2, ...).',
    ],
    starterCode: {
      javascript: `const ALLOWED_SORT = { price: 'price', createdAt: 'created_at' };\n\nasync function listProducts(req, res, db) {\n  // 1. Parse & validate query params\n  // 2. Build parameterized WHERE clause + allow-listed ORDER BY\n  // 3. Return items + pagination metadata\n}`,
    },
    followUps: [
      'What HTTP status codes distinguish 400 vs 401 vs 403 vs 422 vs 429?',
      'Why is cursor pagination preferred over page/offset on high-churn feeds?',
    ],
    referenceApproach: `1. Validate numeric params (page >= 1, 1 <= limit <= 100, minPrice <= maxPrice), allow-list sortBy/order.\n2. Build parameterized SQL query ($1, $2) for category, minPrice, maxPrice, and case-insensitive search (ILIKE).\n3. Query items + total count (or limit+1 trick to compute hasNext without expensive COUNT(*)).\n4. Return 200 JSON envelope { items, pagination: { page, limit, total, hasNext } }; catch unexpected DB errors cleanly without leaking stack traces.`,
    expectedKeywords: ['parameter', 'injection', 'allow', '400', 'limit', 'order by', 'hasnext', 'offset', 'cursor', 'validate', 'stack trace'],
  },
  {
    id: 'dd-fullstack-auth-csrf',
    type: 'domain_deep_dive',
    title: 'Full-Stack Security: JWT vs Session Cookies, XSS, CSRF & CORS',
    difficulty: 'Medium',
    recency: '2026 Pattern',
    companyStyles: ['startup', 'faang', 'indian_product'],
    companiesHint: 'Stripe, Vercel, CRED, Auth0, Meta style',
    domains: ['fullstack', 'frontend', 'backend', 'sde'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['Auth', 'Security', 'JWT', 'Cookies', 'CORS'],
    prompt: `You are building authentication for a SaaS web app (\`app.example.com\`) calling an API (\`api.example.com\`).

Compare and recommend a complete auth architecture covering:
1. **Stateful Sessions (Redis + HttpOnly Cookie)** vs **Stateless JWTs** (access + refresh rotation) — specifically how you handle **instant logout / revocation** and why storing JWTs in \`localStorage\` is dangerous.
2. Concrete defenses against **XSS**, **CSRF**, and misconfigured **CORS** (\`Access-Control-Allow-Origin: *\` with credentials).
3. Password hashing algorithm choice and rate-limiting brute-force login attempts.`,
    constraints: [
      'Must support revoking a compromised session immediately across all devices',
    ],
    examples: [
      {
        input: 'Cookie flags: HttpOnly; Secure; SameSite=Lax; Path=/',
        output: 'Prevents JS token theft (XSS) and mitigates most cross-site POST forgery',
      },
    ],
    hints: [
      'Prefer HttpOnly + Secure + SameSite cookies over localStorage to protect tokens from XSS exfiltration.',
      'For passwords, use Argon2id or bcrypt (NOT SHA-256 or MD5) with per-user salt.',
    ],
    starterCode: {
      pseudocode: `// Auth flow sketch:\n// 1. Login -> verify Argon2id/bcrypt hash -> set HttpOnly Secure SameSite cookie\n// 2. Access + Refresh rotation (detect reuse -> revoke token family)\n// 3. Logout / Password change -> invalidate Redis session / bump token_version`,
    },
    followUps: [
      'Explain OAuth 2.1 Authorization Code Flow with PKCE — why was Implicit Flow deprecated?',
      'What happens if a refresh token is stolen and replayed by both attacker and legitimate user?',
    ],
    referenceApproach: `1. Sessions vs JWT: HttpOnly; Secure; SameSite=Lax cookie stores opaque session ID (instant revocation via Redis delete) or short-lived access JWT (5-15m) + rotating DB-backed refresh token. Never put sensitive tokens in localStorage (XSS steals them directly).\n2. Refresh Reuse Detection: store token family; if an old rotated refresh token is replayed, revoke entire family.\n3. Defenses: XSS -> output escaping, strict CSP, sanitize rich HTML. CSRF -> SameSite cookies + anti-CSRF token / Origin check. CORS -> explicit origin allow-list (never wildcard with credentials).\n4. Passwords: Argon2id/bcrypt/scrypt with random salt + IP/account rate limits & lockout backoff.`,
    expectedKeywords: ['httponly', 'secure', 'samesite', 'localstorage', 'xss', 'csrf', 'cors', 'refresh', 'revok', 'argon2', 'bcrypt', 'csp', 'pkce', 'rotation'],
  },
  {
    id: 'dd-ml-train-serve-skew',
    type: 'domain_deep_dive',
    title: 'ML Fundamentals: Bias-Variance, Imbalanced Data & Feature Leakage',
    difficulty: 'Easy-Medium',
    recency: '2026 Pattern',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Amazon ML, Flipkart, Swiggy Data/ML, Google style',
    domains: ['ml'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['ML Fundamentals', 'Precision/Recall', 'Leakage', 'Validation'],
    prompt: `You trained a fraud detection classifier on **10M transactions** where only **0.2% are fraudulent**. It achieves **99.8% accuracy** and **0.96 ROC-AUC** offline, yet loses money in production.

Diagnose what went wrong and explain:
1. Why **accuracy** (and even ROC-AUC!) can be misleading on 0.2% positive class — which metrics (**PR-AUC, Precision@K, Recall, Expected Dollar Cost**) should replace them?
2. Three subtle causes of **data / target leakage** and **training-serving skew**, and how time-based splits fix temporal leakage.
3. Practical techniques to improve minority-class recall and calibrate output probabilities before choosing a decision threshold.`,
    constraints: [
      'A missed $500 fraud costs 25x more than a false alarm customer friction cost',
    ],
    examples: [
      {
        input: 'Always predicting "NOT FRAUD" gives 99.8% accuracy and 0.00 fraud recall!',
        output: 'Optimize threshold for expected profit/loss matrix, track PR-AUC',
      },
    ],
    hints: [
      'Use a chronological (out-of-time) split, NOT random K-fold, for fraud/time-series data.',
      'Explain fitting scalers/encoders/imputers strictly on training folds + point-in-time feature joins.',
    ],
    starterCode: {
      python: `def optimal_threshold(y_true, y_prob, fp_cost=20, fn_cost=500):\n    # Sweep thresholds and minimize total expected cost\n    pass`,
    },
    followUps: [
      'Compare Platt Scaling vs Isotonic Regression for calibrating probability outputs.',
      'How do you detect covariate shift vs concept drift in production without waiting 30 days for chargeback labels?',
    ],
    referenceApproach: `1. Metrics: 99.8% accuracy matches dummy all-negative baseline; PR-AUC focuses on rare positive class precision/recall trade-off. Choose decision threshold using asymmetric business cost matrix (FP cost vs FN cost).\n2. Leakage/Skew: Random split leaks future fraud rings (fix with temporal split + embargo window); fitting preprocessing on full dataset; future features (e.g., chargeback status) leaking in. Fix train-serve skew via shared Feature Store / point-in-time joins.\n3. Modeling: Class weights / focal loss (avoid blind oversampling on validation set!), probability calibration (Platt/Isotonic), and monitoring PSI/feature drift + delayed label feedback.`,
    expectedKeywords: ['pr-auc', 'precision', 'recall', 'temporal', 'leakage', 'cost', 'threshold', 'imbalanced', 'class weight', 'calibrat', 'feature store', 'skew', 'drift', 'baseline'],
  },
  // ================= REAL REPORTED 2025–2026 COMMUNITY QUESTIONS =================
  {
    id: 'rep-stripe-http-parser',
    type: 'practical_coding',
    title: 'Multi-Part Accept-Language HTTP Header & Request Matcher',
    difficulty: 'Medium',
    recency: '2026 Reported',
    reportedCompany: 'Stripe',
    askedInCompanies: ['Stripe', 'Datadog', 'Cloudflare'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/post/8597814/stripe-interview-experience-by-anonymous-fhk5/',
    sourceNote: 'Inspired by Stripe practical multi-part string & HTTP parsing screening rounds reported on LeetCode Discuss (2026).',
    companyStyles: ['startup', 'faang'],
    companiesHint: 'Stripe, Datadog, Cloudflare style',
    domains: ['backend', 'fullstack', 'sde', 'frontend'],
    roles: ['entry', 'sde1', 'sde2', 'sde3'],
    tags: ['Parsing', 'HTTP', 'Multi-Part', 'Edge Cases'],
    prompt: `Implement a practical **3-part HTTP \`Accept-Language\` header matcher** (incrementally extending requirements without breaking earlier parts):

1. **Part 1 — Exact match**: Given \`parseAcceptLanguage(header, supportedTags)\` where \`header\` is e.g. \`"en-US, fr-CA, fr-FR"\`, return supported tags ordered by the client's preference.
2. **Part 2 — Language prefix fallback**: If the client asks for \`"fr"\` and you support \`["fr-CA", "fr-FR"]\`, return all matching regional tags without duplicates.
3. **Part 3 — Wildcard & quality weights**: Support \`"*"\` (matches remaining supported tags) and optional quality weights like \`"fr-FR;q=0.8, en-US;q=0.9"\` sorted by descending \`q\`.

Focus on clean modular decomposition, edge cases (extra whitespace, casing, invalid \`q\`), and unit-testable helper functions.`,
    constraints: [
      'Preserve client preference order and deduplicate results',
      'Treat tag comparison case-insensitively while returning original supported casing',
      'Handle empty header, empty supported list, or malformed entries gracefully',
    ],
    examples: [
      {
        input: 'header = "en-US, fr;q=0.9, *;q=0.1", supported = ["en-US", "fr-CA", "fr-FR", "de-DE"]',
        output: '["en-US", "fr-CA", "fr-FR", "de-DE"]',
      },
    ],
    hints: [
      'Write a small parseHeaderEntries() helper returning [{ tag, q }] sorted stably by descending q (default q=1.0).',
      'Use a Set to emit each supported tag at most once while checking exact match -> prefix match -> wildcard.',
    ],
    starterCode: {
      javascript: `function parseAcceptLanguage(header, supportedTags) {\n  if (!header || !supportedTags?.length) return [];\n  // Part 1: exact matches\n  // Part 2: prefix fallback (e.g., "fr" -> "fr-CA")\n  // Part 3: q-weights + wildcard "*"\n}`,
      python: `def parse_accept_language(header: str, supported_tags: list[str]) -> list[str]:\n    if not header or not supported_tags:\n        return []\n    pass`,
    },
    followUps: [
      'How would you structure this so adding `q=0` (explicitly exclude a tag) does not break wildcard matching?',
      'Which 4 edge-case unit tests would you run first in an unfamiliar codebase?',
    ],
    referenceApproach: `1. Parse comma-separated tokens into { rawTag, lowerTag, q } handling whitespace, malformed q, and default q=1.0; stably sort by q descending.\n2. Track excluded tags (q === 0) separately before matching wildcard.\n3. Iterate positive entries: exact match (case-insensitive) -> prefix match (tag + '-') -> wildcard '*' for remaining non-excluded supported tags.\n4. Track emitted Set to avoid duplicates while preserving original supported casing.\n5. Time: O(H log H + H * S) where H = header tokens, S = supported languages.`,
    expectedKeywords: ['parse', 'dedup', 'set', 'wildcard', 'prefix', 'case', 'quality', 'q=', 'order', 'whitespace', 'exclude', 'test'],
  },
  {
    id: 'rep-flipkart-billing-lld',
    type: 'lld',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: E-Commerce Billing, Discounts & Loyalty Points',
    difficulty: 'Medium-Hard',
    recency: '2025 Reported',
    reportedCompany: 'Flipkart',
    askedInCompanies: ['Flipkart', 'Meesho', 'Swiggy', 'Razorpay'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/post/6933851/',
    sourceNote: 'Reported in Flipkart SDE-2 Machine Coding experiences on LeetCode Discuss (2025).',
    companyStyles: ['indian_product', 'startup'],
    companiesHint: 'Flipkart, Meesho, Swiggy, Razorpay style',
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['Machine Coding', 'Strategy Pattern', 'Chain of Responsibility', 'In-Memory'],
    prompt: `Design and implement a modular, **in-memory** e-commerce checkout billing engine supporting:

1. Cart items with \`productId\`, \`category\`, \`unitPriceMinor\`, and \`quantity\`.
2. Extensible **discount rules** (e.g., percentage off a category, flat coupon above minimum cart value, buy-X-get-Y) that apply in a deterministic, configurable order with **stackability flags**.
3. **Loyalty points & membership tiers** (\`SILVER\`, \`GOLD\`, \`PLATINUM\`): earn points on final payable amount and allow redeeming points up to a max cap (e.g., 20% of subtotal).
4. Return a detailed **Invoice Breakdown** (subtotal, each discount line applied/rejected + reason, tax, points redeemed/earned, final payable).`,
    constraints: [
      'Use integer minor units (paise/cents) — never floating-point drift',
      'No external database — store state cleanly in memory with repository interfaces',
      'Adding a new promo rule must follow Open/Closed Principle (OCP)',
    ],
    examples: [
      {
        input: 'Cart: ₹2000 Electronics + Coupon SAVE10 (10%, stackable) + Gold User redeeming 150 pts',
        output: 'Invoice: subtotal=200000, discount=-20000, pointsRedeemed=-15000, finalPayable=165000 (+ earned pts)',
      },
    ],
    hints: [
      'Model each discount as a DiscountRule implementing isApplicable(ctx) & apply(ctx) returning a structured Adjustment.',
      'Prevent negative totals (clamp at 0) and separate deterministic pricing pipeline from user point balance updates.',
    ],
    starterCode: {
      javascript: `class DiscountRule {\n  apply(context) {\n    // Return { ruleId, amountMinor, applied: boolean, reason: string }\n    throw new Error('Implement');\n  }\n}\n\nclass BillingService {\n  constructor(rules, tierPolicy) {\n    this.rules = rules;\n    this.tierPolicy = tierPolicy;\n  }\n  generateInvoice(user, cart, couponCodes = []) {\n    // TODO: validate cart, apply ordered rules, redeem pts, compute tax + earned pts\n  }\n}`,
    },
    followUps: [
      'How do you prevent race conditions if the same user hits Checkout twice in parallel trying to spend the same loyalty points?',
      'Should GST/tax be calculated before or after platform coupons vs. cashback wallets?',
    ],
    referenceApproach: `1. Entities: Cart, CartItem, User(tier, pointsBalance), Invoice(lineItems, adjustments, tax, pointsRedeemed, pointsEarned, finalMinor).\n2. Patterns: Strategy/Rule interface for DiscountRule + TierPolicy; ordered pipeline (subtotal -> item promos -> cart coupons -> loyalty cap redemption -> tax -> final total).\n3. Precision: all amounts in integer minor units with deterministic rounding.\n4. Atomicity: verify & deduct loyalty points inside an atomic transaction / optimistic version check on checkout confirm (preview vs commit!).`,
    expectedKeywords: ['strategy', 'rule', 'ocp', 'minor', 'paise', 'rounding', 'invoice', 'tier', 'stack', 'atomic', 'negative', 'preview', 'commit'],
  },
  {
    id: 'rep-amazon-rotten-oranges-lp',
    type: 'dsa',
    title: 'Multi-Source Grid Infection (Rotten Oranges) + Min-Cost Merge',
    difficulty: 'Medium',
    recency: '2025 Reported',
    reportedCompany: 'Amazon',
    askedInCompanies: ['Amazon', 'Microsoft', 'Google', 'Flipkart'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-i-off-campus-2025/',
    sourceNote: 'Frequently reported in Amazon SDE-1/SDE-2 2025 interview experiences on GeeksforGeeks (paired with Leadership Principles).',
    companyStyles: ['faang', 'indian_product'],
    companiesHint: 'Amazon, Microsoft, Google, Flipkart style',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['BFS', 'Multi-Source', 'Grid', 'Queue', 'Min-Heap'],
    prompt: `**Part A (Coding)**: You are given an \`M × N\` grid where \`0\` = empty, \`1\` = fresh orange, \`2\` = rotten orange. Every minute, any fresh orange 4-directionally adjacent to a rotten orange becomes rotten.
Return the **minimum number of minutes** until no fresh orange remains, or \`-1\` if impossible.

**Part B (Amazon-Style Follow-Up)**: Explain how you would solve **Minimize Merge Sum** (repeatedly remove any two elements from an array, add their sum to total cost, and push the sum back until 1 element remains) AND answer **1 brief behavioral cue**: describe a time you had to **Dive Deep** into a tricky bug or root cause.`,
    constraints: [
      '1 ≤ M, N ≤ 1000',
      'Grid may start with 0 fresh oranges (return 0) or unreachable fresh oranges (return -1)',
      'Target O(M · N) time for Part A and O(K log K) time for Part B',
    ],
    examples: [
      {
        input: 'grid = [[2,1,1],[1,1,0],[0,1,1]]',
        output: '4 minutes',
      },
      {
        input: 'arr = [4, 3, 2, 6] (min merge cost)',
        output: '29 (2+3=5, 4+5=9, 6+9=15 -> 5+9+15=29)',
      },
    ],
    hints: [
      'Push ALL initially rotten cells into the BFS queue at minute=0 and count fresh oranges upfront.',
      'For Part B, use a min-heap (Huffman greedy) so the two smallest elements always merge first.',
    ],
    starterCode: {
      javascript: `function orangesRotting(grid) {\n  // Multi-source BFS queue + freshCount\n}\n\nfunction minMergeCost(nums) {\n  // Greedy min-heap\n}`,
      python: `from collections import deque\nimport heapq\n\ndef oranges_rotting(grid: list[list[int]]) -> int:\n    pass\n\ndef min_merge_cost(nums: list[int]) -> int:\n    pass`,
    },
    followUps: [
      'In Part A, what if rotting propagates across a huge sparse 10^6 × 10^6 grid — how do you avoid allocating the full matrix?',
      'In your Dive Deep example, how did you prove the root cause rather than shipping a symptom patch?',
    ],
    referenceApproach: `Part A: Multi-source BFS. Enqueue all cells == 2, count fresh == 1. If fresh === 0 return 0. Process level-by-level converting adjacent 1 -> 2 and decrementing fresh. Increment minutes per non-empty level. Return fresh === 0 ? minutes : -1. Time/Space: O(M*N).\nPart B: Huffman-style greedy with min-heap: while len > 1, pop a, b, add (a+b) to cost and push (a+b). Time O(N log N), Space O(N).\nDive Deep: Walk through metrics/logs/hypothesis elimination, root fix, and lasting guardrail.`,
    expectedKeywords: ['bfs', 'multi-source', 'queue', 'fresh', 'o(m', 'min-heap', 'greedy', 'huffman', 'o(n log n)', '-1', 'level', 'dive deep'],
  },
  {
    id: 'rep-zomato-lfu-cache',
    type: 'dsa',
    title: 'Design O(1) LFU Cache with Tie-Breaking by LRU',
    difficulty: 'Hard',
    recency: '2026 Reported',
    reportedCompany: 'Zomato',
    askedInCompanies: ['Zomato', 'Amazon', 'Google', 'Uber'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://thita.ai/blog/take-homes/zomato-take-home-assignment',
    sourceNote: 'Reported in 2026 SDE-1/SDE-2 technical rounds (Zomato / Eternal across LeetCode Discuss, GFG & Code360 summaries).',
    companyStyles: ['indian_product', 'faang'],
    companiesHint: 'Zomato, Amazon, Google, Uber style',
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    tags: ['LFU Cache', 'Hash Map', 'Doubly Linked List', 'O(1)'],
    prompt: `Design and implement a **Least Frequently Used (LFU) Cache** supporting **O(1)** time complexity for both \`get(key)\` and \`put(key, value)\`.

Rules:
- Each key tracks its access frequency (\`freq\`).
- When the cache is at \`capacity\` and a new key is inserted, evict the key with the **lowest frequency**.
- If multiple keys share the lowest frequency, evict the **Least Recently Used (LRU)** key among them.
- Handle \`capacity === 0\` safely (no insertions, \`get\` always returns \`-1\`).`,
    constraints: [
      '0 ≤ capacity ≤ 10^4',
      'Up to 2 × 10^5 get/put calls',
      'Strict O(1) average time per operation',
    ],
    examples: [
      {
        input: 'cap=2: put(1,1), put(2,2), get(1)->1 (freq1=2), put(3,3) [evicts 2], get(2)->-1, get(3)->3',
        output: '1, -1, 3',
      },
    ],
    hints: [
      'Maintain TWO maps: keyToNode AND freqToDLL (where each frequency maps to its own Doubly Linked List preserving LRU order).',
      'Track minFreq carefully: increment minFreq ONLY when freqToDLL[minFreq] becomes empty on a promotion; reset minFreq = 1 on brand-new key insertion.',
    ],
    starterCode: {
      javascript: `class LFUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n    this.keyToNode = new Map();\n    this.freqToList = new Map(); // freq -> DoublyLinkedList\n    this.minFreq = 0;\n  }\n  get(key) {}\n  put(key, value) {}\n}`,
      python: `class LFUCache:\n    def __init__(self, capacity: int):\n        self.capacity = capacity\n        self.min_freq = 0\n\n    def get(self, key: int) -> int:\n        pass\n\n    def put(self, key: int, value: int) -> None:\n        pass`,
    },
    followUps: [
      'What is the biggest weakness of pure LFU in production caches (cache pollution from old bursty keys) and how does W-TinyLFU fix it?',
      'Walk through what happens to `minFreq` if `get(key)` is called when `key` is the sole item in `freqToList[minFreq]`.',
    ],
    referenceApproach: `1. Store node { key, value, freq, prev, next } in keyToNode map.\n2. Map freq -> DoublyLinkedList (dummy head/tail for O(1) addFirst, removeNode, removeLast).\n3. Helper touch(node): remove from freqToList[node.freq]; if empty and node.freq === minFreq, increment minFreq; node.freq++; add to front of freqToList[node.freq].\n4. On put(newKey): if capacity===0 return; if full, evict tail of freqToList[minFreq] & delete from keyToNode; insert new node at freq=1 and set minFreq=1.\n5. Time: O(1), Space: O(capacity). Note aging/frequency decay (e.g. TinyLFU) prevents stale hot keys living forever.`,
    expectedKeywords: ['minfreq', 'doubly linked', 'o(1)', 'freq', 'lru', 'tie', 'capacity', 'evict', 'tinylfu', 'two map', 'tail'],
  },
  // ================= ADDITIONAL VERIFIED REAL INTERVIEW QUESTIONS =================
  {
    id: 'rep-phonepe-fitness-mc',
    type: 'lld',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: Fitness Class Booking System with Tiers & Waitlist',
    difficulty: 'Medium-Hard',
    recency: 'Jul 2025 Reported',
    reportedCompany: 'PhonePe',
    askedInCompanies: ['PhonePe', 'Cult.fit', 'Flipkart', 'Meesho'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/post/6980677/phonepe-machine-coding-round-sde-intervi-wqqs/',
    sourceNote: 'Reported directly in PhonePe SDE-1 Machine Coding round on LeetCode Discuss (July 2025).',
    companyStyles: ['indian_product', 'startup'],
    companiesHint: 'PhonePe, Flipkart, Meesho, Swiggy style',
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['Machine Coding', 'Thread Safety', 'Waitlist', 'In-Memory'],
    prompt: `Design and implement an **in-memory Fitness Class Booking System** (runnable core logic, clean service layers, no DB required):

1. Users register with tier-based monthly booking quotas: **Platinum (10)**, **Gold (5)**, **Silver (3)**.
2. Admins create fitness classes (\`classId\`, \`type\`, \`slotStart\`, \`capacity\`).
3. Users can **book** and **cancel** classes. If a class is full, place the user on a **FIFO Waitlist**; when someone cancels >30 min before start, **auto-promote** the first waitlisted user atomically.
4. Handle **concurrent booking attempts** for the last remaining seat safely (no overbooking!).`,
    constraints: [
      'No overbooking under simultaneous threads/requests for the final seat',
      'Users cannot exceed their tier quota or double-book the exact same class',
      'Clean separation of Models, Repositories, and BookingService',
    ],
    examples: [
      {
        input: 'class Yoga (cap=1): book(U1) -> CONFIRMED, book(U2) -> WAITLISTED #1, cancel(U1) -> U2 AUTO_CONFIRMED',
        output: 'Confirmed: [U2], Waitlist: []',
      },
    ],
    hints: [
      'Use per-class lock/synchronized block during capacity check, confirmed insert, and waitlist promotion.',
      'Model BookingStatus enum (CONFIRMED, WAITLISTED, CANCELLED) and a FIFO Queue per class.',
    ],
    starterCode: {
      javascript: `const TIER_LIMIT = { PLATINUM: 10, GOLD: 5, SILVER: 3 };\n\nclass BookingService {\n  constructor() {\n    this.users = new Map();\n    this.classes = new Map();\n  }\n  registerUser(userId, tier) {}\n  createClass(classId, type, capacity, startTimeMs) {}\n  bookClass(userId, classId, nowMs) {}\n  cancelBooking(userId, classId, nowMs) {}\n}`,
      java: `class BookingService {\n    // Thread-safe per-class booking + FIFO waitlist promotion\n}`,
    },
    followUps: [
      'What happens if the auto-promoted waitlisted user already hit their tier quota from another booking?',
      'How would you prevent deadlocks if locking both User quota and FitnessClass state?',
    ],
    referenceApproach: `1. Entities: User(id, tier, activeCount), FitnessClass(id, capacity, confirmedSet, waitlistQueue, startMs), Booking.\n2. Locking: acquire locks in a fixed deterministic order (classId -> userId) or use per-class mutex + atomic quota check to eliminate deadlocks.\n3. Waitlist promotion: on cancel, pop FIFO queue skipping users whose quota is full or who cancelled, promote first eligible user.\n4. Driver/tests: verify quota boundary, duplicate booking rejection, waitlist FIFO ordering, and concurrent last-seat contention.`,
    expectedKeywords: ['lock', 'synchronized', 'waitlist', 'fifo', 'quota', 'overbook', 'enum', 'service', 'deadlock', 'promote', 'cancel'],
  },
  {
    id: 'rep-flipkart-food-mc',
    type: 'lld',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: Food Order Management & Restaurant Assignment',
    difficulty: 'Medium-Hard',
    recency: 'Jun 2025 Reported',
    reportedCompany: 'Flipkart',
    askedInCompanies: ['Flipkart', 'Swiggy', 'Zomato'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-question/6874431/flipkart-machine-coding-round-for-sde-2-z3j3j/',
    sourceNote: 'Reported in Flipkart SDE-2 Machine Coding round on LeetCode Discuss (June 2025).',
    companyStyles: ['indian_product', 'startup'],
    companiesHint: 'Flipkart, Swiggy, Zomato style',
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['Machine Coding', 'Strategy Pattern', 'Concurrency', 'OOP'],
    prompt: `Build a simplified **Food Order Management System** in memory supporting:

1. **Restaurant onboarding** with a \`menu\` (item -> price), \`rating\`, and **\`maxActiveOrders\`** capacity limit.
2. **Order placement** containing multiple items. Assign the order to **one restaurant** that has ALL requested items AND available capacity, choosing via an extensible **SelectionStrategy**:
   - \`LOWEST_COST\` (minimum total bill)
   - \`HIGHEST_RATING\` (highest restaurant rating)
3. **Order completion** frees the restaurant's capacity slot for new orders.
4. Reject gracefully if no single restaurant can fulfill the entire order or all eligible kitchens are at capacity.`,
    constraints: [
      'Selection strategy must be swappable without editing OrderService (OCP)',
      'Handle missing items, partial menu matches, and full restaurant capacity cleanly',
      'Thread-safe slot reservation/release when orders arrive concurrently',
    ],
    examples: [
      {
        input: 'Order: [Burger x1, Fries x2] | R1 (cost=300, rating=4.2, free=1), R2 (cost=360, rating=4.8, free=2)',
        output: 'LOWEST_COST -> R1; HIGHEST_RATING -> R2',
      },
    ],
    hints: [
      'Define RestaurantSelectionStrategy with select(eligibleRestaurants, orderItems).',
      'Atomically increment restaurant.activeOrders when committing an assignment and decrement on completeOrder().',
    ],
    starterCode: {
      javascript: `class RestaurantSelectionStrategy {\n  select(candidates, items) { throw new Error('Implement'); }\n}\n\nclass FoodOrderService {\n  constructor(strategies) {\n    this.restaurants = new Map();\n    this.orders = new Map();\n    this.strategies = strategies;\n  }\n  onboardRestaurant(id, menu, rating, maxCapacity) {}\n  placeOrder(orderId, items, strategyType) {}\n  completeOrder(orderId) {}\n}`,
    },
    followUps: [
      'How would you support splitting one order across two restaurants if no single kitchen has every item?',
      'What happens if a restaurant updates a menu price while an order is in-flight?',
    ],
    referenceApproach: `1. Models: Restaurant(id, menu, rating, maxOrders, activeOrders), Order(id, items, restaurantId, status, totalCost), OrderStatus enum.\n2. Strategy Pattern: LowestCostStrategy, HighestRatingStrategy registered in map/factory.\n3. Flow: filter restaurants with full menu coverage + capacity -> apply strategy -> atomically reserve slot (activeOrders++).\n4. Completion: guard state transition (ACCEPTED -> COMPLETED) so slot cannot be decremented twice (idempotent completion).`,
    expectedKeywords: ['strategy', 'capacity', 'rating', 'lowest', 'ocp', 'atomic', 'idempoten', 'state', 'menu', 'complete', 'concurrent'],
  },
  {
    id: 'rep-phonepe-pg-router',
    type: 'lld',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: Multi-PG Payment Gateway Router & Failover',
    difficulty: 'Hard',
    recency: '2025 Reported',
    reportedCompany: 'PhonePe',
    askedInCompanies: ['PhonePe', 'Flipkart', 'Razorpay', 'CRED'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-question/object-oriented-design/5161744/Phone-Pe-machine-coding-round/',
    sourceNote: 'Reported in PhonePe / Flipkart payment gateway machine coding discussions on LeetCode Discuss.',
    companyStyles: ['indian_product', 'startup'],
    companiesHint: 'PhonePe, Flipkart, Razorpay, CRED style',
    domains: ['backend', 'sde', 'fullstack'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['Machine Coding', 'Weighted Routing', 'Payment Gateway', 'Strategy'],
    prompt: `Design an extensible **Payment Gateway (PG) Router** used by an e-commerce platform integrating multiple PGs (e.g., Razorpay, PayU, Stripe):

1. Clients register payment modes (\`UPI\`, \`CARD\`, \`NETBANKING\`) and bind supported PGs with **percentage traffic weights** (e.g., PG-A 70%, PG-B 30% for \`UPI\`).
2. Route each \`initiatePayment(orderId, mode, amount)\` request to an eligible PG matching both mode support and configured traffic weights.
3. Track rolling **success rates** per PG; if a PG drops below a health threshold (circuit breaker), automatically **shift traffic** to healthy backups.
4. Support clean **Adapter Pattern** per PG so adding a new gateway takes 1 class.`,
    constraints: [
      'Weights per mode must sum to 100% (or normalize cleanly)',
      'Handle zero healthy PGs gracefully with explicit failure code',
    ],
    examples: [
      {
        input: 'UPI: { PG_A: 70, PG_B: 30 } -> PG_A fails 80% of last 20 txns',
        output: 'Circuit trips for PG_A; router shifts 100% UPI traffic to healthy PG_B',
      },
    ],
    hints: [
      'Combine Adapter Pattern (PGClient interface), Strategy Pattern (WeightedRandom / SmoothWeightedRR), and a simple Sliding-Window Circuit Breaker per (PG, mode).',
    ],
    starterCode: {
      javascript: `class PaymentRouter {\n  constructor(routingStrategy, healthTracker) {\n    this.gateways = new Map();\n    this.modeWeights = new Map();\n    this.routingStrategy = routingStrategy;\n    this.healthTracker = healthTracker;\n  }\n  registerGateway(pgId, adapter, supportedModes) {}\n  configureWeights(mode, weightsMap) {}\n  routeAndPay(paymentReq) {}\n}`,
    },
    followUps: [
      'How do you recover traffic back to PG_A safely once it becomes healthy again (half-open canary probes)?',
      'What is the risk of retrying a timed-out payment on PG_B without an idempotency key?',
    ],
    referenceApproach: `1. Patterns: Adapter (PaymentGatewayClient), Strategy (WeightedRoutingStrategy), CircuitBreaker per (pgId, mode).\n2. Health tracking: ring-buffer sliding window (last N requests or T seconds) tracking success/error rate -> CLOSED -> OPEN -> HALF_OPEN canary probe.\n3. Dynamic failover: exclude OPEN gateways and re-normalize weights among remaining healthy gateways.\n4. Safety: propagate idempotencyKey and avoid blind retry on ambiguous timeouts without status reconciliation.`,
    expectedKeywords: ['adapter', 'strategy', 'weight', 'circuit breaker', 'half-open', 'canary', 'idempoten', 'normalize', 'sliding window', 'failover'],
  },
  {
    id: 'rep-amazon-locker-lld',
    type: 'lld',
    roundCategory: 'lld',
    title: 'LLD: Amazon Locker System (Size Matching, Codes & Expiry)',
    difficulty: 'Medium-Hard',
    recency: 'Reported',
    reportedCompany: 'Amazon',
    askedInCompanies: ['Amazon', 'Zeta', 'Flipkart', 'Meesho'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://www.naukri.com/code360/interview-experiences/zeta/interview-experience-jul-2022-exp-0-2-years-2-5137',
    sourceNote: 'Classic LLD interview question reported across Coding Ninjas / Naukri Code360 experiences (Amazon / Zeta).',
    companyStyles: ['faang', 'indian_product'],
    companiesHint: 'Amazon, Zeta, Flipkart, Microsoft style',
    domains: ['sde', 'backend'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['LLD', 'SOLID', 'Object Modeling', 'State Machine'],
    prompt: `Design the **Object-Oriented Low-Level Design (classes, interfaces, relationships, and core methods)** for an **Amazon Locker System**:

1. Lockers sit at hub locations with compartments of sizes \`XS\`, \`S\`, \`M\`, \`L\`, \`XL\`.
2. When a delivery agent drops off a package, allocate the **smallest available compartment** that fits the package dimensions (best-fit, atomic reservation).
3. Generate a time-limited **6-digit OTP / pickup code** and notify the customer.
4. Support customer pickup (code validation + unlock + mark compartment free), **customer returns** (drop-off), and **expired package cleanup** (3-day SLA).`,
    constraints: [
      'A package must NEVER be assigned a smaller compartment than required',
      'Two couriers scanning simultaneously must NEVER get the same compartment',
      'Expired pickup codes must be rejected cleanly',
    ],
    examples: [
      {
        input: 'dropPackage(size=S) when S is full but M is free',
        output: 'Allocates M compartment, emits OTP expiring in 72h',
      },
    ],
    hints: [
      'Separate LockerLocation, Compartment, Package, AllocationStrategy (BestFit), AccessCodeService, and NotificationService.',
      'Model CompartmentStatus: AVAILABLE -> RESERVED -> OCCUPIED -> EXPIRED -> AVAILABLE.',
    ],
    starterCode: {
      javascript: `const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL'];\n\nclass LockerService {\n  constructor(allocationStrategy, notificationService) {\n    this.locations = new Map();\n    this.activeCodes = new Map();\n    this.allocationStrategy = allocationStrategy;\n    this.notificationService = notificationService;\n  }\n  assignAndDrop(locationId, pkg, nowMs) {}\n  pickupWithCode(locationId, code, nowMs) {}\n}`,
    },
    followUps: [
      'How do you prevent brute-forcing 6-digit OTP codes on a physical kiosk?',
      'If a locker loses internet connectivity temporarily, how should OTP unlock keep working?',
    ],
    referenceApproach: `1. Core Entities: LockerLocation, Compartment(id, size, status), Package(id, size, type), LockerSlotAssignment(codeHash, expiresAt).\n2. Strategies: AllocationStrategy (BestFitSmallest, NearestAccessible) + ExpiryPolicy.\n3. Concurrency: lock per location or atomic compare-and-set on CompartmentStatus.\n4. Security: store salted hash of OTP, rate-limit kiosk retries, optional offline TOTP / asymmetric signed token for connectivity loss.`,
    expectedKeywords: ['best-fit', 'state', 'compartment', 'otp', 'expir', 'solid', 'strategy', 'notification', 'rate limit', 'lock', 'hash', 'return'],
  },
  {
    id: 'rep-uber-eats-hld',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'HLD: Design Uber Eats Homepage, Geo-Search & Top Dishes',
    difficulty: 'Hard',
    recency: '2025 Reported',
    reportedCompany: 'Uber',
    askedInCompanies: ['Uber', 'Swiggy', 'Zomato', 'DoorDash'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/post/7182332/',
    sourceNote: 'Reported directly in Uber SDE-2 (L4 Bangalore) Round 3 HLD interview on LeetCode Discuss (2025).',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Uber, Swiggy, Zomato, DoorDash style',
    domains: ['backend', 'fullstack', 'sde'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['HLD', 'Geohashing', 'H3', 'Caching', 'Analytics'],
    prompt: `Design the backend architecture for the **Uber Eats / Swiggy Homepage** serving **20M DAU** browsing nearby open restaurants, search/filter results, and real-time **"Most Ordered Nearby"** badges.

Cover:
1. **Location-based Restaurant Search**: How **Geohash / H3 / QuadTree** indexes nearby open restaurants with SLA < 150ms p95.
2. **APIs & Data Model**: SQL vs NoSQL choices for Restaurants, Menus, Dishes, and Orders.
3. **Caching & Read Scaling**: Multi-layer caching for hyperlocal homepage feeds (handling sudden rain/dinner surges without cache stampede).
4. **Live Trending Metrics Pipeline**: Computing *Most Ordered Restaurant*, *Most Ordered Dish*, and *Orders per Restaurant* in near real-time (Kafka + Flink / sliding window).`,
    constraints: [
      'Homepage P95 < 150ms at peak dinner traffic (~50k read RPS)',
      'Only show restaurants currently OPEN and within delivery radius',
    ],
    examples: [
      {
        input: 'GET /v1/homepage?lat=12.97&lng=77.59&cuisine=biryani&sort=popular',
        output: 'Ranked restaurants merged with live availability + cached menus + trending badge',
      },
    ],
    hints: [
      'Separate slow-changing static metadata (restaurant name, menu -> CDN/Redis) from fast-changing signals (open/closed, ETA, surge -> hot KV store).',
      'Bucket users into H3 cells (resolution ~7–8) so nearby users share the same cache key instead of caching unique (lat, lng) floats!',
    ],
    starterCode: {
      pseudocode: `// Read Path:\n// Client -> API GW -> Homepage Aggregator -> [H3 GeoIndex (ES/Redis)] + [Menu Cache] + [Trending Counters] + [Availability/ETA]\n// Write / Analytics Path:\n// Orders -> Kafka -> Stream Aggregator (Flink/Spark 1h sliding window) -> Redis Sorted Sets / OLAP`,
    },
    followUps: [
      'Why does caching by raw `(lat, lng)` achieve near-0% hit rate, and how does H3 cell snapping solve it?',
      'How do you gracefully degrade when the personalization/ML ranking service times out?',
    ],
    referenceApproach: `1. Geo-Index: H3 hex cell or Geohash prefix in Elasticsearch / Redis GEO for fast radius search + open/cuisine filtering.\n2. Storage: Postgres for Restaurants/Menus (strong consistency), Cassandra/DynamoDB or sharded Postgres for Orders, Elasticsearch for search/filters, Redis Sorted Sets for cell-level trending.\n3. Caching: Snap user lat/lng to H3 cell key + CDN for images; separate static menu cache from volatile availability/ETA overlay.\n4. Trending Pipeline: Kafka order events -> Flink tumbling/sliding window -> Redis ZSET (top restaurants/dishes per city/cell).\n5. Resilience: fallback to non-personalized popularity list if ML ranker exceeds timeout budget.`,
    expectedKeywords: ['h3', 'geohash', 'elasticsearch', 'redis', 'sql', 'nosql', 'kafka', 'flink', 'cache', 'sorted set', 'fallback', 'latency', 'cell'],
  },
  {
    id: 'rep-atlassian-sheets-hld',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'HLD: Design a Collaborative Spreadsheet (Google Sheets / Excel)',
    difficulty: 'Hard',
    recency: 'Jul 2025 Reported',
    reportedCompany: 'Atlassian',
    askedInCompanies: ['Atlassian', 'Google', 'Microsoft', 'Notion'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/interview-experiences/atlassian-interview-experience-for-sde/',
    sourceNote: 'Reported in Atlassian SDE System Design interview experience on GeeksforGeeks (July 2025).',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Atlassian, Google, Microsoft, Notion style',
    domains: ['fullstack', 'backend', 'frontend', 'sde'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['HLD', 'CRDT / OT', 'Sparse Storage', 'Formula DAG'],
    prompt: `Design a real-time collaborative **cloud spreadsheet** (like Google Sheets / Excel Online) supporting **millions of sheets**, up to **1M cells per sheet** (mostly sparse!), live formulas (\`=SUM(A1:A100)\`), and **100 concurrent editors** on the same sheet.

Address:
1. **Sparse Data Model & Storage**: How to store cells efficiently without allocating empty rows/columns, plus snapshot + append-only operation log.
2. **Real-Time Collaboration & Conflict Resolution**: WebSockets + **OT vs. CRDT** when two users edit cell \`B4\` or insert Row 5 simultaneously.
3. **Formula Dependency Graph**: Incremental recalculation DAG and **circular reference detection** (\`A1 -> B1 -> A1\`).
4. **Access Control, History & Large-Grid Rendering**: Viewport windowing, version rollback, and permissions.`,
    constraints: [
      'Cell edit propagation < 200ms p95 across collaborators',
      'Formula updates must recalculate only dependent cells (never entire sheet)',
    ],
    examples: [
      {
        input: 'User A inserts Row 2 while User B writes "=A5+10"',
        output: 'OT/CRDT shifts formula reference consistently to "=A6+10"',
      },
    ],
    hints: [
      'Use sparse cell addressing (sheet_id, row_id, col_id) with logical immutable RowIDs/ColIDs rather than integer indices to make insert-row clean!',
      'Maintain an in-memory dependency graph + topological recalculation on formula edits.',
    ],
    starterCode: {
      pseudocode: `// Sync Flow:\n// Client (local DAG + Canvas grid) <-> WS Gateway <-> Sheet Coordinator (single-writer/sharded per sheetId)\n//   -> Op Log (Kafka/DB) -> Periodic Snapshots (S3/Blob)\n//   -> Sparse Cell Table (sheet_id, row_uid, col_uid, raw_value, formula, version)`,
    },
    followUps: [
      'Why do logical Row/Column IDs (fractional indexing / linked IDs) beat raw integer row numbers during concurrent row insertions?',
      'What happens when a single cell formula triggers a chain of 50,000 downstream recalculations?',
    ],
    referenceApproach: `1. Storage: Sparse table keyed by (sheet_id, row_uid, col_uid) + immutable op-log + periodic compressed snapshots for fast load & undo/version history.\n2. Collaboration: Route editors of the same sheet to a sticky Sheet Coordinator (consistent hashing) using WS. Compare OT (great central ordering, complex transforms) vs CRDT/LWW per cell + fractional row/col ordering.\n3. Formulas: Build dependency DAG; detect cycles via DFS/Kahn before committing; incrementally recompute downstream dirty subgraph.\n4. Frontend: Canvas/virtualized viewport rendering fetching only visible chunks + optimistic local evaluation.`,
    expectedKeywords: ['sparse', 'ot', 'crdt', 'websocket', 'dag', 'cycle', 'snapshot', 'op-log', 'fractional', 'virtual', 'sticky', 'consistent hash'],
  },
  {
    id: 'rep-amazon-sliding-max',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Maximum in Every Sliding Window of Size K',
    difficulty: 'Medium-Hard',
    recency: 'Reported',
    reportedCompany: 'Amazon',
    askedInCompanies: ['Amazon', 'Google', 'Microsoft', 'Flipkart'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://www.naukri.com/code360/interview-experiences/amazon/amazon-interview-experience-feb-2021-exp-0-2-years-2',
    sourceNote: 'Frequently asked SDE-1/SDE-2 problem reported on Coding Ninjas / Naukri Code360 Amazon interview logs.',
    companyStyles: ['faang', 'indian_product'],
    companiesHint: 'Amazon, Google, Microsoft, Flipkart style',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['Monotonic Deque', 'Sliding Window', 'O(N)', 'Array'],
    prompt: `Given an integer array \`nums\` and window size \`k\`, return an array containing the **maximum value in each contiguous window** of size \`k\` as it slides from left to right.

Requirements:
1. Contrast the brute-force O(N·K) and max-heap O(N log K) approaches with the optimal **O(N) Monotonic Decreasing Deque** approach.
2. Explain clearly why each element is pushed and popped **at most once** (amortized O(1) per index).
3. Handle edge cases: \`k = 1\`, \`k = nums.length\`, empty array, negative numbers, and duplicate maximum values.`,
    constraints: [
      '1 ≤ nums.length ≤ 10^5',
      '1 ≤ k ≤ nums.length',
      'Target O(N) time and O(K) space',
    ],
    examples: [
      {
        input: 'nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3',
        output: '[3, 3, 5, 5, 6, 7]',
      },
    ],
    hints: [
      'Store **indices** (not just values) inside the deque so you can expire indices <= i - k from the front.',
      'Before pushing index i at the back, pop all indices whose value <= nums[i] so values stay strictly decreasing.',
    ],
    starterCode: {
      javascript: `function maxSlidingWindow(nums, k) {\n  // Store indices in monotonic decreasing deque\n  const dq = []; // front = index of max\n  const res = [];\n  return res;\n}`,
      python: `from collections import deque\n\ndef max_sliding_window(nums: list[int], k: int) -> list[int]:\n    dq = deque()\n    res = []\n    return res`,
    },
    followUps: [
      'Why do we pop from the back when `nums[dq.back] <= nums[i]` instead of strictly `<`?',
      'If `nums` is an unbounded real-time telemetry stream (100k events/sec), how does memory scale?',
    ],
    referenceApproach: `1. Maintain deque of indices whose corresponding values are strictly decreasing from front to back.\n2. For i in 0..n-1:\n   - Remove front if dq[0] <= i - k (outside current window).\n   - While back has value <= nums[i], pop back.\n   - Push i to back.\n   - If i >= k - 1, append nums[dq[0]] to result.\n3. Time: O(N) since every index enters and exits deque at most once. Space: O(K).`,
    expectedKeywords: ['deque', 'monotonic', 'o(n)', 'indices', 'o(k)', 'expire', 'pop', 'amortized', 'duplicate', 'negative'],
  },
];

// Default company & source enrichment lookup so EVERY question in QUESTION_BANK
// carries verified community tags and source links for filtering and display.
const DEFAULT_METADATA = {
  'dsa-lru-ttl': {
    roundCategory: 'dsa',
    askedInCompanies: ['Amazon', 'Flipkart', 'Swiggy', 'Datadog', 'FamPay'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/post/7537531/fampay-sde-2-2026-rejected-by-anonymous_-4ymx/',
    sourceNote: 'Key-value / LRU with TTL is widely reported across 2025–2026 LeetCode Discuss backend & SDE-2 loops.',
  },
  'dsa-merge-k-intervals': {
    roundCategory: 'dsa',
    askedInCompanies: ['Google', 'Amazon', 'Microsoft', 'PhonePe'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/7407012/',
    sourceNote: 'Intervals greedy & room allocation are frequently reported in Amazon & Google SDE-1/2 rounds.',
  },
  'dsa-task-scheduler-dag': {
    roundCategory: 'dsa',
    askedInCompanies: ['Google', 'Uber', 'Atlassian', 'Stripe'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/7414988/',
    sourceNote: 'Dependency graph / topological sort scheduling is a staple Big Tech graph interview pattern.',
  },
  'dsa-frontend-debounce-promise': {
    roundCategory: 'dsa',
    askedInCompanies: ['Stripe', 'Atlassian', 'Flipkart', 'Airbnb'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/compensation/6464023/Frontend-Interview-Prep%3A-Machine-Coding-and-System-Design-for-Top-Companies/',
    sourceNote: 'Async concurrency control & cancellation are core frontend/fullstack coding screen prompts.',
  },
  'dsa-ml-topk-cosine': {
    roundCategory: 'dsa',
    askedInCompanies: ['Google', 'Amazon', 'Flipkart', 'OpenAI'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/6010240/Google-MLEor-L6or-Interview-Experience-and-Resources-for-preparation/',
    sourceNote: 'Streaming top-K retrieval & vector similarity fundamentals are staples in 2025–2026 ML/AI loops.',
  },
  'dsa-sliding-window-logs': {
    roundCategory: 'dsa',
    askedInCompanies: ['Google', 'Amazon', 'Microsoft', 'Flipkart'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-i-off-campus-2025/',
    sourceNote: 'Sliding window subarray/substring problems are heavily reported in Intern & SDE-1 rounds on GFG.',
  },
  'prac-rate-limiter': {
    roundCategory: 'practical_coding',
    askedInCompanies: ['Stripe', 'Razorpay', 'Datadog', 'Cloudflare'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/post/6774605/amazon-sde-2-interview-experience-by-ano-zljs/',
    sourceNote: 'Token bucket & API rate limiting appear frequently in backend coding and design rounds.',
  },
  'prac-react-typeahead': {
    roundCategory: 'practical_coding',
    askedInCompanies: ['Swiggy', 'Zomato', 'Atlassian', 'Meta'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/compensation/6464023/Frontend-Interview-Prep%3A-Machine-Coding-and-System-Design-for-Top-Companies/',
    sourceNote: 'Debounced race-free search typeahead is a signature frontend machine coding & debugging question.',
  },
  'prac-sql-webhook-idempotency': {
    roundCategory: 'practical_coding',
    askedInCompanies: ['Stripe', 'Razorpay', 'PhonePe', 'CRED'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://www.naukri.com/code360/interview-experiences/razorpay',
    sourceNote: 'Idempotent payment processing & outbox patterns are heavily tested at fintech product companies.',
  },
  'prac-intern-api-bug': {
    roundCategory: 'practical_coding',
    askedInCompanies: ['Razorpay', 'Swiggy', 'Atlassian', 'Shopify'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/6651036/',
    sourceNote: 'CRUD/REST endpoint validation & pagination tasks are commonly reported in Razorpay & startup screens.',
  },
  'lld-splitwise': {
    roundCategory: 'machine_coding',
    askedInCompanies: ['Flipkart', 'Swiggy', 'PhonePe', 'CRED', 'Meesho'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/interview-experiences/flipkart-interview-experience-for-sde-2-3-5-years-experienced/',
    sourceNote: 'One of the most frequently reported machine coding problems across Indian product companies.',
  },
  'lld-parking-lot': {
    roundCategory: 'lld',
    askedInCompanies: ['Amazon', 'Flipkart', 'Microsoft', 'Zomato'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://www.naukri.com/code360/library/sde-2-role-at-amazon',
    sourceNote: 'Classic multi-floor LLD & concurrency problem featured in Amazon & Flipkart SDE-1/2 rounds.',
  },
  'lld-ui-kanban': {
    roundCategory: 'machine_coding',
    askedInCompanies: ['Atlassian', 'Flipkart', 'Swiggy', 'Linear'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-question/5013052/Flipkart-UI-2-Machine-coding-question/',
    sourceNote: 'Complex interactive UI state & normalized board architecture reflect UI-2 machine coding rounds.',
  },
  'hld-notification-system': {
    roundCategory: 'system_design',
    askedInCompanies: ['Amazon', 'Swiggy', 'Flipkart', 'Uber'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/post/7193626/uber-sde-2-backend-interview-exp-by-anon-i2r9/',
    sourceNote: 'Multi-channel notification & priority queuing is one of the top HLD rounds across Big Tech & India Product.',
  },
  'hld-rag-assistant': {
    roundCategory: 'system_design',
    askedInCompanies: ['Google', 'Microsoft', 'Atlassian', 'OpenAI'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/6010240/Google-MLEor-L6or-Interview-Experience-and-Resources-for-preparation/',
    sourceNote: 'Enterprise RAG, hybrid retrieval & ACL grounding are leading 2025–2026 ML/AI system design topics.',
  },
  'hld-realtime-collab-feed': {
    roundCategory: 'system_design',
    askedInCompanies: ['Swiggy', 'Zomato', 'Uber', 'DoorDash'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/7197132/',
    sourceNote: 'Real-time GPS tracking & rider fan-out appear repeatedly in Swiggy, Zomato & Uber HLD reports.',
  },
  'hld-frontend-design-system': {
    roundCategory: 'system_design',
    askedInCompanies: ['Datadog', 'Meta', 'Stripe', 'Razorpay'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/compensation/6464023/Frontend-Interview-Prep%3A-Machine-Coding-and-System-Design-for-Top-Companies/',
    sourceNote: 'High-frequency dashboard architecture & CWV optimization represent Frontend System Design rounds.',
  },
  'dd-ml-llm-finetune-eval': {
    roundCategory: 'domain_deep_dive',
    askedInCompanies: ['Google', 'Amazon', 'Flipkart', 'Microsoft'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/category/experiences/interview-experiences/',
    sourceNote: 'RAG vs fine-tuning trade-offs & offline eval are core questions in 2025–2026 AI/ML interviews.',
  },
  'dd-backend-db-indexing': {
    roundCategory: 'domain_deep_dive',
    askedInCompanies: ['Razorpay', 'PhonePe', 'Stripe', 'Amazon'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://www.naukri.com/code360/interview-experiences/razorpay',
    sourceNote: 'Query plan tuning, partial indexes & MVCC isolation levels are staples in fintech backend rounds.',
  },
  'dd-frontend-browser-perf': {
    roundCategory: 'domain_deep_dive',
    askedInCompanies: ['Zomato', 'Swiggy', 'Google', 'Atlassian'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://thita.ai/blog/take-homes/zomato-take-home-assignment',
    sourceNote: 'JS Event Loop, rendering pipeline & React reconciliation were reported in 2025 UI rounds.',
  },
  'dd-devops-incident': {
    roundCategory: 'domain_deep_dive',
    askedInCompanies: ['Datadog', 'Google', 'Amazon', 'Razorpay'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-i-off-campus-2025/',
    sourceNote: 'Low-CPU/high-latency incident debugging tests SRE and senior backend production judgment.',
  },
  'dd-fullstack-auth-csrf': {
    roundCategory: 'domain_deep_dive',
    askedInCompanies: ['Stripe', 'CRED', 'Razorpay', 'Meta'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/6651280/',
    sourceNote: 'Session security, XSS/CSRF/CORS & token rotation are standard full-stack deep-dive questions.',
  },
  'dd-ml-train-serve-skew': {
    roundCategory: 'domain_deep_dive',
    askedInCompanies: ['Amazon', 'Flipkart', 'Swiggy', 'Google'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/category/experiences/interview-experiences/',
    sourceNote: 'Imbalanced classification metrics, leakage & train-serve skew recur in ML Engineer screens.',
  },
  'beh-disagreement-ownership': {
    roundCategory: 'behavioral',
    askedInCompanies: ['Amazon', 'Google', 'Flipkart', 'Stripe', 'Atlassian'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-i-off-campus-2025/',
    sourceNote: 'Conflict resolution, Dive Deep & ownership stories are explicitly required in Amazon LP & HM rounds.',
  },
  'beh-ambiguity-leadership': {
    roundCategory: 'behavioral',
    askedInCompanies: ['Google', 'Meta', 'Amazon', 'PhonePe', 'Stripe'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/post/8597814/stripe-interview-experience-by-anonymous-fhk5/',
    sourceNote: 'Ambiguous high-impact project deep-dives anchor senior+ HM and Bar Raiser rounds.',
  },
};

export const ROUND_BANK_CATEGORIES = [
  { id: 'all', label: 'All Rounds' },
  { id: 'dsa', label: 'DSA & Algorithms' },
  { id: 'machine_coding', label: 'Machine Coding' },
  { id: 'lld', label: 'Low-Level Design (LLD)' },
  { id: 'system_design', label: 'High-Level Design (HLD)' },
  { id: 'practical_coding', label: 'Practical Coding' },
  { id: 'domain_deep_dive', label: 'Domain Deep-Dive' },
  { id: 'behavioral', label: 'Behavioral / HM' },
];

// Merge extended curated banks (total 64 real-reported questions across 12 platforms)
QUESTION_BANK.push(...EXTRA_QUESTIONS, ...SOURCE_EXPANSION_QUESTIONS);

// Enrich every question once on load so all views have guaranteed tags & source links
QUESTION_BANK.forEach((q) => {
  const meta = DEFAULT_METADATA[q.id];
  if (meta) {
    q.roundCategory = q.roundCategory || meta.roundCategory;
    q.askedInCompanies = q.askedInCompanies || meta.askedInCompanies;
    q.sourcePlatform = q.sourcePlatform || meta.sourcePlatform;
    q.sourceUrl = q.sourceUrl || meta.sourceUrl;
    q.sourceNote = q.sourceNote || meta.sourceNote;
  } else {
    q.roundCategory = q.roundCategory || (q.type === 'lld' ? 'lld' : q.type);
    if (!q.askedInCompanies) {
      q.askedInCompanies = q.reportedCompany ? [q.reportedCompany] : ['Top Tech'];
    }
    q.sourcePlatform = q.sourcePlatform || 'Community Report';
  }
});

export function getAllAskedCompanies() {
  const set = new Set();
  QUESTION_BANK.forEach((q) => (q.askedInCompanies || []).forEach((c) => set.add(c)));
  return [...set].sort();
}

export function getAllSourcePlatforms() {
  const set = new Set();
  QUESTION_BANK.forEach((q) => q.sourcePlatform && set.add(q.sourcePlatform));
  return [...set].sort();
}

/**
 * Selects a well-matched question for a given round configuration while avoiding repeats.
 * Prioritizes exact target company matches when a company name is provided.
 */
export function selectQuestionForRound({ roundType, roleId, domainId, companyTrackId, companyName = '', usedIds = [] }) {
  const candidates = QUESTION_BANK.filter((q) => q.type === roundType && !usedIds.includes(q.id));
  const companyLower = companyName.trim().toLowerCase();

  const scored = candidates.map((q) => {
    let score = 0;
    if (companyLower) {
      const askedMatch = (q.askedInCompanies || []).some((c) => c.toLowerCase().includes(companyLower));
      if ((q.reportedCompany || '').toLowerCase().includes(companyLower)) score += 14;
      else if (askedMatch) score += 10;
      else if ((q.companiesHint || '').toLowerCase().includes(companyLower)) score += 6;
    }
    if ((q.domains || []).includes(domainId)) score += 5;
    if ((q.roles || []).includes(roleId)) score += 4;
    if ((q.companyStyles || []).includes(companyTrackId)) score += 3;
    score += Math.random() * 1.2;
    return { q, score };
  });

  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 0) return scored[0].q;

  return QUESTION_BANK.find((q) => q.type === roundType) || QUESTION_BANK[0];
}


