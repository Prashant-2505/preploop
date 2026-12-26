export const SOLUTIONS_PART_2 = {
  'dd-devops-incident': {
    timeComplexity: 'Restore SLA first, then RCA',
    spaceComplexity: 'Golden Signals + Distributed Traces',
    summary: 'Low CPU + high latency + 504s with no recent deploy points straight to I/O wait, DB connection pool exhaustion, lock contention, or upstream throttling. Mitigate blast radius first, then isolate the blocking span.',
    edgeCases: [
      'Scaling pods blindly via HPA can multiply DB connection pressure and worsen a database outage unless PgBouncer/pooling is enforced.',
      'Always propagate request deadlines/timeouts end-to-end so timed-out clients don’t leave zombie queries running.',
    ],
    code: {
      pseudocode: `# PHASE 1 — MITIGATE (First 5 min, restore checkout)
1. Declare Incident Commander & open comms channel; verify blast radius (region/tenant).
2. Shed non-critical load / flip kill-switches (recommendations, promos, analytics).
3. Tighten upstream timeouts + trip circuit breaker on degrading dependency.
4. Cap client retry storms (enable jittered backoff / retry budget).

# PHASE 2 — DIAGNOSE (Low CPU + 8.5s P99)
# Distributed traces: inspect P99 span waterfall — which hop holds the 7.9s?
# Kubernetes checks:
kubectl get pods -n checkout -o wide
kubectl describe pod <pod> -n checkout | tail -n 30
kubectl top pods -n checkout

# PostgreSQL active connections & lock waits:
SELECT state, wait_event_type, wait_event, count(*)
FROM pg_stat_activity GROUP BY 1, 2, 3 ORDER BY 4 DESC;

SELECT pid, now() - query_start AS duration, query
FROM pg_stat_activity WHERE state = 'active' ORDER BY duration DESC LIMIT 10;

# PHASE 3 — BLAMELESS POSTMORTEM FIXES
- Enforce PgBouncer / strict pool limits + deadline propagation.
- Isolate critical checkout pools (bulkhead pattern).
- Add multi-window SLO burn-rate alerts & load-test saturation limits.`,
    },
    followUpAnswers: [
      'Naive HPA scales from 20 to 100 pods -> opens 5x more DB connections -> accelerates lock/CPU collapse on an already saturated primary DB.',
      'Retry budgets cap retries to e.g. <= 10% of total traffic volume, stopping cascading retry amplification during partial outages.',
    ],
  },

  'beh-disagreement-ownership': {
    timeComplexity: 'STAR + Quantified Metrics',
    spaceComplexity: 'Concise 2-minute narrative each',
    summary: 'Strong hiring-bar answers center on personal ownership ("I"), data-driven disagreement (benchmarks/RFC), explicit trade-offs, quantified before/after metrics, and permanent automated guardrails.',
    edgeCases: [
      'Avoid vague "we" statements — clearly state what you personally drove vs. collaborated on.',
      'Never blame teammates in the mistake/incident story; focus on root fix and systemic prevention.',
    ],
    code: {
      pseudocode: `## Story 1 — Technical Disagreement (STAR Template)
- Situation: Our team debated moving a 40M-row reporting table from Postgres to a NoSQL store to fix slow dashboard queries (p95 = 4.2s).
- Task: Decide the lowest-risk architecture meeting <300ms p95 without delaying our Q3 launch by 6 weeks.
- Action: I wrote a 2-page RFC comparing both options, ran an EXPLAIN ANALYZE benchmark on staging data testing a partial composite covering index + keyset pagination, and presented migration/consistency risks objectively to the Tech Lead.
- Result: We stayed on Postgres, shipped in 3 days instead of 6 weeks, cut p95 from 4.2s to 180ms, and saved ~$1.8k/mo in duplicate infra cost.

## Story 2 — Production Mistake / Incident Ownership (STAR Template)
- Situation: A config migration I merged removed a fallback timeout, causing checkout 504s for 11 minutes at evening peak.
- Task: Restore service immediately, communicate clearly, and ensure a similar misconfig could never hit prod again.
- Action: I rolled back within 4 minutes, led the blameless postmortem, added CI schema validation asserting bounded timeouts, and moved config rollouts behind canary stages with auto-rollback on error-rate spikes.
- Result: Zero recurrence across the next 14 months; deploy confidence and MTTR improved measurably.`,
    },
    followUpAnswers: [
      'Reflect candidly: "I’d share raw benchmark assumptions earlier in a quick 15-min sync rather than waiting until the formal RFC review."',
      'Disagree & commit: explicitly document your risk concern and success metric trigger, then execute 100% faithfully behind the team’s decision.',
    ],
  },

  'beh-ambiguity-leadership': {
    timeComplexity: 'Framework + Scope Cuts',
    spaceComplexity: 'Cross-team alignment',
    summary: 'Senior+ bar answers break ambiguity into measurable north-star metrics, document explicit rejected options, sequence safe incremental rollouts (shadow/canary/flags), and raise the bar for teammates.',
    edgeCases: [
      'Highlight what you deliberately DE-SCOPED for v1 to protect core reliability and timeline.',
      'Explain how you mentored/unblocked other engineers rather than being a lone hero.',
    ],
    code: {
      pseudocode: `## Ambiguous Initiative Blueprint (STAR+)
1. Frame the Ambiguity:
   - What unclear request arrived? (e.g., "Make search 3x better before festival sale in 5 weeks.")
   - North-star metric I defined: search-to-add-to-cart conversion + p95 latency < 150ms.
2. De-Risk & Explicit Trade-offs:
   - Option A (Full ML rewrite): rejected — high risk, 12-week horizon.
   - Option B (Hybrid BM25 + lightweight reranker behind feature flag): selected — fast, reversible.
3. Cross-Team Alignment:
   - Written 1-pager RFC aligning Product, Search Infra, Mobile & SRE on SLA, fallback behavior & rollback trigger.
4. Safe Rollout:
   - Shadow traffic (1% -> 10%) -> A/B experiment -> full ramp with instant kill-switch.
5. Outcome & Force Multiplication:
   - Quantified delta (+X% conversion, -Y% zero-result queries, zero P0 incidents).
   - Documented playbook & mentored 2 engineers who now own ranking iterations.`,
    },
    followUpAnswers: [
      'State the exact risk you knowingly accepted (e.g., skipping multi-language synonyms in v1) and the concrete metric/contingency that would trigger a fallback.',
    ],
  },

  'dsa-sliding-window-logs': {
    timeComplexity: 'O(N + M)',
    spaceComplexity: 'O(U) unique chars in required',
    summary: 'Two-pointer sliding window tracking character frequencies (`need`) and `formed` count of satisfied unique characters. Expand right until valid, then shrink left greedily for the shortest match.',
    edgeCases: [
      'Empty required string or required.length > events.length returns "".',
      'Repeated characters in required (e.g. "AABC") require checking `window[ch] === need[ch]` exact equality when incrementing `formed`.',
    ],
    code: {
      javascript: `function minWindow(events, required) {
  if (!required || required.length > events.length) return '';

  const need = new Map();
  for (const ch of required) need.set(ch, (need.get(ch) || 0) + 1);

  const windowMap = new Map();
  const requiredUnique = need.size;
  let formed = 0;
  let left = 0;
  let bestLen = Infinity;
  let bestStart = 0;

  for (let right = 0; right < events.length; right++) {
    const ch = events[right];
    windowMap.set(ch, (windowMap.get(ch) || 0) + 1);
    if (need.has(ch) && windowMap.get(ch) === need.get(ch)) {
      formed += 1;
    }

    while (formed === requiredUnique) {
      if (right - left + 1 < bestLen) {
        bestLen = right - left + 1;
        bestStart = left;
      }
      const leftCh = events[left++];
      windowMap.set(leftCh, windowMap.get(leftCh) - 1);
      if (need.has(leftCh) && windowMap.get(leftCh) < need.get(leftCh)) {
        formed -= 1;
      }
    }
  }

  return bestLen === Infinity ? '' : events.slice(bestStart, bestStart + bestLen);
}`,
      python: `from collections import Counter

def min_window(events: str, required: str) -> str:
    if not required or len(required) > len(events):
        return ""
    need = Counter(required)
    window = {}
    formed, req_unique = 0, len(need)
    left = 0
    best = (float("inf"), 0, 0)

    for right, ch in enumerate(events):
        window[ch] = window.get(ch, 0) + 1
        if ch in need and window[ch] == need[ch]:
            formed += 1

        while formed == req_unique:
            if right - left + 1 < best[0]:
                best = (right - left + 1, left, right + 1)
            lch = events[left]
            window[lch] -= 1
            if lch in need and window[lch] < need[lch]:
                formed -= 1
            left += 1

    return "" if best[0] == float("inf") else events[best[1]:best[2]]`,
    },
    followUpAnswers: [
      'Sparse events optimization: pre-filter `events` into `(index, char)` pairs where `char in need` to skip irrelevant log tokens during inner pointer moves.',
      'Streaming logs: keep the bounded sliding buffer and emit each valid shortest window ending at the current timestamp.',
    ],
  },

  'prac-intern-api-bug': {
    timeComplexity: 'O(limit) paginated query',
    spaceComplexity: 'O(limit) response envelope',
    summary: 'Strict query parameter validation (400 errors), allow-listed sort columns/direction, fully parameterized SQL placeholders ($1, $2...) preventing SQL injection, capped limit <= 100, and clean pagination metadata.',
    edgeCases: [
      'minPrice > maxPrice, NaN prices, negative page, or limit > 100 return explicit 400 Bad Request.',
      'Never interpolate user strings directly into ORDER BY or WHERE clauses.',
      'Catch unexpected DB errors without leaking SQL internals or stack traces to clients.',
    ],
    code: {
      javascript: `const ALLOWED_SORT = {
  price: 'price',
  createdAt: 'created_at',
};
const ALLOWED_ORDER = { asc: 'ASC', desc: 'DESC' };

async function listProducts(req, res, db) {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const sortKey = req.query.sortBy ?? 'createdAt';
    const orderKey = String(req.query.order ?? 'desc').toLowerCase();
    const minPrice = req.query.minPrice !== undefined ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : null;

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ error: 'page must be an integer >= 1' });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ error: 'limit must be an integer between 1 and 100' });
    }
    if (!ALLOWED_SORT[sortKey] || !ALLOWED_ORDER[orderKey]) {
      return res.status(400).json({ error: 'Invalid sortBy or order parameter' });
    }
    if ((minPrice !== null && !Number.isFinite(minPrice)) || (maxPrice !== null && !Number.isFinite(maxPrice))) {
      return res.status(400).json({ error: 'Prices must be valid numbers' });
    }
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
      return res.status(400).json({ error: 'minPrice cannot exceed maxPrice' });
    }

    const clauses = [];
    const params = [];
    if (req.query.category) {
      params.push(String(req.query.category).trim());
      clauses.push(\`category = $\${params.length}\`);
    }
    if (minPrice !== null) {
      params.push(minPrice);
      clauses.push(\`price >= $\${params.length}\`);
    }
    if (maxPrice !== null) {
      params.push(maxPrice);
      clauses.push(\`price <= $\${params.length}\`);
    }
    if (req.query.search) {
      params.push(\`%\${String(req.query.search).trim()}%\`);
      clauses.push(\`name ILIKE $\${params.length}\`);
    }

    const whereSql = clauses.length ? \`WHERE \${clauses.join(' AND ')}\` : '';
    const offset = (page - 1) * limit;
    const sortCol = ALLOWED_SORT[sortKey];
    const orderDir = ALLOWED_ORDER[orderKey];

    // Fetch limit + 1 to detect hasNext cleanly without extra COUNT(*) cost
    const sql = \`
      SELECT id, name, category, price, created_at
      FROM products
      \${whereSql}
      ORDER BY \${sortCol} \${orderDir}, id DESC
      LIMIT $\${params.length + 1} OFFSET $\${params.length + 2}
    \`;
    const { rows } = await db.query(sql, [...params, limit + 1, offset]);
    const hasNext = rows.length > limit;
    const items = hasNext ? rows.slice(0, limit) : rows;

    return res.status(200).json({
      items,
      pagination: { page, limit, hasNext },
    });
  } catch {
    return res.status(500).json({ error: 'Unable to fetch products right now' });
  }
}`,
    },
    followUpAnswers: [
      '400 = malformed syntax/params, 401 = unauthenticated, 403 = authenticated but forbidden, 422 = semantic validation failure, 429 = rate limit exceeded.',
      'Cursor/keyset pagination stays O(log N) on deep pages and never duplicates/skips items when new products are inserted.',
    ],
  },

  'dd-fullstack-auth-csrf': {
    timeComplexity: 'Instant Redis session revocation',
    spaceComplexity: 'HttpOnly Secure SameSite cookies',
    summary: 'Never store tokens in localStorage (XSS exfiltrates them). Prefer opaque HttpOnly; Secure; SameSite=Lax session cookies backed by Redis (instant logout) or short-lived JWT + rotating refresh-token family reuse detection.',
    edgeCases: [
      'Never combine `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true`.',
      'Always hash passwords with Argon2id or bcrypt (unique salt) — never SHA-256 or MD5.',
    ],
    code: {
      pseudocode: `// RECOMMENDED AUTH ARCHITECTURE (SaaS Web App)
1. Password Storage:
   - Argon2id (memory-hard) with per-user CSPRNG salt + rate limit / login backoff.

2. Login & Session Cookie (app.example.com <-> api.example.com):
   Set-Cookie: sid=<opaque-256bit-random>; HttpOnly; Secure; SameSite=Lax; Domain=.example.com; Path=/
   - Redis stores: sid -> { userId, role, device, expiresAt }
   - Instant logout / breach revocation: DEL sid (or delete all keys for userId!)

3. Alternative Stateless Access + Rotating Refresh:
   - Access JWT: 5–15 min TTL, kept in memory (never localStorage).
   - Refresh Token: HttpOnly cookie, rotated on EVERY refresh, stored hashed in DB with family_id.
   - Reuse Detection: if an already-rotated refresh token is replayed, revoke entire family_id immediately!

4. Defense Checklist:
   - XSS: React auto-escaping + strict Content-Security-Policy (no unsafe-inline) + DOMPurify for rich HTML.
   - CSRF: SameSite=Lax + Origin/Referer validation + anti-CSRF header token on mutating requests.
   - CORS: Explicit allow-list (https://app.example.com) + Access-Control-Allow-Credentials: true.`,
    },
    followUpAnswers: [
      'OAuth 2.1 PKCE binds authorization code exchange to a cryptographic code_verifier, stopping authorization code interception attacks — making Implicit Flow obsolete.',
    ],
  },

  'dd-ml-train-serve-skew': {
    timeComplexity: 'Chronological out-of-time split',
    spaceComplexity: 'Cost-matrix threshold tuning',
    summary: 'On 0.2% fraud imbalance, 99.8% accuracy equals a useless all-negative model. Evaluate with PR-AUC & asymmetric dollar cost, split chronologically to prevent future leakage, and align training/serving features via point-in-time joins.',
    edgeCases: [
      'Never oversample/SMOTE the validation or test split — keep evaluation distribution realistic.',
      'Fit scalers, encoders, and imputers strictly on the training fold only.',
    ],
    code: {
      python: `def optimal_threshold(y_true: list[int], y_prob: list[float], fp_cost: float = 20.0, fn_cost: float = 500.0):
    best_t = 0.5
    best_cost = float("inf")

    for step in range(1, 100):
        t = step / 100.0
        cost = 0.0
        for yt, yp in zip(y_true, y_prob):
            pred = 1 if yp >= t else 0
            if pred == 1 and yt == 0:
                cost += fp_cost
            elif pred == 0 and yt == 1:
                cost += fn_cost
        if cost < best_cost:
            best_cost = cost
            best_t = t

    return {"threshold": best_t, "expected_cost": best_cost}`,
    },
    followUpAnswers: [
      'Platt Scaling fits a parametric sigmoid (great for small validation sets); Isotonic Regression fits a monotonic step function (more flexible, needs more calibration samples to avoid overfit).',
      'Monitor covariate shift early without labels using PSI (Population Stability Index), KL divergence, and prediction-score distribution drift.',
    ],
  },

  'rep-stripe-http-parser': {
    timeComplexity: 'O(H log H + H · S)',
    spaceComplexity: 'O(H + S)',
    summary: 'Decompose into parseHeaderEntries() (handling q-weights, whitespace, malformed values, default q=1.0), track explicitly excluded q=0 tags, then match exact -> language prefix -> wildcard while deduplicating with a Set.',
    edgeCases: [
      'Preserve original casing from `supportedTags` while matching case-insensitively.',
      'Explicitly excluded tag (`de-DE;q=0`) must NOT be re-added later by wildcard `*`.',
      'Empty header, empty supported list, or malformed `q=abc` entries handled gracefully.',
    ],
    code: {
      javascript: `function parseHeaderEntries(header) {
  return header
    .split(',')
    .map((raw, orderIdx) => {
      const parts = raw.split(';').map((p) => p.trim()).filter(Boolean);
      if (!parts.length) return null;
      const tag = parts[0].toLowerCase();
      let q = 1.0;
      for (let i = 1; i < parts.length; i++) {
        const match = parts[i].match(/^q\\s*=\\s*([0-9]*\\.?[0-9]+)$/i);
        if (match) {
          const parsed = Number(match[1]);
          if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) q = parsed;
        }
      }
      return { tag, q, orderIdx };
    })
    .filter(Boolean)
    .sort((a, b) => b.q - a.q || a.orderIdx - b.orderIdx);
}

function parseAcceptLanguage(header, supportedTags) {
  if (!header || !supportedTags?.length) return [];

  const entries = parseHeaderEntries(header);
  const excluded = new Set(entries.filter((e) => e.q === 0).map((e) => e.tag));
  const supported = supportedTags.map((orig) => ({ orig, lower: orig.toLowerCase() }));

  const isExcluded = (lower) =>
    excluded.has(lower) || [...excluded].some((ex) => ex !== '*' && lower.startsWith(\`\${ex}-\`));

  const seen = new Set();
  const result = [];
  const emit = (item) => {
    if (!seen.has(item.lower) && !isExcluded(item.lower)) {
      seen.add(item.lower);
      result.push(item.orig);
    }
  };

  for (const entry of entries) {
    if (entry.q === 0) continue;
    if (entry.tag === '*') {
      for (const s of supported) emit(s);
    } else {
      // Exact match first, then regional prefix fallback (e.g., "fr" -> "fr-CA", "fr-FR")
      for (const s of supported) {
        if (s.lower === entry.tag) emit(s);
      }
      for (const s of supported) {
        if (s.lower.startsWith(\`\${entry.tag}-\`)) emit(s);
      }
    }
  }
  return result;
}`,
    },
    followUpAnswers: [
      'Keeping `excluded` (q=0) in its own Set checked inside `emit()` guarantees wildcards and prefix fallbacks never accidentally re-emit a forbidden locale.',
      'First 4 unit tests: (1) case/whitespace noise, (2) duplicate preferences, (3) q=0 exclusion + wildcard, (4) empty/malformed header tokens.',
    ],
  },

  'rep-flipkart-billing-lld': {
    timeComplexity: 'O(items + rules)',
    spaceComplexity: 'O(items + adjustments)',
    summary: 'Deterministic pricing pipeline using integer minor units (paise), extensible DiscountRule strategy interface (OCP) with stackability flags, membership tier loyalty earn/redeem caps, and full invoice audit breakdown.',
    edgeCases: [
      'Clamp payable total at >= 0 regardless of combined coupons or points.',
      'Separate invoice `preview()` (pure read) from `commit()` (atomic balance deduction).',
    ],
    code: {
      javascript: `class CategoryPercentRule {
  constructor(id, category, percent, stackable = true) {
    this.id = id;
    this.category = category;
    this.percent = percent;
    this.stackable = stackable;
  }
  apply(ctx) {
    const eligible = ctx.items
      .filter((it) => it.category === this.category)
      .reduce((sum, it) => sum + it.unitPriceMinor * it.quantity, 0);
    if (eligible <= 0) return { ruleId: this.id, applied: false, amountMinor: 0, reason: 'No matching category items' };
    const off = Math.floor((eligible * this.percent) / 100);
    return { ruleId: this.id, applied: true, amountMinor: off, reason: \`\${this.percent}% off \${this.category}\` };
  }
}

class FlatCouponRule {
  constructor(id, code, minSubtotalMinor, discountMinor, stackable = true) {
    this.id = id;
    this.code = code;
    this.minSubtotalMinor = minSubtotalMinor;
    this.discountMinor = discountMinor;
    this.stackable = stackable;
  }
  apply(ctx) {
    if (!ctx.couponCodes.includes(this.code)) {
      return { ruleId: this.id, applied: false, amountMinor: 0, reason: 'Coupon not provided' };
    }
    if (ctx.subtotalMinor < this.minSubtotalMinor) {
      return { ruleId: this.id, applied: false, amountMinor: 0, reason: 'Below minimum cart value' };
    }
    return { ruleId: this.id, applied: true, amountMinor: Math.min(this.discountMinor, ctx.remainingMinor), reason: \`Coupon \${this.code}\` };
  }
}

const DEFAULT_TIERS = {
  SILVER: { earnRatePct: 2, maxRedeemPct: 10 },
  GOLD: { earnRatePct: 5, maxRedeemPct: 20 },
  PLATINUM: { earnRatePct: 8, maxRedeemPct: 30 },
};

class BillingService {
  constructor(rules = [], tierPolicies = DEFAULT_TIERS, taxPct = 18) {
    this.rules = rules;
    this.tierPolicies = tierPolicies;
    this.taxPct = taxPct;
  }

  generateInvoice(user, items, couponCodes = [], redeemPoints = 0) {
    const subtotalMinor = items.reduce((s, it) => s + it.unitPriceMinor * it.quantity, 0);
    let remainingMinor = subtotalMinor;
    const adjustments = [];
    let lockedNonStackable = false;

    for (const rule of this.rules) {
      if (lockedNonStackable && !rule.stackable) {
        adjustments.push({ ruleId: rule.id, applied: false, amountMinor: 0, reason: 'Blocked by non-stackable promo' });
        continue;
      }
      const res = rule.apply({ user, items, couponCodes, subtotalMinor, remainingMinor });
      adjustments.push(res);
      if (res.applied) {
        remainingMinor = Math.max(0, remainingMinor - res.amountMinor);
        if (!rule.stackable) lockedNonStackable = true;
      }
    }

    const tier = this.tierPolicies[user.tier] || this.tierPolicies.SILVER;
    const maxRedeemMinor = Math.floor((remainingMinor * tier.maxRedeemPct) / 100);
    const pointsRedeemedMinor = Math.min(user.pointsBalanceMinor, redeemPoints, maxRedeemMinor);
    remainingMinor = Math.max(0, remainingMinor - pointsRedeemedMinor);

    const taxMinor = Math.floor((remainingMinor * this.taxPct) / 100);
    const finalPayableMinor = remainingMinor + taxMinor;
    const pointsEarnedMinor = Math.floor((finalPayableMinor * tier.earnRatePct) / 100);

    return { subtotalMinor, adjustments, pointsRedeemedMinor, taxMinor, finalPayableMinor, pointsEarnedMinor };
  }
}`,
    },
    followUpAnswers: [
      'Double-spend race on loyalty points: guard deduction with optimistic version (`UPDATE users SET points = points - $1, ver = ver + 1 WHERE id = $2 AND points >= $1`) inside the checkout DB transaction.',
    ],
  },

  'rep-amazon-rotten-oranges-lp': {
    timeComplexity: 'O(M·N) Part A · O(K log K) Part B',
    spaceComplexity: 'O(M·N) Part A · O(K) Part B',
    summary: 'Part A uses multi-source BFS pushing ALL initially rotten cells at t=0 and tracking remaining fresh oranges; Part B uses Huffman-style min-heap greedy merging the two smallest elements repeatedly.',
    edgeCases: [
      'Zero fresh oranges at start returns 0 immediately.',
      'Unreachable fresh oranges (blocked by 0s) returns -1.',
    ],
    code: {
      javascript: `function orangesRotting(grid) {
  const rows = grid.length, cols = grid[0].length;
  const queue = [];
  let fresh = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 2) queue.push([r, c]);
      else if (grid[r][c] === 1) fresh += 1;
    }
  }
  if (fresh === 0) return 0;

  const dirs = [[1,0], [-1,0], [0,1], [0,-1]];
  let head = 0, minutes = 0;
  while (head < queue.length && fresh > 0) {
    const levelEnd = queue.length;
    while (head < levelEnd) {
      const [r, c] = queue[head++];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
          grid[nr][nc] = 2;
          fresh -= 1;
          queue.push([nr, nc]);
        }
      }
    }
    minutes += 1;
  }
  return fresh === 0 ? minutes : -1;
}`,
      python: `from collections import deque
import heapq

def oranges_rotting(grid: list[list[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    q = deque()
    fresh = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                q.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1
    if fresh == 0:
        return 0
    minutes = 0
    while q and fresh > 0:
        for _ in range(len(q)):
            r, c = q.popleft()
            for dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1

def min_merge_cost(nums: list[int]) -> int:
    if len(nums) <= 1:
        return 0
    heap = nums[:]
    heapq.heapify(heap)
    total = 0
    while len(heap) > 1:
        a = heapq.heappop(heap)
        b = heapq.heappop(heap)
        s = a + b
        total += s
        heapq.heappush(heap, s)
    return total`,
    },
    followUpAnswers: [
      'Sparse 10^6 × 10^6 grid: store only occupied coordinates inside HashSets (`rottenSet`, `freshSet`) rather than allocating a dense 2D array.',
    ],
  },

  'rep-zomato-lfu-cache': {
    timeComplexity: 'O(1) get & put',
    spaceComplexity: 'O(capacity)',
    summary: 'Two hash maps: keyToNode + freqToList (each frequency owns a Doubly Linked List preserving LRU order). Track minFreq carefully: increment only when freqToList[minFreq] empties during promotion, reset to 1 on brand-new insertion.',
    edgeCases: [
      'capacity === 0 must never insert anything and always return -1 on get().',
      'Updating an existing key increments its frequency (counts as access!) and must NOT trigger eviction.',
    ],
    code: {
      javascript: `class LFUNode {
  constructor(key = null, value = null, freq = 1) {
    this.key = key;
    this.value = value;
    this.freq = freq;
    this.prev = null;
    this.next = null;
  }
}

class DoublyLinkedList {
  constructor() {
    this.head = new LFUNode();
    this.tail = new LFUNode();
    this.head.next = this.tail;
    this.tail.prev = this.head;
    this.size = 0;
  }
  addFront(node) {
    node.next = this.head.next;
    node.prev = this.head;
    this.head.next.prev = node;
    this.head.next = node;
    this.size += 1;
  }
  remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
    node.prev = node.next = null;
    this.size -= 1;
  }
  popLast() {
    if (this.size === 0) return null;
    const node = this.tail.prev;
    this.remove(node);
    return node;
  }
}

class LFUCache {
  constructor(capacity) {
    this.capacity = Math.max(0, capacity);
    this.keyToNode = new Map();
    this.freqToList = new Map();
    this.minFreq = 0;
  }

  _touch(node) {
    const oldList = this.freqToList.get(node.freq);
    oldList.remove(node);
    if (node.freq === this.minFreq && oldList.size === 0) {
      this.minFreq += 1;
    }
    node.freq += 1;
    if (!this.freqToList.has(node.freq)) {
      this.freqToList.set(node.freq, new DoublyLinkedList());
    }
    this.freqToList.get(node.freq).addFront(node);
  }

  get(key) {
    const node = this.keyToNode.get(key);
    if (!node) return -1;
    this._touch(node);
    return node.value;
  }

  put(key, value) {
    if (this.capacity === 0) return;
    if (this.keyToNode.has(key)) {
      const node = this.keyToNode.get(key);
      node.value = value;
      this._touch(node);
      return;
    }
    if (this.keyToNode.size >= this.capacity) {
      const victim = this.freqToList.get(this.minFreq).popLast();
      if (victim) this.keyToNode.delete(victim.key);
    }
    const newNode = new LFUNode(key, value, 1);
    this.keyToNode.set(key, newNode);
    if (!this.freqToList.has(1)) this.freqToList.set(1, new DoublyLinkedList());
    this.freqToList.get(1).addFront(newNode);
    this.minFreq = 1;
  }
}`,
    },
    followUpAnswers: [
      'Pure LFU suffers from cache pollution (old bursty items stay hot forever). W-TinyLFU (used in Caffeine) decays frequency counters periodically via Count-Min Sketch + admission window.',
    ],
  },

  'rep-phonepe-fitness-mc': {
    timeComplexity: 'O(1) book/cancel (amortized)',
    spaceComplexity: 'O(users + classes + bookings)',
    summary: 'In-memory service separating User, FitnessClass, and BookingService with tier quotas (Platinum 10 / Gold 5 / Silver 3), FIFO waitlist auto-promotion on cancel (>30 min before start), and strict per-class lock discipline.',
    edgeCases: [
      'Prevent double-booking the exact same class by the same user.',
      'Auto-promotion must skip waitlisted users who cancelled or already hit their monthly tier quota.',
    ],
    code: {
      javascript: `const TIER_LIMIT = { PLATINUM: 10, GOLD: 5, SILVER: 3 };

class BookingService {
  constructor() {
    this.users = new Map();   // userId -> { id, tier, activeBookings: Set }
    this.classes = new Map(); // classId -> { id, type, capacity, startMs, confirmed: Set, waitlist: [] }
  }

  registerUser(userId, tier = 'SILVER') {
    if (!TIER_LIMIT[tier]) throw new Error('Invalid tier');
    this.users.set(userId, { id: userId, tier, activeBookings: new Set() });
  }

  createClass(classId, type, capacity, startTimeMs) {
    this.classes.set(classId, {
      id: classId,
      type,
      capacity,
      startMs: startTimeMs,
      confirmed: new Set(),
      waitlist: [],
    });
  }

  bookClass(userId, classId) {
    const user = this.users.get(userId);
    const cls = this.classes.get(classId);
    if (!user || !cls) throw new Error('User or class not found');
    if (cls.confirmed.has(userId) || cls.waitlist.includes(userId)) {
      throw new Error('Already booked or waitlisted');
    }
    if (user.activeBookings.size >= TIER_LIMIT[user.tier]) {
      throw new Error('Monthly tier booking quota reached');
    }

    if (cls.confirmed.size < cls.capacity) {
      cls.confirmed.add(userId);
      user.activeBookings.add(classId);
      return { status: 'CONFIRMED', classId, userId };
    }
    cls.waitlist.push(userId);
    return { status: 'WAITLISTED', position: cls.waitlist.length, classId, userId };
  }

  cancelBooking(userId, classId, nowMs = Date.now()) {
    const user = this.users.get(userId);
    const cls = this.classes.get(classId);
    if (!user || !cls) throw new Error('User or class not found');

    if (cls.waitlist.includes(userId)) {
      cls.waitlist = cls.waitlist.filter((id) => id !== userId);
      return { status: 'WAITLIST_CANCELLED' };
    }
    if (!cls.confirmed.has(userId)) throw new Error('Booking not found');
    if (cls.startMs - nowMs < 30 * 60_000) {
      throw new Error('Cancellation window closed (<30 min before start)');
    }

    cls.confirmed.delete(userId);
    user.activeBookings.delete(classId);

    // Promote first eligible waitlisted user (FIFO)
    let promoted = null;
    while (cls.waitlist.length > 0 && cls.confirmed.size < cls.capacity) {
      const nextId = cls.waitlist.shift();
      const nextUser = this.users.get(nextId);
      if (nextUser && nextUser.activeBookings.size < TIER_LIMIT[nextUser.tier]) {
        cls.confirmed.add(nextId);
        nextUser.activeBookings.add(classId);
        promoted = nextId;
        break;
      }
    }
    return { status: 'CANCELLED', promotedUserId: promoted };
  }
}`,
    },
    followUpAnswers: [
      'Avoid deadlocks in multi-threaded languages (Java/Go) by acquiring locks in a fixed canonical order (e.g. class lock first, then user lock sorted by ID).',
    ],
  },

  'rep-flipkart-food-mc': {
    timeComplexity: 'O(R · I) order assignment',
    spaceComplexity: 'O(R + O)',
    summary: 'Model Restaurant + Order entities cleanly, inject RestaurantSelectionStrategy (LowestCost / HighestRating) for OCP extensibility, reserve capacity atomically, and guard order completion idempotently.',
    edgeCases: [
      'A restaurant missing even 1 item in the order is ineligible (no partial silent drops).',
      'Calling completeOrder() twice must NOT decrement activeOrders below zero.',
    ],
    code: {
      javascript: `class LowestCostStrategy {
  select(candidates) {
    return candidates.sort((a, b) => a.totalCost - b.totalCost)[0];
  }
}

class HighestRatingStrategy {
  select(candidates) {
    return candidates.sort((a, b) => b.restaurant.rating - a.restaurant.rating)[0];
  }
}

class FoodOrderService {
  constructor(strategies = { LOWEST_COST: new LowestCostStrategy(), HIGHEST_RATING: new HighestRatingStrategy() }) {
    this.restaurants = new Map();
    this.orders = new Map();
    this.strategies = strategies;
  }

  onboardRestaurant(id, menu, rating, maxActiveOrders) {
    this.restaurants.set(id, { id, menu, rating, maxActiveOrders, activeOrders: 0 });
  }

  placeOrder(orderId, items, strategyType = 'LOWEST_COST') {
    const strategy = this.strategies[strategyType];
    if (!strategy) throw new Error(\`Unknown strategy: \${strategyType}\`);

    const eligible = [];
    for (const r of this.restaurants.values()) {
      if (r.activeOrders >= r.maxActiveOrders) continue;
      let totalCost = 0;
      let canFulfill = true;
      for (const [item, qty] of Object.entries(items)) {
        if (!(item in r.menu)) { canFulfill = false; break; }
        totalCost += r.menu[item] * qty;
      }
      if (canFulfill) eligible.push({ restaurant: r, totalCost });
    }

    if (!eligible.length) throw new Error('No restaurant can fulfill this order right now');
    const chosen = strategy.select(eligible);
    chosen.restaurant.activeOrders += 1;

    const order = { orderId, restaurantId: chosen.restaurant.id, items, totalCost: chosen.totalCost, status: 'ACCEPTED' };
    this.orders.set(orderId, order);
    return order;
  }

  completeOrder(orderId) {
    const order = this.orders.get(orderId);
    if (!order || order.status === 'COMPLETED') return order; // idempotent
    order.status = 'COMPLETED';
    const r = this.restaurants.get(order.restaurantId);
    if (r) r.activeOrders = Math.max(0, r.activeOrders - 1);
    return order;
  }
}`,
    },
    followUpAnswers: [
      'Snapshot unit menu prices onto the Order object at acceptance time so later menu edits never alter historical bills.',
    ],
  },

  'rep-phonepe-pg-router': {
    timeComplexity: 'O(G) per payment route',
    spaceComplexity: 'O(G × windowSize)',
    summary: 'Adapter Pattern per PG, Strategy Pattern for weighted routing, and per-(PG, mode) sliding-window Circuit Breaker that automatically shifts traffic away from failing gateways and re-normalizes remaining healthy weights.',
    edgeCases: [
      'Zero healthy gateways returns explicit SERVICE_UNAVAILABLE error rather than looping infinitely.',
      'Half-open canary probes prevent flapping when a recovering PG returns briefly.',
    ],
    code: {
      javascript: `class RollingHealthTracker {
  constructor({ windowSize = 20, minSamples = 5, failThreshold = 0.5, cooldownMs = 30_000 } = {}) {
    this.cfg = { windowSize, minSamples, failThreshold, cooldownMs };
    this.stats = new Map(); // "pgId:mode" -> { outcomes: [], openUntil: 0 }
  }
  _get(key) {
    if (!this.stats.has(key)) this.stats.set(key, { outcomes: [], openUntil: 0 });
    return this.stats.get(key);
  }
  isHealthy(pgId, mode, nowMs = Date.now()) {
    const s = this._get(\`\${pgId}:\${mode}\`);
    return nowMs >= s.openUntil;
  }
  record(pgId, mode, success, nowMs = Date.now()) {
    const s = this._get(\`\${pgId}:\${mode}\`);
    s.outcomes.push(success ? 1 : 0);
    if (s.outcomes.length > this.cfg.windowSize) s.outcomes.shift();
    if (s.outcomes.length >= this.cfg.minSamples) {
      const okRate = s.outcomes.reduce((a, b) => a + b, 0) / s.outcomes.length;
      if (okRate < this.cfg.failThreshold) s.openUntil = nowMs + this.cfg.cooldownMs;
    }
  }
}

class PaymentRouter {
  constructor(healthTracker = new RollingHealthTracker()) {
    this.gateways = new Map();
    this.modeWeights = new Map(); // mode -> [{ pgId, weight }]
    this.healthTracker = healthTracker;
  }
  registerGateway(pgId, adapter, supportedModes) {
    this.gateways.set(pgId, { pgId, adapter, supportedModes: new Set(supportedModes) });
  }
  configureWeights(mode, weightsObj) {
    this.modeWeights.set(mode, Object.entries(weightsObj).map(([pgId, weight]) => ({ pgId, weight })));
  }
  _pickGateway(mode, nowMs) {
    const healthy = (this.modeWeights.get(mode) || []).filter(
      (entry) => this.gateways.get(entry.pgId)?.supportedModes.has(mode) && this.healthTracker.isHealthy(entry.pgId, mode, nowMs)
    );
    if (!healthy.length) return null;
    const total = healthy.reduce((s, e) => s + e.weight, 0);
    let r = Math.random() * total;
    for (const e of healthy) {
      r -= e.weight;
      if (r <= 0) return this.gateways.get(e.pgId);
    }
    return this.gateways.get(healthy[0].pgId);
  }
  async routeAndPay(req, nowMs = Date.now()) {
    const gw = this._pickGateway(req.mode, nowMs);
    if (!gw) throw new Error('NO_HEALTHY_GATEWAY');
    try {
      const res = await gw.adapter.charge(req);
      this.healthTracker.record(gw.pgId, req.mode, true, nowMs);
      return { gateway: gw.pgId, ...res };
    } catch (err) {
      this.healthTracker.record(gw.pgId, req.mode, false, nowMs);
      throw err;
    }
  }
}`,
    },
    followUpAnswers: [
      'Never blindly retry an ambiguous network timeout on PG_B without first checking PG_A transaction status or passing a universal idempotency key — otherwise you risk double-charging the user.',
    ],
  },

  'rep-amazon-locker-lld': {
    timeComplexity: 'O(1) size-bucket lookup',
    spaceComplexity: 'O(locations × compartments)',
    summary: 'Best-fit compartment allocation across XS..XL sizes, atomic compartment reservation, hashed time-limited 6-digit OTP generation, customer returns, and automatic 72-hour expiry cleanup.',
    edgeCases: [
      'Never assign a package to a smaller compartment.',
      'Rate-limit OTP attempts at physical kiosks to defeat 6-digit brute force.',
    ],
    code: {
      javascript: `const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL'];

class LockerService {
  constructor() {
    this.locations = new Map(); // locationId -> compartments[]
    this.activeAssignments = new Map(); // "loc:code" -> { compartment, pkgId, expiresAt }
  }

  addLocation(locationId, compartments) {
    this.locations.set(locationId, compartments.map((c) => ({ ...c, status: 'AVAILABLE' })));
  }

  assignAndDrop(locationId, pkg, nowMs = Date.now(), ttlMs = 72 * 3_600_000) {
    const comps = this.locations.get(locationId) || [];
    const minIdx = SIZE_ORDER.indexOf(pkg.size);
    let chosen = null;
    for (let sIdx = minIdx; sIdx < SIZE_ORDER.length; sIdx++) {
      chosen = comps.find((c) => c.status === 'AVAILABLE' && c.size === SIZE_ORDER[sIdx]);
      if (chosen) break;
    }
    if (!chosen) throw new Error('No compatible locker compartment available');

    chosen.status = 'OCCUPIED';
    const code = String(Math.floor(100000 + Math.random() * 900000));
    this.activeAssignments.set(\`\${locationId}:\${code}\`, {
      compartment: chosen,
      pkgId: pkg.id,
      expiresAt: nowMs + ttlMs,
    });
    return { compartmentId: chosen.id, size: chosen.size, code, expiresAt: nowMs + ttlMs };
  }

  pickupWithCode(locationId, code, nowMs = Date.now()) {
    const key = \`\${locationId}:\${code}\`;
    const entry = this.activeAssignments.get(key);
    if (!entry) throw new Error('Invalid pickup code');
    if (nowMs > entry.expiresAt) {
      entry.compartment.status = 'EXPIRED';
      this.activeAssignments.delete(key);
      throw new Error('Pickup code expired — returned to courier queue');
    }
    entry.compartment.status = 'AVAILABLE';
    this.activeAssignments.delete(key);
    return { unlockedCompartmentId: entry.compartment.id, pkgId: entry.pkgId };
  }
}`,
    },
    followUpAnswers: [
      'Offline kiosk unlock: use HMAC-based TOTP or asymmetric signed tokens verified locally with the kiosk’s cached public key when connectivity drops.',
    ],
  },

  'rep-uber-eats-hld': {
    timeComplexity: 'Homepage p95 < 150ms',
    spaceComplexity: 'H3 cell caching + Redis ZSETs',
    summary: 'Bucket user coordinates to H3 hex cells for high cache hit rates, split static menu metadata from volatile open/ETA signals, index geo-search in Elasticsearch/Redis GEO, and compute live "Most Ordered Nearby" via Kafka + Flink -> Redis Sorted Sets.',
    edgeCases: [
      'Caching by exact raw (lat, lng) achieves ~0% hit rate; snapping to H3 resolution 7–8 cells solves it.',
      'Timeout budget on ML ranker falls back cleanly to precomputed cell-level popularity.',
    ],
    code: {
      pseudocode: `// READ PATH (Homepage P95 < 150ms)
Client -> API Gateway -> Homepage Aggregator (parallel scatter-gather, 120ms budget)
  1. H3 Cell Resolver (snap lat, lng -> H3 res 7/8 cell_id)
  2. Geo Search Index (Elasticsearch / Redis GEO) -> Open restaurants in radius + filters
  3. Static Restaurant & Menu Cache (Redis / CDN)
  4. Dynamic Overlay Service (live open/closed, surge fee, ETA)
  5. Trending Badges (Redis ZREVRANGE trending:{city}:{h3_cell} 0 10)
  6. ML Ranker (strict 40ms timeout -> fallback to popularity sort)

// WRITE & TRENDING PIPELINE
Order Placed -> Kafka (orders.events)
  -> Apache Flink (1h sliding window by restaurant_id, dish_id, h3_cell)
  -> Update Redis Sorted Sets (most ordered restaurant / dish / count)
  -> Async Sink to ClickHouse / OLAP for analytics

// STORAGE SPLIT
- Postgres: Restaurants, Menus, Pricing (strong consistency)
- Cassandra / DynamoDB / Sharded Postgres: Orders (high write throughput)
- Elasticsearch: Full-text search, cuisine tags, geo-radius filtering`,
    },
    followUpAnswers: [
      'During dinner rain surges, serve cached menus + stale-while-revalidate rankings while aggressively protecting checkout writes via bulkhead isolation.',
    ],
  },

  'rep-atlassian-sheets-hld': {
    timeComplexity: 'Propagation < 200ms p95',
    spaceComplexity: 'Sparse cells + Op-Log + Snapshots',
    summary: 'Sparse storage keyed by immutable logical (row_uid, col_uid) + op-log & snapshots, sticky Sheet Coordinator routing WS editors for OT/CRDT conflict resolution, incremental formula DAG with cycle detection, and virtualized Canvas rendering.',
    edgeCases: [
      'Logical immutable RowIDs/ColIDs + fractional ordering avoid rewriting 1M formula references on every concurrent Insert Row.',
      'Detect circular formula references (`A1 -> B1 -> A1`) via DFS/Kahn before committing.',
    ],
    code: {
      pseudocode: `// STORAGE (Sparse — never allocate 1M empty cells!)
cells(sheet_id, row_uid, col_uid, raw_value, formula, computed_value, version)
sheet_ops(sheet_id, seq_num, author_id, op_json, ts)  // Append-only for Undo/Audit
sheet_snapshots(sheet_id, seq_num, s3_uri)            // Periodic fast-load checkpoints

// REAL-TIME COLLABORATION
100 Editors <-> WebSocket Gateways
  -> Consistent Hash Route -> Sticky Sheet Coordinator (in-memory hot sheet state)
       |-- Serialize / Transform concurrent edits (OT central seq OR CRDT LWW per cell)
       |-- Broadcast delta ops to subscribed editors (<200ms p95)
       |-- Persist op to Kafka/DB + async snapshot compaction

// FORMULA RECALCULATION ENGINE
Edit cell C -> parse dependencies -> update Formula DAG
  -> Cycle Check (mark #REF! / #CYCLE! cleanly)
  -> Topological walk of dirty downstream subgraph ONLY (cap/async queue huge cascades)`,
    },
    followUpAnswers: [
      'For a cell change cascading across 50,000 downstream cells, compute asynchronously in bounded chunks streaming progress updates to collaborators without blocking the main thread.',
    ],
  },

  'rep-amazon-sliding-max': {
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(K)',
    summary: 'Maintain a monotonic decreasing deque storing **indices**: pop expired front indices (`<= i - k`), pop smaller/equal back values (`<= nums[i]`), push `i`, and emit `nums[dq[0]]` once the first window completes.',
    edgeCases: [
      'k = 1 returns a copy of nums; k = nums.length returns [max(nums)].',
      'Negative numbers and duplicate max values work correctly when popping `<=` from the back.',
    ],
    code: {
      javascript: `function maxSlidingWindow(nums, k) {
  if (!nums.length || k <= 0) return [];
  const dq = []; // stores indices; values strictly decreasing front -> back
  const res = [];
  let head = 0;  // avoid O(K) Array.shift()

  for (let i = 0; i < nums.length; i++) {
    // Drop indices outside current window [i - k + 1, i]
    while (head < dq.length && dq[head] <= i - k) head += 1;

    // Maintain strictly decreasing values
    while (head < dq.length && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();

    dq.push(i);
    if (i >= k - 1) res.push(nums[dq[head]]);
  }
  return res;
}`,
      python: `from collections import deque

def max_sliding_window(nums: list[int], k: int) -> list[int]:
    if not nums or k <= 0:
        return []
    dq = deque()  # indices, values strictly decreasing
    res = []

    for i, val in enumerate(nums):
        while dq and dq[0] <= i - k:
            dq.popleft()
        while dq and nums[dq[-1]] <= val:
            dq.pop()
        dq.append(i)
        if i >= k - 1:
            res.append(nums[dq[0]])
    return res`,
    },
    followUpAnswers: [
      'Popping `<=` (not strictly `<`) ensures newer equal maximums replace older ones that would expire sooner — keeping deque smaller and strictly monotonic.',
      'For unbounded streaming telemetry, the deque holds at most K entries (O(K) memory) regardless of total stream length N.',
    ],
  },
};
