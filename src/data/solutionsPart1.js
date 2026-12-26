export const SOLUTIONS_PART_1 = {
  'dsa-lru-ttl': {
    timeComplexity: 'O(1) amortized (get & put)',
    spaceComplexity: 'O(capacity)',
    summary: 'Hash map for O(1) lookup paired with a doubly linked list (dummy head/tail) for O(1) LRU promotion and eviction, with lazy per-key TTL expiration.',
    edgeCases: [
      'capacity <= 0 should safely ignore puts and return -1 on gets.',
      'Re-inserting an existing key updates its value and expiry without changing cache size.',
      'Expired key accessed via get(key) must be unlinked and deleted immediately so it frees capacity.',
      'Under high concurrency, get() mutates list pointers — prefer sharded mutexes over a naive RWLock.',
    ],
    code: {
      javascript: `class Node {
  constructor(key = null, value = null, expiresAt = Infinity) {
    this.key = key;
    this.value = value;
    this.expiresAt = expiresAt;
    this.prev = null;
    this.next = null;
  }
}

class LRUCache {
  constructor(capacity) {
    this.capacity = Math.max(0, capacity);
    this.map = new Map();
    // Dummy sentinel head (MRU) and tail (LRU) eliminate null-pointer checks
    this.head = new Node();
    this.tail = new Node();
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  _remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
    node.prev = null;
    node.next = null;
  }

  _addFront(node) {
    node.next = this.head.next;
    node.prev = this.head;
    this.head.next.prev = node;
    this.head.next = node;
  }

  _moveToFront(node) {
    this._remove(node);
    this._addFront(node);
  }

  _evictOne(nowMs) {
    // Prefer evicting an already-expired tail-side entry first (bounded sample for O(1))
    let curr = this.tail.prev;
    let checked = 0;
    while (curr !== this.head && checked < 8) {
      if (curr.expiresAt <= nowMs) {
        const toDelete = curr;
        this._remove(toDelete);
        this.map.delete(toDelete.key);
        return;
      }
      curr = curr.prev;
      checked += 1;
    }
    const lru = this.tail.prev;
    if (lru !== this.head) {
      this._remove(lru);
      this.map.delete(lru.key);
    }
  }

  get(key, nowMs = Date.now()) {
    const node = this.map.get(key);
    if (!node) return -1;
    if (node.expiresAt <= nowMs) {
      this._remove(node);
      this.map.delete(key);
      return -1;
    }
    this._moveToFront(node);
    return node.value;
  }

  put(key, value, ttlMs = null, nowMs = Date.now()) {
    if (this.capacity === 0) return;
    const expiresAt = ttlMs && ttlMs > 0 ? nowMs + ttlMs : Infinity;

    if (this.map.has(key)) {
      const node = this.map.get(key);
      node.value = value;
      node.expiresAt = expiresAt;
      this._moveToFront(node);
      return;
    }

    if (this.map.size >= this.capacity) {
      this._evictOne(nowMs);
    }

    const node = new Node(key, value, expiresAt);
    this._addFront(node);
    this.map.set(key, node);
  }
}`,
      python: `import math

class Node:
    def __init__(self, key=None, value=None, expires_at=math.inf):
        self.key = key
        self.value = value
        self.expires_at = expires_at
        self.prev = None
        self.next = None

class LRUCache:
    def __init__(self, capacity: int):
        self.capacity = max(0, capacity)
        self.map = {}
        self.head, self.tail = Node(), Node()
        self.head.next = self.tail
        self.tail.prev = self.head

    def _remove(self, node: Node) -> None:
        node.prev.next = node.next
        node.next.prev = node.prev

    def _add_front(self, node: Node) -> None:
        node.next = self.head.next
        node.prev = self.head
        self.head.next.prev = node
        self.head.next = node

    def _evict_one(self, now_ms: int) -> None:
        curr, checked = self.tail.prev, 0
        while curr is not self.head and checked < 8:
            if curr.expires_at <= now_ms:
                self._remove(curr)
                self.map.pop(curr.key, None)
                return
            curr = curr.prev
            checked += 1
        lru = self.tail.prev
        if lru is not self.head:
            self._remove(lru)
            self.map.pop(lru.key, None)

    def get(self, key, now_ms: int) -> int:
        node = self.map.get(key)
        if not node:
            return -1
        if node.expires_at <= now_ms:
            self._remove(node)
            del self.map[key]
            return -1
        self._remove(node)
        self._add_front(node)
        return node.value

    def put(self, key, value, ttl_ms=None, now_ms: int = 0) -> None:
        if self.capacity == 0:
            return
        expires_at = now_ms + ttl_ms if ttl_ms and ttl_ms > 0 else math.inf
        if key in self.map:
            node = self.map[key]
            node.value = value
            node.expires_at = expires_at
            self._remove(node)
            self._add_front(node)
            return
        if len(self.map) >= self.capacity:
            self._evict_one(now_ms)
        node = Node(key, value, expires_at)
        self._add_front(node)
        self.map[key] = node`,
    },
    followUpAnswers: [
      'Cache stampede: use single-flight request coalescing (one loader fetches while concurrent callers wait on the promise), probabilistic early expiration, or stale-while-revalidate serving.',
      'Concurrency: shard the cache into 16/64 independent LRU segments by hash(key) to cut lock contention sharply. Plain RWLock breaks because get() reorders the linked list.',
    ],
  },

  'dsa-merge-k-intervals': {
    timeComplexity: 'O(N log N)',
    spaceComplexity: 'O(N)',
    summary: 'Sort meetings by start time (keeping original indices) and use a min-heap ordered by effective room free time (end + buffer) to greedily reuse the earliest available room.',
    edgeCases: [
      'Empty input returns { rooms: 0, assignments: [] }.',
      'Back-to-back [0, 30] and [30, 60]: freeAt <= start reuses the room when buffer = 0, but needs a 2nd room when buffer > 0.',
      'Always save original indices before sorting so assignments map back to the caller’s input order.',
    ],
    code: {
      javascript: `class MinHeap {
  constructor() { this.data = []; }
  get size() { return this.data.length; }
  peek() { return this.data[0]; }
  push(item) {
    this.data.push(item);
    let i = this.data.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.data[p][0] <= this.data[i][0]) break;
      [this.data[p], this.data[i]] = [this.data[i], this.data[p]];
      i = p;
    }
  }
  pop() {
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length) {
      this.data[0] = last;
      let i = 0;
      while (true) {
        let smallest = i;
        const l = 2 * i + 1, r = 2 * i + 2;
        if (l < this.data.length && this.data[l][0] < this.data[smallest][0]) smallest = l;
        if (r < this.data.length && this.data[r][0] < this.data[smallest][0]) smallest = r;
        if (smallest === i) break;
        [this.data[i], this.data[smallest]] = [this.data[smallest], this.data[i]];
        i = smallest;
      }
    }
    return top;
  }
}

function allocateRooms(intervals, buffer = 0) {
  if (!intervals.length) return { rooms: 0, assignments: [] };
  const sorted = intervals
    .map(([start, end], idx) => ({ start, end, idx }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const heap = new MinHeap(); // [freeAt, roomId]
  const assignments = new Array(intervals.length);
  let nextRoomId = 0;

  for (const m of sorted) {
    let roomId;
    if (heap.size > 0 && heap.peek()[0] <= m.start) {
      [, roomId] = heap.pop();
    } else {
      roomId = nextRoomId++;
    }
    assignments[m.idx] = roomId;
    heap.push([m.end + buffer, roomId]);
  }

  return { rooms: nextRoomId, assignments };
}`,
      python: `import heapq

def allocate_rooms(intervals: list[list[int]], buffer: int = 0):
    if not intervals:
        return 0, []
    indexed = sorted((s, e, i) for i, (s, e) in enumerate(intervals))
    heap = []  # (free_at, room_id)
    assignments = [0] * len(intervals)
    next_room = 0

    for start, end, orig_idx in indexed:
        if heap and heap[0][0] <= start:
            _, room_id = heapq.heappop(heap)
        else:
            room_id = next_room
            next_room += 1
        assignments[orig_idx] = room_id
        heapq.heappush(heap, (end + buffer, room_id))

    return next_room, assignments`,
    },
    followUpAnswers: [
      'VIP rooms / capacity matching: maintain available rooms grouped by capacity tier (or a balanced BST / min-heap per room size) so each booking selects the smallest compatible free room.',
      'Real-time stream without global sort: handle bookings online with an interval tree / TreeMap ordered by start time checking predecessor/successor overlap in O(log N).',
    ],
  },

  'dsa-task-scheduler-dag': {
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    summary: 'Deduplicate directed edges, run Kahn’s BFS topological sort while propagating longest-path earliest finish DP times, and detect cycles if processedCount < N.',
    edgeCases: [
      'Duplicate edges must be deduplicated before incrementing indegree[].',
      'Disconnected DAG components all start in the initial indegree-0 queue.',
      'If order.length < N, run 3-color DFS (unvisited/visiting/done) to extract the exact circular dependency path.',
    ],
    code: {
      javascript: `function scheduleBuild(durations, edges) {
  const n = durations.length;
  const adj = Array.from({ length: n }, () => []);
  const indegree = new Array(n).fill(0);
  const seenEdges = new Set();

  for (const [u, v] of edges) {
    const key = \`\${u}:\${v}\`;
    if (seenEdges.has(key)) continue;
    seenEdges.add(key);
    adj[u].push(v);
    indegree[v] += 1;
  }

  const earliestFinish = durations.slice();
  const queue = [];
  for (let i = 0; i < n; i++) {
    if (indegree[i] === 0) queue.push(i);
  }

  const order = [];
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    order.push(u);
    for (const v of adj[u]) {
      if (earliestFinish[u] + durations[v] > earliestFinish[v]) {
        earliestFinish[v] = earliestFinish[u] + durations[v];
      }
      indegree[v] -= 1;
      if (indegree[v] === 0) queue.push(v);
    }
  }

  if (order.length < n) {
    const cycle = findCycle(n, adj);
    throw new Error(\`Circular dependency detected: \${cycle.join(' -> ')}\`);
  }

  return {
    minTime: Math.max(0, ...earliestFinish),
    order,
  };
}

function findCycle(n, adj) {
  const state = new Array(n).fill(0); // 0=unvisited, 1=visiting, 2=done
  const parent = new Array(n).fill(-1);
  for (let start = 0; start < n; start++) {
    if (state[start] !== 0) continue;
    const stack = [[start, 0]];
    state[start] = 1;
    while (stack.length) {
      const top = stack[stack.length - 1];
      const [u, idx] = top;
      if (idx < adj[u].length) {
        top[1] += 1;
        const v = adj[u][idx];
        if (state[v] === 1) {
          const cycle = [v];
          for (let cur = u; cur !== v && cur !== -1; cur = parent[cur]) cycle.push(cur);
          cycle.push(v);
          return cycle.reverse();
        }
        if (state[v] === 0) {
          parent[v] = u;
          state[v] = 1;
          stack.push([v, 0]);
        }
      } else {
        state[u] = 2;
        stack.pop();
      }
    }
  }
  return [];
}`,
      python: `from collections import deque

def schedule_build(durations: list[int], edges: list[list[int]]):
    n = len(durations)
    adj = [[] for _ in range(n)]
    indegree = [0] * n
    seen = set()

    for u, v in edges:
        if (u, v) in seen:
            continue
        seen.add((u, v))
        adj[u].append(v)
        indegree[v] += 1

    earliest = durations[:]
    q = deque(i for i in range(n) if indegree[i] == 0)
    order = []

    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            earliest[v] = max(earliest[v], earliest[u] + durations[v])
            indegree[v] -= 1
            if indegree[v] == 0:
                q.append(v)

    if len(order) < n:
        raise ValueError("Circular dependency detected in task graph")

    return max(earliest, default=0), order`,
    },
    followUpAnswers: [
      'Fixed W workers makespan scheduling is NP-hard; real CI systems (Bazel/Buildkite) prioritize ready tasks by Critical Path (longest remaining downstream duration).',
      'Critical path nodes: run a backward pass computing latestStart[u]; any task where earliestFinish[u] === latestFinish[u] (zero slack) delays the whole build if slipped.',
    ],
  },

  'dsa-frontend-debounce-promise': {
    timeComplexity: 'O(N) scheduling overhead',
    spaceComplexity: 'O(N) results array + O(limit) active promises',
    summary: 'Spawn min(limit, tasks.length) async workers that claim nextIndex++ synchronously before awaiting, preserving output order with AbortSignal cancellation and exponential backoff with jitter.',
    edgeCases: [
      'Empty tasks array returns [] immediately; limit <= 0 throws a clear validation error.',
      'Already-aborted AbortSignal skips starting any task and marks entries rejected with AbortError.',
      'Wait sleep timers must listen to AbortSignal so cancellation resolves immediately instead of leaking timers.',
    ],
    code: {
      javascript: `function sleepWithAbort(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason || new DOMException('Aborted', 'AbortError'));
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason || new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function runWithLimit(tasks, limit, options = {}) {
  const { retries = 0, baseDelayMs = 100, signal, taskTimeoutMs = 0 } = options;
  if (!Array.isArray(tasks) || tasks.length === 0) return [];
  if (limit < 1) throw new RangeError('limit must be >= 1');

  const results = new Array(tasks.length);
  let nextIndex = 0;

  async function executeWithRetry(taskFn) {
    let lastError;
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (signal?.aborted) throw signal.reason || new DOMException('Aborted', 'AbortError');
      try {
        if (taskTimeoutMs > 0) {
          return await Promise.race([
            taskFn(signal),
            new Promise((_, rej) => setTimeout(() => rej(new Error('Task timeout')), taskTimeoutMs)),
          ]);
        }
        return await taskFn(signal);
      } catch (err) {
        lastError = err;
        if (signal?.aborted || attempt === retries) break;
        const expDelay = baseDelayMs * 2 ** attempt;
        const jitter = Math.random() * expDelay * 0.4;
        await sleepWithAbort(expDelay + jitter, signal);
      }
    }
    throw lastError;
  }

  async function worker() {
    while (nextIndex < tasks.length) {
      if (signal?.aborted) {
        const idx = nextIndex++;
        results[idx] = { status: 'rejected', reason: signal.reason || new DOMException('Aborted', 'AbortError') };
        continue;
      }
      const idx = nextIndex++; // captured synchronously before await
      try {
        const value = await executeWithRetry(tasks[idx]);
        results[idx] = { status: 'fulfilled', value };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  }

  const workerCount = Math.min(limit, tasks.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}`,
    },
    followUpAnswers: [
      'Add full jitter (`Math.random() * min(cap, base * 2^attempt)`) to decorrelate retrying clients and prevent synchronized thundering herds.',
      'For hanging tasks without native abort support, race against a timeout promise while also clearing the timeout on settlement to avoid timer leaks.',
    ],
  },

  'dsa-ml-topk-cosine': {
    timeComplexity: 'O(N · D + N log K)',
    spaceComplexity: 'O(K + D)',
    summary: 'Precompute the query L2 norm once, stream documents without storing them, guard zero/NaN norms and dimension mismatches, and maintain a bounded size-K min-heap.',
    edgeCases: [
      'Zero-norm or non-finite query vector returns [] instead of dividing by zero (NaN).',
      'K <= 0 returns []; K > N returns all valid documents sorted descending.',
      'If vectors are pre-L2-normalized offline, cosine similarity simplifies directly to dot product.',
    ],
    code: {
      python: `import heapq
import math
from typing import Iterable, Tuple

def top_k_cosine(
    query: list[float],
    docs_stream: Iterable[Tuple[str, list[float]]],
    k: int,
) -> list[str]:
    if k <= 0 or not query:
        return []

    dim = len(query)
    q_norm_sq = sum(x * x for x in query if math.isfinite(x))
    if q_norm_sq <= 0 or len([x for x in query if math.isfinite(x)]) != dim:
        return []
    q_norm = math.sqrt(q_norm_sq)

    min_heap: list[Tuple[float, str]] = []  # (score, doc_id)

    for doc_id, vec in docs_stream:
        if len(vec) != dim:
            continue
        dot = 0.0
        d_norm_sq = 0.0
        valid = True
        for qv, dv in zip(query, vec):
            if not math.isfinite(dv):
                valid = False
                break
            dot += qv * dv
            d_norm_sq += dv * dv
        if not valid or d_norm_sq <= 0:
            continue

        score = dot / (q_norm * math.sqrt(d_norm_sq))
        if len(min_heap) < k:
            heapq.heappush(min_heap, (score, doc_id))
        elif score > min_heap[0][0]:
            heapq.heapreplace(min_heap, (score, doc_id))

    min_heap.sort(key=lambda pair: pair[0], reverse=True)
    return [doc_id for _, doc_id in min_heap]`,
    },
    followUpAnswers: [
      'Scalar quantization (fp16/int8) cuts RAM 2–4x with minimal recall drop; Product Quantization (PQ) compresses 8–32x at higher recall loss unless reranked with exact vectors.',
      'In HNSW: M sets max bidirectional graph links per node (recall & memory); efSearch tunes search beam width at query time (latency vs. recall).',
    ],
  },

  'prac-rate-limiter': {
    timeComplexity: 'O(1) per request',
    spaceComplexity: 'O(active keys)',
    summary: 'Lazy Token Bucket refill calculated strictly from elapsed time (no background interval loop), returning standard rate-limit headers plus an atomic Redis Lua script for multi-pod API gateways.',
    edgeCases: [
      'Clock moving slightly backward -> clamp elapsedSec with Math.max(0, ...).',
      'Idle keys evicted via TTL to prevent unbounded memory growth.',
      'Distributed race conditions (TOCTOU) prevented by running GET + compute + SET inside one atomic Redis Lua script.',
    ],
    code: {
      javascript: `class TokenBucketLimiter {
  constructor({ capacity, refillRatePerSec, idleTtlMs = 5 * 60_000 }) {
    this.capacity = capacity;
    this.refillRate = refillRatePerSec;
    this.idleTtlMs = idleTtlMs;
    this.buckets = new Map(); // key -> { tokens, lastRefillMs }
  }

  check(key, nowMs = Date.now()) {
    let bucket = this.buckets.get(key);
    if (!bucket || nowMs - bucket.lastRefillMs > this.idleTtlMs) {
      bucket = { tokens: this.capacity, lastRefillMs: nowMs };
    } else {
      const elapsedSec = Math.max(0, (nowMs - bucket.lastRefillMs) / 1000);
      bucket.tokens = Math.min(this.capacity, bucket.tokens + elapsedSec * this.refillRate);
      bucket.lastRefillMs = nowMs;
    }

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      this.buckets.set(key, bucket);
      return {
        allowed: true,
        remaining: Math.floor(bucket.tokens),
        retryAfterSec: 0,
        headers: { 'X-RateLimit-Remaining': String(Math.floor(bucket.tokens)) },
      };
    }

    this.buckets.set(key, bucket);
    const retryAfterSec = Math.max(1, Math.ceil((1 - bucket.tokens) / this.refillRate));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
      headers: {
        'X-RateLimit-Remaining': '0',
        'Retry-After': String(retryAfterSec),
      },
    };
  }
}

/*
-- Atomic Redis Lua Script for Multi-Pod Deployment:
local key = KEYS[1]
local cap = tonumber(ARGV[1])
local rate = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local ttl = tonumber(ARGV[4])
local data = redis.call("HMGET", key, "tokens", "ts")
local tokens = tonumber(data[1]) or cap
local ts = tonumber(data[2]) or now
local elapsed = math.max(0, now - ts) / 1000
tokens = math.min(cap, tokens + elapsed * rate)
local allowed = 0
if tokens >= 1 then tokens = tokens - 1; allowed = 1 end
redis.call("HMSET", key, "tokens", tokens, "ts", now)
redis.call("PEXPIRE", key, ttl)
return { allowed, math.floor(tokens) }
*/`,
    },
    followUpAnswers: [
      'Fail-open for read-only/low-risk endpoints when Redis fails (keep serving users); fail-closed for sensitive auth/OTP/payment mutation routes to block abuse.',
      'Token Bucket allows short bursts cleanly with O(1) memory; Sliding Window Log is exact but stores every timestamp; Sliding Window Counter approximates accurately in O(1) memory.',
    ],
  },

  'prac-react-typeahead': {
    timeComplexity: 'O(1) cache hit',
    spaceComplexity: 'O(maxCacheEntries)',
    summary: 'Eliminate race conditions using AbortController cleanup PLUS a monotonic requestIdRef, add debouncing + bounded LRU caching, ignore AbortError, and wire ARIA combobox keyboard navigation.',
    edgeCases: [
      'Unmount mid-request aborts fetch and skips setState.',
      'AbortError must never surface as a visible error banner.',
      'IME composition events should pause queries until compositionend.',
    ],
    code: {
      javascript: `import { useEffect, useRef, useState } from 'react';

export function useTypeahead(
  query,
  fetchFn,
  { delayMs = 220, minLen = 2, maxCache = 50, cacheTtlMs = 60_000 } = {}
) {
  const [state, setState] = useState({ items: [], loading: false, error: null });
  const cacheRef = useRef(new Map());
  const requestIdRef = useRef(0);

  useEffect(() => {
    const normalized = query.trim().toLowerCase();
    if (normalized.length < minLen) {
      setState({ items: [], loading: false, error: null });
      return undefined;
    }

    const cached = cacheRef.current.get(normalized);
    if (cached && Date.now() - cached.ts < cacheTtlMs) {
      setState({ items: cached.items, loading: false, error: null });
      return undefined;
    }

    const controller = new AbortController();
    const myRequestId = ++requestIdRef.current;

    const timer = setTimeout(async () => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const items = await fetchFn(normalized, { signal: controller.signal });
        if (controller.signal.aborted || myRequestId !== requestIdRef.current) return;

        // Bounded cache eviction (oldest entry)
        if (cacheRef.current.size >= maxCache) {
          const oldestKey = cacheRef.current.keys().next().value;
          cacheRef.current.delete(oldestKey);
        }
        cacheRef.current.set(normalized, { items, ts: Date.now() });
        setState({ items, loading: false, error: null });
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        if (myRequestId === requestIdRef.current) {
          setState({ items: [], loading: false, error: err.message || 'Search failed' });
        }
      }
    }, delayMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, fetchFn, delayMs, minLen, maxCache, cacheTtlMs]);

  return state;
}

/* ARIA Wiring:
<input
  role="combobox"
  aria-expanded={isOpen}
  aria-controls="typeahead-listbox"
  aria-activedescendant={activeIndex >= 0 ? \`opt-\${activeIndex}\` : undefined}
  onKeyDown={handleArrowEnterEscape}
/>
<ul id="typeahead-listbox" role="listbox">
  {items.map((item, i) => (
    <li key={item.id} id={\`opt-\${i}\`} role="option" aria-selected={i === activeIndex}>
      {item.label}
    </li>
  ))}
</ul>
*/`,
    },
    followUpAnswers: [
      'If fetchFn wraps a custom cached Promise or non-abortable SDK, AbortController won’t stop resolution — requestIdRef acts as defense-in-depth ensuring stale data never overwrites state.',
      'Track an `isComposing` ref via onCompositionStart / onCompositionEnd so CJK or Indic input only queries after the character commits.',
    ],
  },

  'prac-sql-webhook-idempotency': {
    timeComplexity: 'O(log N) PK + row lock',
    spaceComplexity: 'O(events + outbox)',
    summary: 'Verify HMAC over raw request bytes with timingSafeEqual, deduplicate inside ONE database transaction via UNIQUE(provider, event_id), lock the payment row with monotonic state guards, and write ledger + outbox atomically.',
    edgeCases: [
      'Duplicate webhook arriving simultaneously on two pods: UNIQUE constraint guarantees exactly one winner commits ledger credit; both return 200 OK.',
      'Out-of-order transition (captured before authorized): monotonic rank check ignores backward downgrade while still recording the audit log.',
    ],
    code: {
      sql: `CREATE TABLE processed_events (
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, event_id)
);

CREATE TABLE payments (
  payment_id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('created', 'authorized', 'captured', 'refunded', 'failed')),
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ledger_entries (
  id BIGSERIAL PRIMARY KEY,
  payment_id TEXT NOT NULL REFERENCES payments(payment_id),
  event_id TEXT NOT NULL UNIQUE,
  direction TEXT NOT NULL CHECK (direction IN ('CREDIT', 'DEBIT')),
  amount_minor BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE outbox_events (
  id BIGSERIAL PRIMARY KEY,
  aggregate_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_outbox_pending ON outbox_events (created_at) WHERE published_at IS NULL;`,
      javascript: `import crypto from 'node:crypto';

const STATUS_RANK = { created: 1, authorized: 2, captured: 3, refunded: 4, failed: 3 };

function verifyHmac(rawBodyBuffer, sigHeader, timestampSec, secret) {
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestampSec));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false; // 5-min replay protection
  const expected = crypto
    .createHmac('sha256', secret)
    .update(\`\${timestampSec}.\`)
    .update(rawBodyBuffer)
    .digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(sigHeader || '', 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function handlePaymentWebhook(req, res, db, secret) {
  if (!verifyHmac(req.rawBody, req.headers['x-sig'], req.headers['x-ts'], secret)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }
  const evt = JSON.parse(req.rawBody.toString('utf8'));
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const ins = await client.query(
      \`INSERT INTO processed_events(provider, event_id, payload)
       VALUES ($1, $2, $3) ON CONFLICT (provider, event_id) DO NOTHING RETURNING event_id\`,
      ['gateway', evt.id, evt]
    );
    if (ins.rowCount === 0) {
      await client.query('COMMIT');
      return res.status(200).json({ ok: true, duplicate: true });
    }

    const { rows } = await client.query(
      'SELECT status, amount_minor FROM payments WHERE payment_id = $1 FOR UPDATE',
      [evt.payment_id]
    );
    const current = rows[0];
    if (current && (STATUS_RANK[evt.next_status] || 0) > (STATUS_RANK[current.status] || 0)) {
      await client.query(
        'UPDATE payments SET status = $1, updated_at = now() WHERE payment_id = $2',
        [evt.next_status, evt.payment_id]
      );
      if (evt.next_status === 'captured') {
        await client.query(
          \`INSERT INTO ledger_entries(payment_id, event_id, direction, amount_minor)
           VALUES ($1, $2, 'CREDIT', $3)\`,
          [evt.payment_id, evt.id, current.amount_minor]
        );
      }
      await client.query(
        \`INSERT INTO outbox_events(aggregate_id, event_type, payload)
         VALUES ($1, $2, $3)\`,
        [evt.payment_id, \`payment.\${evt.next_status}\`, evt]
      );
    }

    await client.query('COMMIT');
    return res.status(200).json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    return res.status(500).json({ error: 'Retryable processing failure' });
  } finally {
    client.release();
  }
}`,
    },
    followUpAnswers: [
      'JSON parsing + re-stringifying alters key order, spacing, and unicode escapes — breaking the HMAC byte digest completely. Always verify against raw request bytes.',
      'Poison messages (schema bug) route to a Dead-Letter Queue (DLQ) for inspection after bounded retries; transient 5xx failures retry with exponential backoff + jitter.',
    ],
  },

  'lld-splitwise': {
    timeComplexity: 'O(P) addExpense · O(N log N) simplifyDebts',
    spaceComplexity: 'O(users + expenses)',
    summary: 'Store all currency in integer minor units (paise/cents), decouple split types behind a Strategy interface (OCP), distribute remainder deterministically, and simplify debts via greedy max-creditor/debtor heaps.',
    edgeCases: [
      '₹100 split equally across 3 users -> [3334, 3333, 3333] paise (exact sum = 10000, zero drift).',
      'PERCENT shares must sum strictly to 10000 basis points (100.00%).',
      'Invariant check: sum of net balances across any group must always equal 0.',
    ],
    code: {
      javascript: `class EqualSplitStrategy {
  computeAndValidate(totalMinor, participants) {
    if (!participants.length) throw new Error('Participants required');
    const base = Math.floor(totalMinor / participants.length);
    let rem = totalMinor % participants.length;
    return participants.map((userId) => ({
      userId,
      amountMinor: base + (rem-- > 0 ? 1 : 0),
    }));
  }
}

class ExactSplitStrategy {
  computeAndValidate(totalMinor, participants, { exactAmounts }) {
    const sum = exactAmounts.reduce((a, b) => a + b, 0);
    if (sum !== totalMinor) throw new Error('Exact amounts must equal total');
    return participants.map((userId, i) => ({ userId, amountMinor: exactAmounts[i] }));
  }
}

class PercentSplitStrategy {
  computeAndValidate(totalMinor, participants, { bpsList }) {
    // Basis points: 10000 = 100.00%
    if (bpsList.reduce((a, b) => a + b, 0) !== 10000) {
      throw new Error('Percentages must sum to 100%');
    }
    const raw = bpsList.map((bps) => Math.floor((totalMinor * bps) / 10000));
    let rem = totalMinor - raw.reduce((a, b) => a + b, 0);
    return participants.map((userId, i) => ({
      userId,
      amountMinor: raw[i] + (rem-- > 0 ? 1 : 0),
    }));
  }
}

class ExpenseService {
  constructor(strategies = {
    EQUAL: new EqualSplitStrategy(),
    EXACT: new ExactSplitStrategy(),
    PERCENT: new PercentSplitStrategy(),
  }) {
    this.strategies = strategies;
    this.groupBalances = new Map(); // groupId -> Map<userId, netMinor>
  }

  _getBalMap(groupId) {
    if (!this.groupBalances.has(groupId)) this.groupBalances.set(groupId, new Map());
    return this.groupBalances.get(groupId);
  }

  addExpense(groupId, payerId, totalMinor, splitType, participants, metadata = {}) {
    if (totalMinor <= 0) throw new Error('Total must be positive');
    const strategy = this.strategies[splitType];
    if (!strategy) throw new Error(\`Unsupported split type: \${splitType}\`);

    const splits = strategy.computeAndValidate(totalMinor, participants, metadata);
    const bal = this._getBalMap(groupId);
    bal.set(payerId, (bal.get(payerId) || 0) + totalMinor);
    for (const s of splits) {
      bal.set(s.userId, (bal.get(s.userId) || 0) - s.amountMinor);
    }
    return splits;
  }

  simplifyDebts(groupId) {
    const bal = this._getBalMap(groupId);
    const creditors = [];
    const debtors = [];
    for (const [userId, amt] of bal.entries()) {
      if (amt > 0) creditors.push({ userId, amt });
      else if (amt < 0) debtors.push({ userId, amt: -amt });
    }
    const settlements = [];
    while (creditors.length && debtors.length) {
      creditors.sort((a, b) => b.amt - a.amt);
      debtors.sort((a, b) => b.amt - a.amt);
      const c = creditors[0], d = debtors[0];
      const pay = Math.min(c.amt, d.amt);
      settlements.push({ from: d.userId, to: c.userId, amountMinor: pay });
      c.amt -= pay;
      d.amt -= pay;
      if (c.amt === 0) creditors.shift();
      if (d.amt === 0) debtors.shift();
    }
    return settlements;
  }
}`,
    },
    followUpAnswers: [
      'Multiple payers: replace single `payerId` with `payers: [{ userId, paidMinor }]`, validate `sum(paidMinor) === totalMinor`, and credit each payer’s net balance before debiting splits.',
      'Exact minimum transaction count is NP-hard (reducing to Subset Sum / Partition); greedy max-creditor/max-debtor matching guarantees <= N-1 transfers efficiently.',
    ],
  },

  'lld-parking-lot': {
    timeComplexity: 'O(S) simple · O(log S) with per-gate heap',
    spaceComplexity: 'O(floors × spots)',
    summary: 'Clean separation across ParkingSpot, AllocationStrategy, PricingStrategy, and Ticket lifecycle with atomic per-spot reservation and live observer counters per floor.',
    edgeCases: [
      'Full parking lot rejects cleanly without leaking ticket IDs or decrementing counters.',
      'Double-exit on an already-closed ticket must be idempotent/rejected.',
      'EV_CAR falls back to regular CAR spot only if EV spots are occupied (configurable preference).',
    ],
    code: {
      javascript: `const SPOT_COMPAT = {
  BIKE: ['SMALL', 'COMPACT', 'LARGE'],
  CAR: ['COMPACT', 'LARGE'],
  EV_CAR: ['EV', 'COMPACT', 'LARGE'],
  TRUCK: ['LARGE'],
};

class HourlyPricingStrategy {
  constructor(ratesPerHour = { BIKE: 20, CAR: 50, EV_CAR: 60, TRUCK: 100 }) {
    this.rates = ratesPerHour;
  }
  calculateFee(ticket, exitMs) {
    const hours = Math.max(1, Math.ceil((exitMs - ticket.entryMs) / 3_600_000));
    return hours * (this.rates[ticket.vehicle.type] || 50);
  }
}

class NearestSpotStrategy {
  findSpot(floors, vehicle, gateId) {
    const allowed = SPOT_COMPAT[vehicle.type] || [];
    let best = null;
    for (const spotType of allowed) {
      for (const floor of floors) {
        for (const spot of floor.spots) {
          if (!spot.occupied && spot.type === spotType) {
            const dist = spot.gateDistances?.[gateId] ?? spot.floor * 10;
            if (!best || dist < best.dist) best = { spot, dist };
          }
        }
      }
      if (best) return best.spot; // prefer exact/highest-priority compatible type
    }
    return null;
  }
}

class ParkingLotService {
  constructor(floors, allocationStrategy = new NearestSpotStrategy(), pricingStrategy = new HourlyPricingStrategy()) {
    this.floors = floors;
    this.allocationStrategy = allocationStrategy;
    this.pricingStrategy = pricingStrategy;
    this.activeTickets = new Map();
    this.seq = 1;
  }

  enter(vehicle, gateId, nowMs = Date.now()) {
    // In production DB: conditional UPDATE spots SET occupied=true WHERE id=$1 AND occupied=false
    const spot = this.allocationStrategy.findSpot(this.floors, vehicle, gateId);
    if (!spot) throw new Error('Parking lot full for vehicle type');
    spot.occupied = true;
    const ticket = {
      id: \`TKT-\${this.seq++}\`,
      spot,
      vehicle,
      entryMs: nowMs,
      status: 'ACTIVE',
    };
    this.activeTickets.set(ticket.id, ticket);
    return ticket;
  }

  exit(ticketId, nowMs = Date.now()) {
    const ticket = this.activeTickets.get(ticketId);
    if (!ticket || ticket.status !== 'ACTIVE') throw new Error('Invalid or closed ticket');
    const fee = this.pricingStrategy.calculateFee(ticket, nowMs);
    ticket.status = 'PAID';
    ticket.spot.occupied = false;
    this.activeTickets.delete(ticketId);
    return { ticketId, spotId: ticket.spot.id, fee };
  }
}`,
    },
    followUpAnswers: [
      'Display boards: use AtomicInteger counters per (floor, spotType) incremented/decremented via Observer pattern on park/unpark — zero full-lot scans.',
      'Lost ticket: issue admin override lookup by license plate + entry camera timestamp; payment failure keeps gate locked & ticket ACTIVE for retry.',
    ],
  },

  'lld-ui-kanban': {
    timeComplexity: 'O(1) card move · O(1) DB write',
    spaceComplexity: 'O(columns + cards)',
    summary: 'Normalized entity store (cardsById + columnsById) paired with LexoRank fractional indexing so moving 1 card writes 1 DB row and only re-renders affected columns, plus optimistic rollback and keyboard a11y.',
    edgeCases: [
      'Midpoint rank string growing too long -> schedule background column rank rebalance transaction.',
      'Failed PATCH rolls back exact previous snapshot and surfaces toast feedback.',
      'Large columns (2k cards) must virtualize DOM rows while keeping keyboard focus preserved.',
    ],
    code: {
      javascript: `// Simple base-26 fractional midpoint rank generator (LexoRank-style)
function midpointRank(prev = 'a', next = 'z') {
  let i = 0;
  let result = '';
  while (true) {
    const a = i < prev.length ? prev.charCodeAt(i) - 97 : 0;
    const b = i < next.length ? next.charCodeAt(i) - 97 : 25;
    if (b - a > 1) {
      result += String.fromCharCode(97 + Math.floor((a + b) / 2));
      return result;
    }
    result += String.fromCharCode(97 + a);
    i += 1;
  }
}

// Normalized Redux/Zustand reducer with optimistic rollback snapshot
function moveCardOptimistic(state, { cardId, toColumnId, newRank }) {
  const card = state.cards[cardId];
  if (!card) return { nextState: state, snapshot: state };
  const fromColumnId = card.columnId;
  const fromCol = state.columns[fromColumnId];
  const toCol = state.columns[toColumnId];

  const updatedFromIds = fromCol.cardIds.filter((id) => id !== cardId);
  const targetBaseIds = fromColumnId === toColumnId ? updatedFromIds : [...toCol.cardIds];
  const updatedCards = {
    ...state.cards,
    [cardId]: { ...card, columnId: toColumnId, rank: newRank },
  };

  targetBaseIds.push(cardId);
  targetBaseIds.sort((a, b) => updatedCards[a].rank.localeCompare(updatedCards[b].rank));

  const nextState = {
    ...state,
    cards: updatedCards,
    columns: {
      ...state.columns,
      [fromColumnId]: { ...fromCol, cardIds: fromColumnId === toColumnId ? targetBaseIds : updatedFromIds },
      [toColumnId]: { ...toCol, cardIds: targetBaseIds },
    },
  };

  return { nextState, snapshot: state };
}`,
    },
    followUpAnswers: [
      'When rank strings exceed a threshold (e.g. >16 chars), trigger an async column rebalance assigning evenly spaced base-62 keys inside a transaction.',
      'Concurrent WebSocket edits: attach monotonic `version` per card (optimistic concurrency control) and broadcast patch deltas; reject/merge stale versions cleanly.',
    ],
  },

  'hld-notification-system': {
    timeComplexity: '12k/s avg · 120k/s peak',
    spaceComplexity: '~1 TB/day raw event logs',
    summary: 'Physically isolated priority Kafka topics (P0 OTP, P1 Transactional, P2 Promo) feeding autoscaled channel workers with Redis deduplication, preference/quiet-hours cache, circuit breakers, and multi-vendor failover.',
    edgeCases: [
      'Marketing blast of 20M users MUST run in P2 pool — never starve P0 OTP latency (<2s p99).',
      'Provider timeout causing ambiguous send -> record idempotency key + reconcile vendor webhook receipts before blind retry.',
    ],
    code: {
      pseudocode: `// HIGH-LEVEL ARCHITECTURE
Producer Services
  -> Notification Ingestion API (Auth, Schema, Rate Limit, Priority Tag)
       |-- Redis SETNX(idempotencyKey, TTL=24h) [Dedupe]
       |-- User Preference & Quiet-Hours Cache (Redis + Postgres)
       |-- Template Renderer (i18n)
  -> Apache Kafka (Physically Isolated Priority Topics!)
       |-- notif.p0.critical   (OTP, Security Alerts - dedicated autoscaled workers)
       |-- notif.p1.transact   (Order/Payment updates)
       |-- notif.p2.bulk       (Marketing campaigns, batched fan-out)
  -> Channel Worker Pools (Push/FCM, SMS, Email, WhatsApp)
       |-- Per-Provider Circuit Breaker + Failover (Twilio -> Secondary SMS)
       |-- Exponential Retry Topic -> Dead Letter Queue (DLQ)
  -> Delivery Receipt Webhook -> Status Store (Cassandra/Scylla) + Metrics/Alerts

// CORE API CONTRACT
POST /v1/notifications
{
  "idempotencyKey": "otp-u123-98234",
  "userId": "u123",
  "priority": "P0",
  "channels": ["sms", "push"],
  "templateId": "login_otp",
  "params": { "code": "482910" }
}

// CORE TABLES
user_preferences(user_id PK, channel_flags JSONB, quiet_start, quiet_end, tz, locale)
notification_logs(notif_id PK, user_id, channel, priority, provider, status, created_at)`,
    },
    followUpAnswers: [
      '20M bulk broadcast: run an async fan-out job reading segment IDs from an OLAP replica in paged chunks (e.g. 5k/batch) publishing to `notif.p2.bulk` with token-bucket rate shaping.',
      'Key metrics: P99 end-to-end delivery latency segmented by priority, vendor success/bounce rate, Kafka consumer lag per priority topic, and DLQ growth rate.',
    ],
  },

  'hld-rag-assistant': {
    timeComplexity: 'TTFT < 1.2s p95',
    spaceComplexity: '50M chunks (HNSW + BM25)',
    summary: 'Incremental CDC ingestion + AST/structure chunking, strict pre-retrieval ACL filtering, Hybrid Search (BM25 + Dense Vectors) fused with RRF + Cross-Encoder reranking, ACL-scoped caching, and CI evaluation harness.',
    edgeCases: [
      'NEVER post-filter ACLs after top-K retrieval (leaks existence & destroys recall).',
      'Revoking a user from a Slack channel must invalidate access within <60s (never serve cross-user semantic cache entries).',
      'Defend indirect prompt injection by delimiting untrusted doc text and gating tool calls behind deterministic RBAC.',
    ],
    code: {
      pseudocode: `// INGESTION PIPELINE
Connectors (Docs/Jira/Slack/GitHub) -> CDC/Webhooks
  -> Content Hash Dedupe -> Structure/AST Chunker (heading/code-aware)
  -> Enrich Metadata { tenant_id, doc_id, acl_group_ids[], version, updated_at }
  -> Embedder (versioned model_id)
  -> Dual Index Write: [Vector DB (HNSW + metadata filter)] + [BM25 Index]

// QUERY & SERVING PIPELINE
User Query -> Auth Middleware (resolve live user acl_group_ids)
  -> Query Rewriter (expand acronyms / multi-hop)
  -> Parallel Hybrid Retrieval (PRE-FILTER by tenant_id & acl_group_ids!)
       |-- Dense Vector Top-50
       |-- BM25 Lexical Top-50
  -> Reciprocal Rank Fusion (RRF: score = sum 1 / (60 + rank))
  -> Live Permission Check on Doc IDs (guarantees <60s revoke SLA)
  -> Cross-Encoder Reranker (Top-50 -> Top-8)
  -> Prompt Assembly (system + numbered [source_id] chunks + untrusted delimiters)
  -> Model Router (small fast vs frontier model) + Prefix Prompt Caching
  -> Streaming SSE Response + Verified Inline Citations + Guardrail Filter

// OFFLINE & ONLINE EVAL
Retrieval: Recall@10, MRR, NDCG@8 (golden Q&A pairs)
Generation: Faithfulness (claim groundedness), Citation Precision, Refusal Accuracy`,
    },
    followUpAnswers: [
      'Zero-downtime embedding migration: dual-write new chunks to index_v2, backfill 50M historical chunks offline, run shadow recall evals, then atomically flip query alias to index_v2.',
      'Semantic cache safety: key strictly by `(tenant_id, acl_groups_hash, doc_version_epoch, query_embedding)` or bypass semantic cache for restricted private docs.',
    ],
  },

  'hld-realtime-collab-feed': {
    timeComplexity: '125k GPS writes/s peak',
    spaceComplexity: 'Hot Redis + Cold ClickHouse/S3',
    summary: 'Protobuf GPS ingestion partitioned into Kafka by city/rider, hot state in sharded Redis (H3 geo-index + TTL), targeted pub/sub fan-out to WS gateways, and cold trajectory compaction into ClickHouse/Parquet.',
    edgeCases: [
      'Out-of-order mobile GPS packets -> drop stale pings using monotonic client sequence / timestamp.',
      '45s tunnel blackout -> smooth pin via map-matching / Kalman filter and damp ETA jumps.',
      'Hot stadium/rain cell -> dynamically split shards or add read replicas for pub/sub fan-out.',
    ],
    code: {
      pseudocode: `// CAPACITY MATH
500k active riders / 4s ping = 125k writes/sec (~100B Protobuf = ~12.5 MB/s)
2M watching customers -> ~50 WebSocket Gateway nodes (40k conn/node)

// ARCHITECTURE
Rider App (Protobuf, adaptive interval)
  -> Edge LB -> Location Ingestion API (stateless)
  -> Kafka Topic: rider.location (partitioned by city_id + hash(rider_id))
  -> Stream Processor (dedupe out-of-order ts, Kalman/map-match, compute H3 cell)
       |-- Hot Store: Sharded Redis (rider:{id} TTL=60s, H3 dispatch index)
       |-- ETA Service (delta recompute only if moved >50m or delay >60s)
       |-- Fan-out Broker: Redis Pub/Sub / NATS keyed by active orderId
       |-- Cold Sink: Batched Parquet / ClickHouse (replay, billing, audit)
  -> WebSocket / SSE Gateways (subscribe only to connected orderIds)
  -> Customer App (smooth marker interpolation + backoff reconnect)`,
    },
    followUpAnswers: [
      'Never broadcast all riders to all WS nodes — maintain a reverse map `riderId -> activeOrderId` and route pings strictly to the gateway node holding that customer’s socket.',
      'Battery-aware throttling: idle riders send pings every 15–30s; active delivery riders ping every 3–5s.',
    ],
  },

  'hld-frontend-design-system': {
    timeComplexity: 'LCP < 1.8s · INP < 150ms',
    spaceComplexity: '< 200KB initial JS gzip',
    summary: 'SSR/streaming shell with strict bundle budgets, unified query cache + rAF-batched WebSocket ring buffer, Canvas/WebGL charts, virtualized tables, Web Worker CSV/sorting, CSP security, and segmented RUM telemetry.',
    edgeCases: [
      'Incoming 2s WebSocket ticks across 20 widgets calling setState individually cause severe React render storms — flush in a single batched frame.',
      'SVG charts choke DOM layout past ~1,000 nodes; use Canvas/WebGL for high-density series.',
    ],
    code: {
      pseudocode: `// FRONTEND ARCHITECTURE
SSR / Streaming App Shell (Auth, Theme, Critical CSS, Skeleton aspect ratios -> CLS < 0.05)
  -> Lazy Route & Widget Suspense Boundaries + Per-Widget ErrorBoundary
  -> Unified Data Layer:
       |-- TanStack Query / SWR (HTTP cache, dedupe, stale-while-revalidate)
       |-- Multiplexed WebSocket Client -> In-Memory Ring Buffer
       |-- Flush Buffer via requestAnimationFrame / 250ms throttle batch
  -> Off-Main-Thread Web Worker (heavy filtering, aggregations, CSV export)
  -> Rendering Layer:
       |-- High-density Time Series: Canvas / WebGL
       |-- 100k-row Tables: Server pagination + Windowed Virtualization
  -> Security & Observability:
       |-- Strict CSP, sanitized tooltips, HttpOnly cookies + CSRF
       |-- Web Vitals RUM beacon (LCP, INP, CLS by route/device/tier)`,
    },
    followUpAnswers: [
      'Diagnosing sudden INP regression (90ms -> 420ms): filter RUM by script/target interaction, inspect Long Animation Frames (LoAF) API, profile main-thread blocking tasks in DevTools.',
      'Monorepo packages give fastest DX and shared React versions; Module Federation helps independent deploys at higher runtime coordination cost; iframes give hardest isolation.',
    ],
  },

  'dd-ml-llm-finetune-eval': {
    timeComplexity: 'TTFT-optimized continuous batching',
    spaceComplexity: 'Quantized KV cache',
    summary: 'Use RAG for weekly-changing policy facts and citations, constrained JSON outputs for triage reliability, fine-tuning/LoRA only for stable format/latency distillation, and a calibrated human-grounded eval harness.',
    edgeCases: [
      'Never bake volatile weekly refund policies into model weights — stale facts cannot be deleted deterministically.',
      'Hard refund limits belong in a deterministic rule engine AFTER LLM extraction, not purely inside prompts.',
    ],
    code: {
      python: `def evaluate_triage(predictions: list[dict], golden_set: list[dict]) -> dict:
    total = len(golden_set)
    if total == 0:
        return {}

    cat_correct = 0
    citation_hits = 0
    citation_total = 0
    hallucinations = 0
    json_valid = 0

    gold_by_id = {g["id"]: g for g in golden_set}
    for p in predictions:
        g = gold_by_id.get(p.get("id"))
        if not g:
            continue
        if isinstance(p.get("category"), str) and "draft_reply" in p:
            json_valid += 1
        if p.get("category") == g["category"]:
            cat_correct += 1

        cited = set(p.get("cited_policy_ids", []))
        allowed = set(g["valid_policy_ids"])
        if cited:
            citation_hits += len(cited & allowed)
            citation_total += len(cited)
            if not cited.issubset(allowed):
                hallucinations += 1
        elif g["requires_citation"]:
            hallucinations += 1

    return {
        "schema_valid_rate": round(json_valid / total, 4),
        "category_accuracy": round(cat_correct / total, 4),
        "citation_precision": round(citation_hits / max(1, citation_total), 4),
        "hallucination_rate": round(hallucinations / total, 4),
    }`,
    },
    followUpAnswers: [
      'LoRA freezes base weights W and learns low-rank update B·A (r << d), cutting optimizer/VRAM memory massively; once merged into W at deploy time, inference adds zero latency.',
      'LLM-as-judge biases: position bias (swap A/B order), verbosity bias (longer sounds smarter), self-preference bias — calibrate regularly against blinded human labels.',
    ],
  },

  'dd-backend-db-indexing': {
    timeComplexity: 'O(log N + 50) keyset index-only scan',
    spaceComplexity: 'Small partial B-tree',
    summary: 'Add a zero-downtime partial composite covering index (equality -> sort, INCLUDE projection), replace OFFSET 20000 with keyset tuple pagination, and explain MVCC + isolation safeguards against lost updates.',
    edgeCases: [
      'Always use CREATE INDEX CONCURRENTLY in Postgres so writes on 180M rows are not blocked.',
      'Tie-break sort key by unique `id DESC` so rows sharing the exact same `created_at` never skip or duplicate across pages.',
    ],
    code: {
      sql: `-- 1. Zero-downtime partial composite covering index
-- Equality prefix (tenant_id) -> Sort keys (created_at DESC, id DESC)
-- INCLUDE enables Index-Only Scan without heap table lookups
-- Partial WHERE shrinks index drastically if most orders are COMPLETED
CREATE INDEX CONCURRENTLY idx_orders_open_tenant_created
  ON orders (tenant_id, created_at DESC, id DESC)
  INCLUDE (status, total_amount)
  WHERE status IN ('PENDING', 'FAILED');

-- 2. Rewrite OFFSET 20000 with stable Keyset (Cursor) Pagination
SELECT id, status, total_amount, created_at
FROM orders
WHERE tenant_id = $1
  AND status IN ('PENDING', 'FAILED')
  AND (created_at, id) < ($2::timestamptz, $3::bigint)
ORDER BY created_at DESC, id DESC
LIMIT 50;

-- 3. Verify plan & buffer hits
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, status, total_amount, created_at
FROM orders
WHERE tenant_id = $1 AND status IN ('PENDING', 'FAILED')
ORDER BY created_at DESC, id DESC
LIMIT 50;`,
    },
    followUpAnswers: [
      'MVCC bloat: Postgres writes a new row version on every UPDATE, leaving dead tuples until autovacuum marks space reusable — hot updated rows bloat quickly without tuned autovacuum + HOT updates.',
      'Every extra index adds write amplification (extra B-tree page splits + WAL logging) and can block HOT updates if an indexed column changes.',
    ],
  },

  'dd-frontend-browser-perf': {
    timeComplexity: 'Single Layout + Compositor frame',
    spaceComplexity: 'O(N) cached reads',
    summary: 'Call stack drains ALL microtasks before rendering/macrotasks; fix layout thrashing by batching all DOM reads before DOM writes (and animating transform/opacity); trace leaks with 3-snapshot DevTools heap diffs.',
    edgeCases: [
      'An infinite Promise microtask loop starves BOTH requestAnimationFrame and user input completely.',
      'Overusing `will-change: transform` promotes dozens of unnecessary layers and blows up GPU memory.',
    ],
    code: {
      javascript: `// FIXED: Batch all DOM reads first, then batch all writes (eliminates layout thrashing!)
function resizeBoxes(boxes) {
  // Read phase (1 layout pass)
  const heights = boxes.map((box) => box.offsetHeight);

  // Write phase (batched into next animation frame)
  requestAnimationFrame(() => {
    for (let i = 0; i < boxes.length; i++) {
      boxes[i].style.height = \`\${heights[i] + 10}px\`;
    }
  });
}

// Event Loop Order Quiz Trace:
console.log('1'); // sync
setTimeout(() => console.log('2'), 0); // macrotask
Promise.resolve().then(() => {
  console.log('3'); // microtask
  Promise.resolve().then(() => console.log('4')); // chained microtask drains BEFORE macrotask!
});
console.log('5'); // sync
// Output: 1, 5, 3, 4, 2`,
    },
    followUpAnswers: [
      'WeakMap holds weak references to DOM node keys so metadata is automatically garbage-collected once the node leaves the DOM; plain Map leaks the detached node forever.',
      '3-snapshot leak workflow: Snapshot 1 (baseline) -> perform open/close action -> Snapshot 2 -> repeat -> Snapshot 3 -> compare Snapshot 3 vs 1 filtering "Objects allocated between 1 and 2" and inspect Retainer tree.',
    ],
  },
};
