export const SOLUTIONS_PART_3 = {
  'extra-dsa-two-sum-pairs': {
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N) (O(1) if sorted with two pointers)',
    summary: 'Scan once storing each value → index in a HashMap. Check whether the complement `target - nums[i]` was already seen before inserting the current element so indices remain distinct.',
    edgeCases: [
      'Same value appearing twice (e.g. [3, 3], target=6) must return [0, 1] without reusing index 0.',
      'Negative numbers and zero work identically with complement subtraction.',
      'Return [] cleanly when no pair matches.',
    ],
    code: {
      javascript: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i += 1) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
      python: `def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:
            return [seen[need], i]
        seen[x] = i
    return []`,
    },
    followUpAnswers: [
      'On a sorted array, use two pointers `l = 0, r = n - 1` moving inward based on `sum <=> target` in O(1) extra space.',
      'For unique value pairs with duplicates, skip adjacent duplicate values after finding a match.',
    ],
  },
  'extra-dsa-valid-parentheses': {
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    summary: 'Maintain a stack of opening brackets and a map from closing → opening bracket. Ignore non-bracket characters and verify the stack is empty at the end.',
    edgeCases: [
      'Empty string returns true.',
      'Single closing bracket ")" returns false immediately without popping empty stack.',
      'Non-bracket letters/symbols in expressions are safely ignored.',
    ],
    code: {
      javascript: `function isValidBrackets(s) {
  const match = { ')': '(', '}': '{', ']': '[' };
  const opens = new Set(['(', '{', '[']);
  const stack = [];
  for (const ch of s) {
    if (opens.has(ch)) {
      stack.push(ch);
    } else if (match[ch]) {
      if (stack.pop() !== match[ch]) return false;
    }
  }
  return stack.length === 0;
}`,
      python: `def is_valid_brackets(s: str) -> bool:
    match = {')': '(', '}': '{', ']': '['}
    opens = set(match.values())
    stack = []
    for ch in s:
        if ch in opens:
            stack.append(ch)
        elif ch in match:
            if not stack or stack.pop() != match[ch]:
                return False
    return len(stack) == 0`,
    },
    followUpAnswers: [
      'For minimum removals, track unmatched closing indices and leftover open indices on the stack, then filter them out.',
      'With only `(` and `)`, a single integer balance counter achieves O(1) space.',
    ],
  },
  'extra-dsa-longest-substring': {
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(min(N, charset))',
    summary: 'Sliding window `[left, right]` with a Map storing each character’s most recent index. Only jump `left` forward when the duplicate lies inside the active window.',
    edgeCases: [
      'Empty string returns 0.',
      'String "abba" catches naive implementations that rewind `left` backwards.',
      'Unicode surrogate pairs are iterated safely with `for..of` or code points if needed.',
    ],
    code: {
      javascript: `function lengthOfLongestSubstring(s) {
  const lastSeen = new Map();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right += 1) {
    const ch = s[right];
    if (lastSeen.has(ch) && lastSeen.get(ch) >= left) {
      left = lastSeen.get(ch) + 1;
    }
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
      python: `def length_of_longest_substring(s: str) -> int:
    last_seen = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in last_seen and last_seen[ch] >= left:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best`,
    },
    followUpAnswers: [
      'For at most K distinct chars, keep a frequency map and shrink `left` while `map.size > k`.',
    ],
  },
  'extra-dsa-group-anagrams': {
    timeComplexity: 'O(N · K)',
    spaceComplexity: 'O(N · K)',
    summary: 'Count 26 letter frequencies per word and join with `#` as a collision-free canonical key. Group all words sharing the same signature in a Map.',
    edgeCases: [
      'Empty array returns [].',
      'Multiple empty strings `["", ""]` group together cleanly.',
      'Delimiter `#` prevents counts like `[1, 10]` and `[11, 0]` from colliding.',
    ],
    code: {
      javascript: `function groupAnagrams(strs) {
  const groups = new Map();
  for (const word of strs) {
    const counts = new Array(26).fill(0);
    for (let i = 0; i < word.length; i += 1) {
      counts[word.charCodeAt(i) - 97] += 1;
    }
    const key = counts.join('#');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
  }
  return Array.from(groups.values());
}`,
      python: `from collections import defaultdict

def group_anagrams(strs: list[str]) -> list[list[str]]:
    groups = defaultdict(list)
    for word in strs:
        counts = [0] * 26
        for ch in word:
            counts[ord(ch) - 97] += 1
        groups[tuple(counts)].append(word)
    return list(groups.values())`,
    },
    followUpAnswers: [
      'For full Unicode, fall back to sorting code points `Array.from(word).sort().join("")` or a sparse sorted frequency tuple.',
    ],
  },
  'extra-dsa-merge-intervals': {
    timeComplexity: 'O(N log N)',
    spaceComplexity: 'O(N)',
    summary: 'Clone and sort intervals by start ascending, then sweep linearly extending the previous interval end whenever `start <= prevEnd`.',
    edgeCases: [
      'Empty input returns [].',
      'Touching intervals `[1,4]` and `[4,5]` merge into `[1,5]`.',
      'Clone inner pairs so caller input is never mutated.',
    ],
    code: {
      javascript: `function mergeIntervals(intervals) {
  if (!intervals.length) return [];
  const sorted = intervals.map(([s, e]) => [s, e]).sort((a, b) => a[0] - b[0]);
  const merged = [sorted[0]];
  for (let i = 1; i < sorted.length; i += 1) {
    const last = merged[merged.length - 1];
    const [start, end] = sorted[i];
    if (start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}`,
      python: `def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:
    if not intervals:
        return []
    ordered = sorted(([s, e] for s, e in intervals), key=lambda x: x[0])
    merged = [ordered[0]]
    for start, end in ordered[1:]:
        if start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged`,
    },
    followUpAnswers: [
      'For streaming intervals, maintain a balanced BST / TreeMap ordered by start time merging neighbors in O(log N) amortized.',
    ],
  },
  'extra-mc-coupon-engine': {
    timeComplexity: 'O(C) evaluation per cart (C = coupons)',
    spaceComplexity: 'O(C + U)',
    summary: 'Use Specification predicates for eligibility (expiry, min cart, tier, usage caps) and Strategy calculators for discount math in integer minor units (paise/cents).',
    edgeCases: [
      'Integer arithmetic avoids float drift (₹19.99 * 0.2).',
      'Final payable amount is clamped at >= 0.',
      'Concurrent checkout requires atomic reserve/commit on redemption count.',
    ],
    code: {
      javascript: `class FlatDiscount {
  constructor(amountMinor) { this.amountMinor = amountMinor; }
  compute(cartTotalMinor) { return Math.min(cartTotalMinor, this.amountMinor); }
}

class PercentDiscount {
  constructor(pct, maxCapMinor = Infinity) {
    this.pct = pct;
    this.maxCapMinor = maxCapMinor;
  }
  compute(cartTotalMinor) {
    const raw = Math.floor((cartTotalMinor * this.pct) / 100);
    return Math.min(cartTotalMinor, raw, this.maxCapMinor);
  }
}

class CouponEngine {
  constructor() {
    this.coupons = new Map();
    this.globalUsage = new Map();
    this.userUsage = new Map();
  }

  registerCoupon(coupon) {
    this.coupons.set(coupon.code, coupon);
  }

  isEligible(c, cartTotalMinor, userId, nowMs) {
    if (!c || nowMs > c.expiresAt) return false;
    if (cartTotalMinor < (c.minCartMinor || 0)) return false;
    if ((this.globalUsage.get(c.code) || 0) >= (c.globalLimit ?? Infinity)) return false;
    const uk = \`\${c.code}:\${userId}\`;
    if ((this.userUsage.get(uk) || 0) >= (c.userLimit ?? 1)) return false;
    return c.rules ? c.rules.every((r) => r(cartTotalMinor, userId)) : true;
  }

  evaluateBestDiscount(cartTotalMinor, userId, nowMs) {
    let best = { code: null, discountMinor: 0 };
    for (const c of this.coupons.values()) {
      if (!this.isEligible(c, cartTotalMinor, userId, nowMs)) continue;
      const d = c.strategy.compute(cartTotalMinor);
      if (d > best.discountMinor) best = { code: c.code, discountMinor: d };
    }
    return best;
  }
}`,
    },
    followUpAnswers: [
      'Persist redemption using a unique constraint on `(coupon_code, order_id)` and conditional `UPDATE ... WHERE used < limit`.',
    ],
  },
  'extra-mc-rate-middleware': {
    timeComplexity: 'O(S) per route lookup (S = path segments)',
    spaceComplexity: 'O(total route segments)',
    summary: 'Segment-level Trie keeping static, parameter (`:id`), and wildcard (`*`) edges separately, backtracking in strict precedence order: static > param > wildcard.',
    edgeCases: [
      'Normalize leading/trailing slashes consistently.',
      'Backtrack if a static prefix exists without a matching deeper segment.',
    ],
    code: {
      javascript: `class TrieNode {
  constructor() {
    this.staticChildren = new Map();
    this.paramChild = null;
    this.paramName = null;
    this.wildcardHandler = null;
    this.handler = null;
  }
}

class Router {
  constructor() { this.root = new TrieNode(); }

  _split(path) {
    return path.split('/').filter(Boolean);
  }

  addRoute(path, handler) {
    let node = this.root;
    for (const seg of this._split(path)) {
      if (seg === '*') { node.wildcardHandler = handler; return; }
      if (seg.startsWith(':')) {
        if (!node.paramChild) {
          node.paramChild = new TrieNode();
          node.paramName = seg.slice(1);
        }
        node = node.paramChild;
      } else {
        if (!node.staticChildren.has(seg)) node.staticChildren.set(seg, new TrieNode());
        node = node.staticChildren.get(seg);
      }
    }
    node.handler = handler;
  }

  match(path) {
    const segs = this._split(path);
    const dfs = (node, idx, params) => {
      if (idx === segs.length) return node.handler ? { handler: node.handler, params } : null;
      const seg = segs[idx];
      if (node.staticChildren.has(seg)) {
        const res = dfs(node.staticChildren.get(seg), idx + 1, params);
        if (res) return res;
      }
      if (node.paramChild) {
        const res = dfs(node.paramChild, idx + 1, { ...params, [node.paramName]: seg });
        if (res) return res;
      }
      if (node.wildcardHandler) return { handler: node.wildcardHandler, params };
      return null;
    };
    return dfs(this.root, 0, {});
  }
}`,
    },
    followUpAnswers: [
      'Store a `Map<method, handler>` at terminal nodes to support GET/POST/PUT in one trie.',
    ],
  },
  'extra-lld-wallet-ledger': {
    timeComplexity: 'O(1) transfer, O(L) statement query',
    spaceComplexity: 'O(W + L)',
    summary: 'Immutable append-only double-entry ledger paired with canonical lock ordering (prevents A↔B deadlocks), idempotency key deduplication, and integer minor units.',
    edgeCases: [
      'Self-transfer (A → A) should reject or short-circuit cleanly.',
      'Duplicate idempotency key returns cached receipt without double-charging.',
      'Amount must be a positive integer.',
    ],
    code: {
      javascript: `class WalletService {
  constructor() {
    this.balances = new Map();
    this.ledger = [];
    this.idempotency = new Map();
  }

  createWallet(id, initialBalance = 0) {
    if (this.balances.has(id)) throw new Error('Wallet exists');
    this.balances.set(id, Math.max(0, initialBalance));
  }

  transfer(fromId, toId, amount, idempotencyKey) {
    if (this.idempotency.has(idempotencyKey)) return this.idempotency.get(idempotencyKey);
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('Invalid amount');
    if (fromId === toId) throw new Error('Self-transfer disallowed');
    if (!this.balances.has(fromId) || !this.balances.has(toId)) throw new Error('Missing wallet');

    // Canonical lock order in production: sort [fromId, toId] before locking
    const fromBal = this.balances.get(fromId);
    if (fromBal < amount) throw new Error('Insufficient balance');

    this.balances.set(fromId, fromBal - amount);
    this.balances.set(toId, this.balances.get(toId) + amount);

    const txId = \`tx-\${this.ledger.length + 1}\`;
    const ts = Date.now();
    this.ledger.push({ txId, walletId: fromId, type: 'DEBIT', amount, ts });
    this.ledger.push({ txId, walletId: toId, type: 'CREDIT', amount, ts });

    const receipt = { txId, fromId, toId, amount, status: 'SETTLED' };
    this.idempotency.set(idempotencyKey, receipt);
    return receipt;
  }

  getStatement(walletId) {
    return this.ledger.filter((e) => e.walletId === walletId);
  }
}`,
    },
    followUpAnswers: [
      'In Postgres, run `SELECT ... FOR UPDATE` in sorted `wallet_id` order inside one ACID transaction alongside a unique `idempotency_key` constraint.',
    ],
  },
  'extra-hld-flash-sale': {
    timeComplexity: 'p95 < 100ms reserve',
    spaceComplexity: 'Redis Shards + Kafka + Postgres',
    summary: 'Absorb massive spikes with an edge waiting room, enforce zero overselling using atomic Redis Lua stock holds (with TTL auto-expiry), and asynchronously persist confirmed orders via Kafka + Postgres.',
    edgeCases: [
      'Last few units stranded across shards require periodic rebalancing or single fallback shard.',
      'Abandoned checkouts must release stock automatically on TTL expiry.',
    ],
    code: {
      pseudocode: `1. Scale Math:
   - 2M clicks / 5s = 400k peak RPS (writes highly contended on 1 SKU)
   - DB row-level lock alone caps ~2–5k TPS -> MUST decouple hot counter!

2. Architecture:
   [2M Buyers] -> CDN / Virtual Waiting Room (Token admission)
               -> Checkout API
               -> Redis Cluster (Atomic Lua: DECR if > 0 + SET hold TTL=600s)
               -> Kafka ("order.reserved")
               -> Order + Payment Service (Postgres UNIQUE holdId)
               -> Delay Queue / Expiry Sweeper -> INCR Redis + mark CANCELLED if unpaid

3. Atomic Redis Lua:
   local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
   if stock >= tonumber(ARGV[1]) then
     redis.call('DECRBY', KEYS[1], ARGV[1])
     redis.call('SET', KEYS[2], ARGV[2], 'EX', 600)
     return 1
   end
   return 0`,
    },
    followUpAnswers: [
      'Reconcile Redis vs Postgres holds continuously via durable write-ahead outbox / idempotency token before confirming payment.',
    ],
  },
  'extra-hld-url-shortener': {
    timeComplexity: 'p95 < 30ms redirect',
    spaceComplexity: 'KGS + Base62 + Redis + Sharded SQL/NoSQL',
    summary: 'Pre-allocate non-overlapping numeric ranges via a Key Generation Service, obfuscate + encode to Base62, cache hot reads in Redis with Bloom-filter 404 protection, and emit analytics asynchronously.',
    edgeCases: [
      'Random nonexistent slug floods handled by Bloom filter / negative caching.',
      'Expired URLs return 410/404 and purge cache cleanly.',
    ],
    code: {
      pseudocode: `1. Scale:
   - Write: 100M/mo ≈ 40 QPS (peak 400 QPS)
   - Read (100:1): 4,000 avg QPS (peak 40,000 QPS)
   - 5-yr storage (6B URLs × ~500B) ≈ 3 TB

2. Short Code Generation:
   - KGS hands each app server a range of 10k unused IDs (no DB collision!)
   - Permute bits (hide volume) -> Base62 (7 chars = 62^7 ≈ 3.5T codes)

3. Redirect Decision:
   - 301 Moved Permanently: fastest CDN/browser caching, LOSES repeat click analytics
   - 302 Found: hits server/edge worker, emits async Kafka click event to ClickHouse/OLAP`,
    },
    followUpAnswers: [
      'Always use 302 when click analytics, A/B routing, or immediate link revocation matter.',
    ],
  },
  'extra-hld-news-feed': {
    timeComplexity: 'p95 < 250ms feed load',
    spaceComplexity: 'ID-only Redis timelines + Sharded Post DB',
    summary: 'Combine push fan-out for regular accounts with pull-and-merge at read time for celebrities (high-follower accounts), avoiding massive write amplification while keeping reads snappy.',
    edgeCases: [
      'Deleted/blocked posts filtered at hydration time so stale timeline IDs never leak.',
      'Cursor pagination (`ts_postId`) prevents duplicates when new posts arrive during scroll.',
    ],
    code: {
      pseudocode: `1. Write Path (POST /posts):
   - Persist post -> Sharded Post DB + emit to Kafka
   - Fan-out Worker:
     - If author.followers < 100K (PUSH): LPUSH postId to each active follower's Redis timeline (cap 800)
     - If author.followers >= 100K (PULL): skip push; mark in celebrity index

2. Read Path (GET /feed?cursor=...&limit=20):
   - Fetch pushed postIds from user's Redis timeline
   - Fetch recent postIds from followed celebrity accounts (cached)
   - Merge, deduplicate, filter blocked/deleted, rank -> Batch mget post bodies -> Return nextCursor`,
    },
    followUpAnswers: [
      'Keep only lightweight `{postId, ts}` in timelines to minimize memory cost by >10x.',
    ],
  },
  'extra-prac-promise-pool': {
    timeComplexity: 'O(N) scheduling overhead',
    spaceComplexity: 'O(N + limit)',
    summary: 'Maintain a shared cursor `nextIdx` and spawn `Math.min(limit, tasks.length)` async worker loops. Each worker executes `tasks[i]()` and writes into `results[i]`, guaranteeing strict order and bounded concurrency.',
    edgeCases: [
      'Empty tasks array resolves to [] immediately.',
      'Tasks finishing out-of-order still map to their original index.',
      'Wrap task invocation cleanly to catch synchronous throws.',
    ],
    code: {
      javascript: `async function runWithConcurrency(tasks, limit = 1) {
  if (!tasks.length) return [];
  const results = new Array(tasks.length);
  let nextIdx = 0;
  const workerCount = Math.min(Math.max(1, limit), tasks.length);

  async function worker() {
    while (nextIdx < tasks.length) {
      const current = nextIdx;
      nextIdx += 1;
      results[current] = await tasks[current]();
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}`,
      python: `import asyncio

async def run_with_concurrency(tasks, limit: int = 1):
    sem = asyncio.Semaphore(max(1, limit))
    async def run_one(fn):
        async with sem:
            return await fn()
    return await asyncio.gather(*(run_one(t) for t in tasks))`,
    },
    followUpAnswers: [
      'To isolate failures like `Promise.allSettled`, wrap each call in try/catch storing `{ status, value/reason }`.',
    ],
  },
  'extra-dd-caching-strategies': {
    timeComplexity: 'p95 < 10ms cache hit',
    spaceComplexity: 'Redis Cluster + Postgres',
    summary: 'Use Cache-Aside with delete-after-commit + jittered TTL to prevent stale writes and avalanches, singleflight/soft-TTL refresh for hot-key stampedes, and negative caching/Bloom filters for penetration.',
    edgeCases: [
      'Double-check locking / singleflight stops 50k concurrent misses hitting Postgres.',
      'Randomize TTLs by ±15% so batch invalidations never expire together.',
    ],
    code: {
      pseudocode: `1. Cache-Aside Write Flow:
   - Update DB inside transaction -> Commit -> DELETE key from Redis
   - (Delete preferred over SET so concurrent writers don't interleave stale values)

2. Three Failure Modes:
   - Stampede (1 hot key expires): Singleflight request coalescing / mutex rebuild / soft TTL
   - Penetration (nonexistent IDs): Bloom filter + short-TTL negative cache ("__NULL__")
   - Avalanche (all keys expire together): Add ±15% TTL jitter + circuit breaker / stale-while-revalidate`,
    },
    followUpAnswers: [
      'Prefer stale-while-revalidate for read-heavy social/catalog data where serving 5s-stale data beats risking DB overload.',
    ],
  },
  'extra-beh-prod-incident': {
    timeComplexity: '5–8 min structured STAR delivery',
    spaceComplexity: 'Clear metrics + systemic guardrail',
    summary: 'Deliver a crisp, blameless STAR story leading with business impact, fast mitigation before deep RCA, honest accountability, and concrete automated guardrails that permanently reduced MTTR or recurrence.',
    edgeCases: [
      'Own your specific decision instead of blaming teammates or tooling.',
      'Always quantify detection time, mitigation time, and post-fix improvement.',
    ],
    code: {
      pseudocode: `Situation:  During peak traffic, [service] latency spiked from 80ms -> 6s (18% 5xx).
Task:       As on-call owner, stop user impact fast and prevent recurrence.
Mitigation: Rolled back deploy in 4 min via canary flag (restored 99.95% success).
Root Cause: Missing composite index caused full table scan after query change.
Fix/Result: Added EXPLAIN check to CI + slow-query burn-rate alert; 0 regressions since.`,
    },
    followUpAnswers: [
      'Tie alerts to user-facing SLO burn rates rather than noisy raw CPU thresholds.',
    ],
  },
};
