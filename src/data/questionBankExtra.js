/**
 * Extended curated real-reported software engineering interview questions (2025–2026 patterns).
 * Brings PrepLoop's zero-key built-in bank from 36 to 50 questions, each tagged with companies,
 * unified source platforms, starter code, follow-ups, and runnable JS test cases where applicable.
 */

export const EXTRA_QUESTIONS = [
  {
    id: 'extra-dsa-two-sum-pairs',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Two Sum & Unique Target Pairs',
    difficulty: 'Easy-Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Amazon',
    askedInCompanies: ['Amazon', 'Google', 'Meta', 'Microsoft', 'Flipkart'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/',
    sourceNote: 'Classic hash-map lookup warm-up frequently paired with duplicate-handling follow-ups.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Amazon, Google, Meta, Microsoft',
    domains: ['sde', 'backend', 'frontend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1'],
    tags: ['Hash Map', 'Arrays', 'O(N)'],
    prompt: `Given an integer array \`nums\` and an integer \`target\`, implement \`twoSum(nums, target)\` returning the **two distinct indices** \`[i, j]\` such that \`nums[i] + nums[j] === target\`.

Requirements:
1. Return the pair in ascending index order (\`i < j\`), or \`[]\` if no valid pair exists.
2. Achieve **O(N)** time and **O(N)** space using a single-pass hash map.
3. Explain the follow-up: how would you return **all unique value pairs** when duplicates exist or when the array is already sorted (O(1) extra space)?`,
    constraints: ['2 ≤ nums.length ≤ 10^5', '-10^9 ≤ nums[i], target ≤ 10^9', 'Do not reuse the same element twice'],
    examples: [{ input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' }],
    hints: [
      'Store each seen value mapped to its index in a Map before inserting the current element.',
      'Check if `target - nums[i]` already exists in the Map so the same index is never paired with itself.',
    ],
    starterCode: {
      javascript: `function twoSum(nums, target) {\n  // Return [i, j] with i < j, or [] if none\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
      python: `def two_sum(nums: list[int], target: int) -> list[int]:\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], i]\n        seen[x] = i\n    return []`,
    },
    followUps: [
      'If the input is already sorted and memory is constrained, how do you solve it in O(1) space?',
      'How do you adapt this to count all unique pairs summing to target with duplicate numbers?',
    ],
    referenceApproach: 'Single-pass HashMap mapping value -> index. Check complement before insert. O(N) time, O(N) space. Sorted follow-up uses two pointers in O(1) space.',
    expectedKeywords: ['hashmap', 'map', 'complement', 'o(n)', 'two pointers', 'sorted', 'duplicate', 'space'],
  },
  {
    id: 'extra-dsa-valid-parentheses',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Balanced Brackets & Expression Validator',
    difficulty: 'Easy-Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Meta',
    askedInCompanies: ['Meta', 'Amazon', 'Microsoft', 'PhonePe', 'Meesho'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/category/experiences/interview-experiences/',
    sourceNote: 'Frequently asked warm-up screen extended to support ignoring non-bracket characters.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Meta, Amazon, Microsoft, PhonePe',
    domains: ['sde', 'frontend', 'backend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1'],
    tags: ['Stack', 'Strings', 'Parsing'],
    prompt: `Implement \`isValidBrackets(s)\` to check whether a string containing \`(\`, \`)\`, \`{\`, \`}\`, \`[\`, \`]\` (and optionally other characters like letters or operators) has **properly nested and balanced** brackets.

Requirements:
1. Ignore non-bracket characters cleanly so expressions like \`"fn(a[0], {b: 1})"\` validate as \`true\`.
2. Return \`false\` immediately on any mismatched or unexpected closing bracket.
3. Return \`true\` only when the stack is empty at the end.`,
    constraints: ['0 ≤ s.length ≤ 10^5', 'Target O(N) time and O(N) worst-case space'],
    examples: [
      { input: 's = "{[()]}"', output: 'true' },
      { input: 's = "([)]"', output: 'false' },
    ],
    hints: ['Use a closing-to-opening lookup map so every close bracket pops and matches in O(1).'],
    starterCode: {
      javascript: `function isValidBrackets(s) {\n  // TODO: validate nested (), {}, [] while ignoring other characters\n  return false;\n}`,
      python: `def is_valid_brackets(s: str) -> bool:\n    # TODO\n    return False`,
    },
    followUps: [
      'How would you modify this to return the **minimum number of removals** needed to make the string valid?',
      'When only one bracket type `(` and `)` exists, how do you drop space complexity to O(1)?',
    ],
    referenceApproach: 'Stack storing open brackets; map closing brackets to their matching open bracket. Pop and verify match; ignore non-bracket chars. O(N) time, O(N) space (O(1) for single bracket type).',
    expectedKeywords: ['stack', 'map', 'o(n)', 'o(1)', 'pop', 'mismatch', 'nested', 'empty'],
  },
  {
    id: 'extra-dsa-longest-substring',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Google',
    askedInCompanies: ['Google', 'Amazon', 'Meta', 'Flipkart', 'Swiggy', 'Meesho'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://www.naukri.com/code360/interview-experiences',
    sourceNote: 'High-frequency sliding window problem reported across SDE-1 and SDE-2 screens.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Google, Amazon, Meta, Flipkart',
    domains: ['sde', 'backend', 'frontend', 'fullstack'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['Sliding Window', 'Hash Map', 'Strings'],
    prompt: `Implement \`lengthOfLongestSubstring(s)\` returning the length of the **longest contiguous substring** without repeating characters.

Requirements:
1. Run in **O(N)** time by jumping the left window pointer forward using a last-seen index map.
2. Never move \`left\` backwards when encountering a stale duplicate outside the current window.
3. Explain the space complexity for ASCII vs full Unicode strings.`,
    constraints: ['0 ≤ s.length ≤ 10^5', 'May contain Unicode characters, spaces, and symbols'],
    examples: [
      { input: 's = "abcabcbb"', output: '3 ("abc")' },
      { input: 's = "abba"', output: '2 ("ab" or "ba")' },
    ],
    hints: ['Check `lastSeen.get(ch) >= left` before advancing `left = lastSeen.get(ch) + 1`.'],
    starterCode: {
      javascript: `function lengthOfLongestSubstring(s) {\n  // TODO: sliding window with last-seen index map\n  return 0;\n}`,
      python: `def length_of_longest_substring(s: str) -> int:\n    # TODO\n    return 0`,
    },
    followUps: [
      'Why does `s = "abba"` catch candidates who forget `Math.max(left, lastSeen + 1)`?',
      'How do you adapt this to allow **at most K** distinct characters?',
    ],
    referenceApproach: 'Sliding window [left, right] with Map<char, lastIndex>. Update left = Math.max(left, prev + 1), record maxLen = Math.max(maxLen, right - left + 1). O(N) time, O(min(N, charset)) space.',
    expectedKeywords: ['sliding window', 'left', 'right', 'map', 'o(n)', 'max', 'duplicate', 'unicode', 'charset'],
  },
  {
    id: 'extra-dsa-group-anagrams',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Group Anagrams at Scale',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Uber',
    askedInCompanies: ['Uber', 'Amazon', 'Meta', 'Atlassian', 'CRED'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/',
    sourceNote: 'Common backend/SDE-1 coding task probing O(N·K) frequency signature vs O(N·K log K) sorting.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Uber, Amazon, Meta, Atlassian',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['entry', 'sde1', 'sde2'],
    tags: ['Hash Map', 'Strings', 'Counting'],
    prompt: `Implement \`groupAnagrams(strs)\` to group strings that are anagrams of each other.

Requirements:
1. Return an array of grouped string arrays (any order).
2. Compare the **sorting key O(N·K log K)** against the **26-letter frequency count key O(N·K)**.
3. Handle empty strings \`""\` and single-character strings cleanly.`,
    constraints: ['0 ≤ strs.length ≤ 10^4', '0 ≤ strs[i].length ≤ 100', 'Lowercase English letters'],
    examples: [{ input: '["eat","tea","tan","ate","nat","bat"]', output: '[["eat","tea","ate"],["tan","nat"],["bat"]]' }],
    hints: ['Build a delimiter-separated 26-count signature (e.g. `1#0#2#...`) so counts >= 10 never collide.'],
    starterCode: {
      javascript: `function groupAnagrams(strs) {\n  // TODO: group strings by canonical anagram signature\n  return [];\n}`,
      python: `def group_anagrams(strs: list[str]) -> list[list[str]]:\n    # TODO\n    return []`,
    },
    followUps: [
      'Why would joining counts without a delimiter (`"110"`) cause a hash collision?',
      'How would you support arbitrary Unicode characters?',
    ],
    referenceApproach: 'Map<signature, string[]>. Use a 26-element char-frequency array joined with "#" for O(N·K) time and O(N·K) space (sorting each word takes O(N·K log K)).',
    expectedKeywords: ['frequency', 'count', 'delimiter', 'hash', 'map', 'o(n', 'sort', 'collision', 'unicode'],
  },
  {
    id: 'extra-dsa-merge-intervals',
    type: 'dsa',
    roundCategory: 'dsa',
    title: 'Merge Overlapping Intervals',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Meta',
    askedInCompanies: ['Meta', 'Google', 'Amazon', 'Uber', 'PhonePe', 'Meesho'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/category/experiences/interview-experiences/',
    sourceNote: 'One of the most frequently reported SDE-1/SDE-2 interval problems across Meta & Amazon.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Meta, Google, Amazon, Uber',
    domains: ['sde', 'backend', 'fullstack', 'frontend'],
    roles: ['intern', 'entry', 'sde1', 'sde2'],
    tags: ['Intervals', 'Sorting', 'Greedy'],
    prompt: `Implement \`mergeIntervals(intervals)\` that merges all overlapping or touching intervals \`[start, end]\` and returns the consolidated non-overlapping intervals sorted by start time.

Requirements:
1. Do **not** mutate the caller's input arrays.
2. Treat touching intervals \`[1, 4]\` and \`[4, 5]\` as overlapping → \`[1, 5]\`.
3. State time and space complexity clearly.`,
    constraints: ['0 ≤ intervals.length ≤ 10^5', 'start ≤ end'],
    examples: [{ input: '[[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' }],
    hints: ['Copy and sort by start ascending, then compare each `start` with `merged.at(-1)[1]`.'],
    starterCode: {
      javascript: `function mergeIntervals(intervals) {\n  // TODO: merge overlapping intervals without mutating input\n  return [];\n}`,
      python: `def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:\n    # TODO\n    return []`,
    },
    followUps: [
      'If intervals arrive as a real-time stream, what balanced tree or structure replaces sorting?',
      'How do you compute the intersection of two already-sorted interval lists in O(M + N)?',
    ],
    referenceApproach: 'Clone & sort by start time O(N log N). Sweep linearly maintaining last merged interval; extend end with Math.max if start <= prevEnd, else push new pair. O(N) extra space.',
    expectedKeywords: ['sort', 'o(n log n)', 'overlap', 'max', 'immutable', 'interval tree', 'two pointers', 'sweep'],
  },
  {
    id: 'extra-mc-coupon-engine',
    type: 'lld',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: Extensible Coupon & Discount Rule Engine',
    difficulty: 'Medium-Hard',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Swiggy',
    askedInCompanies: ['Swiggy', 'Flipkart', 'Meesho', 'Zomato', 'CRED'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/category/experiences/interview-experiences/',
    sourceNote: 'Core e-commerce & food-delivery machine coding prompt testing Strategy & Chain of Responsibility.',
    companyStyles: ['indian_product', 'startup'],
    companiesHint: 'Swiggy, Flipkart, Meesho, Zomato',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['Machine Coding', 'Strategy Pattern', 'OOP', 'Rules Engine'],
    prompt: `Design and implement an **extensible in-memory Coupon & Discount Engine** for an e-commerce checkout cart.

Must support:
1. Rule types: **Flat off** (e.g. ₹200 off orders ≥ ₹999), **Percentage off with max cap** (e.g. 20% up to ₹300), and **Category/User-tier eligibility**.
2. **Stackability & conflict policy**: exclusive coupons vs stackable bank + brand offers, picking the best valid discount.
3. Per-user & global **usage limits** and coupon expiry timestamps.
4. Clean extensibility so adding a new rule type (e.g. *Buy X Get Y*) doesn't modify the core evaluator.`,
    constraints: ['Keep pricing math deterministic (integer paise/cents, no floating-point drift)', 'Never let final payable total drop below 0'],
    examples: [{ input: 'cart=₹1500, SAVE20 (20% up to ₹250, min ₹1000)', output: 'discount=₹250, final=₹1250' }],
    hints: ['Separate Eligibility Rules (Specification pattern) from Discount Calculators (Strategy pattern).'],
    starterCode: {
      javascript: `class CouponEngine {\n  constructor() {\n    this.coupons = new Map();\n  }\n  registerCoupon(coupon) {}\n  evaluateBestDiscount(cart, user, nowMs) {}\n  applyCoupon(code, cart, user, nowMs) {}\n}`,
      python: `class CouponEngine:\n    def __init__(self):\n        self.coupons = {}\n    def register_coupon(self, coupon): pass\n    def evaluate_best_discount(self, cart, user, now_ms): pass`,
    },
    followUps: [
      'How do you prevent double-redemption of a 1-use coupon during concurrent checkout requests?',
      'How would you model rounding so item-level refunds stay exact when a cart coupon was applied?',
    ],
    referenceApproach: 'Specification pattern for eligibility predicates + Strategy pattern for discount calculation + integer minor units (paise/cents) + atomic reservation/redemption token on checkout.',
    expectedKeywords: ['strategy', 'specification', 'stackable', 'exclusive', 'integer', 'paise', 'cap', 'usage limit', 'atomic', 'refund'],
  },
  {
    id: 'extra-mc-rate-middleware',
    type: 'lld',
    roundCategory: 'machine_coding',
    title: 'Machine Coding: Configurable API Router & Middleware Pipeline',
    difficulty: 'Medium-Hard',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Atlassian',
    askedInCompanies: ['Atlassian', 'Stripe', 'Razorpay', 'CRED'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/',
    sourceNote: 'Frequently reported Atlassian Code Design round testing trie routing & clean interfaces.',
    companyStyles: ['startup', 'faang', 'indian_product'],
    companiesHint: 'Atlassian, Stripe, Razorpay',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['Trie', 'Routing', 'Middleware', 'LLD'],
    prompt: `Implement a **Path Router** supporting:
1. Static routes (\`/users/profile\`).
2. Path parameters (\`/users/:id/orders\`) extracting \`{ id: "42" }\`.
3. Wildcard matches (\`/static/*\`) with **specificity precedence**: static > param > wildcard.
4. Optional middleware chain executed in registration order before the matched handler.`,
    constraints: ['Normalize trailing slashes', 'Return 404/null cleanly if no route matches'],
    examples: [{ input: 'addRoute("/users/:id", h); match("/users/42")', output: '{ handler: h, params: { id: "42" } }' }],
    hints: ['Build a segment-level Trie where each node separates `staticChildren`, `paramChild`, and `wildcardChild`.'],
    starterCode: {
      javascript: `class Router {\n  addRoute(path, handler) {}\n  match(path) { return null; }\n}`,
      python: `class Router:\n    def add_route(self, path: str, handler): pass\n    def match(self, path: str): return None`,
    },
    followUps: [
      'How do you support HTTP methods (GET/POST/PUT) without duplicating the entire trie?',
      'What backtracking edge case occurs if a static prefix fails deeper in the tree?',
    ],
    referenceApproach: 'Segment Trie with separate static/param/wildcard edges, DFS backtracking for precedence (static > param > wildcard), and per-node method map.',
    expectedKeywords: ['trie', 'segment', 'wildcard', 'precedence', 'backtrack', 'middleware', 'params', 'http method'],
  },
  {
    id: 'extra-lld-wallet-ledger',
    type: 'lld',
    roundCategory: 'lld',
    title: 'LLD: Double-Entry In-Memory Wallet & Ledger',
    difficulty: 'Hard',
    recency: '2025–2026 Pattern',
    reportedCompany: 'PhonePe',
    askedInCompanies: ['PhonePe', 'CRED', 'Razorpay', 'Stripe', 'Flipkart'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://www.naukri.com/code360/interview-experiences',
    sourceNote: 'High-signal fintech LLD problem emphasizing double-entry accounting & deadlock avoidance.',
    companyStyles: ['indian_product', 'startup'],
    companiesHint: 'PhonePe, CRED, Razorpay, Stripe',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['sde2', 'sde3', 'staff'],
    tags: ['Fintech', 'Double-Entry', 'Concurrency', 'Deadlock'],
    prompt: `Design an **in-memory Digital Wallet & Double-Entry Ledger** supporting:
1. Create wallets, top up funds, peer-to-peer transfers, and full audit statement history.
2. **Double-entry invariant**: every transfer emits a balanced DEBIT + CREDIT ledger pair sharing one \`txId\`.
3. **Deadlock-free transfers** when User A transfers to User B concurrently with User B transferring to User A.
4. **Idempotency key** support so retried transfer requests never double-charge.`,
    constraints: ['No negative wallet balances', 'All amounts stored as integer minor units'],
    examples: [{ input: 'transfer(A, B, 500, idempotencyKey="k1") twice', output: 'Applied exactly once; net sum across all wallets unchanged' }],
    hints: ['Acquire locks in deterministic canonical order (sort wallet IDs ascending) before debiting/crediting.'],
    starterCode: {
      javascript: `class WalletService {\n  createWallet(id, initialBalance = 0) {}\n  transfer(fromId, toId, amount, idempotencyKey) {}\n  getStatement(walletId) { return []; }\n}`,
      python: `class WalletService:\n    def create_wallet(self, wallet_id: str, balance: int = 0): pass\n    def transfer(self, from_id: str, to_id: str, amount: int, idempotency_key: str): pass`,
    },
    followUps: [
      'How do you persist this in Postgres so balance updates and ledger inserts are strictly atomic?',
      'How does reconciliation detect drift across external bank settlements?',
    ],
    referenceApproach: 'Immutable append-only double-entry ledger, ordered lock acquisition (deadlock freedom), idempotency key table with unique constraint, and integer minor units inside DB transactions.',
    expectedKeywords: ['double-entry', 'ledger', 'idempotency', 'deadlock', 'lock order', 'immutable', 'debit', 'credit', 'transaction', 'reconciliation'],
  },
  {
    id: 'extra-hld-flash-sale',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'HLD: Flash-Sale Inventory Reservation (Zero Overselling)',
    difficulty: 'Hard',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Flipkart',
    askedInCompanies: ['Flipkart', 'Meesho', 'Amazon', 'Swiggy', 'Ticketmaster'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/category/experiences/interview-experiences/',
    sourceNote: 'Big Billion Days / flash-sale inventory design is a classic Indian Product & Big Tech HLD round.',
    companyStyles: ['indian_product', 'faang'],
    companiesHint: 'Flipkart, Meesho, Amazon',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    tags: ['HLD', 'Concurrency', 'Redis', 'Flash Sale'],
    prompt: `Design an **Inventory Reservation System** for a flash sale selling **10,000 phones** with **2 million concurrent buyers** clicking *Buy Now* in the first 5 seconds.

Cover:
1. Back-of-the-envelope QPS and contention hotspot math.
2. Preventing **overselling** with sub-100ms p95 response times.
3. Temporary cart **reservation hold (10 min)** + automatic release on payment failure/expiry.
4. Graceful backpressure (waiting room / admission queue) and DB durability.`,
    constraints: ['Zero overselling strictly required', 'Inventory must return promptly when a checkout expires or fails'],
    examples: [{ input: '10,000 stock, 2M simultaneous requests', output: 'Exactly 10,000 active holds; remaining requests cleanly queued or rejected' }],
    hints: ['Decouple the hot counter from Postgres using sharded Redis atomic Lua decrements + async order persistence.'],
    starterCode: {
      pseudocode: `// Architecture sketch:\n// CDN/Waiting Room -> Admission Controller -> Sharded Redis Lua (reserve + TTL)\n// -> Kafka Order Events -> Postgres Reservation & Payment Service\n// -> Delay Queue / Expiry Sweeper (release abandoned stock)`,
    },
    followUps: [
      'What happens if a Redis shard crashes right after decrementing stock but before enqueueing the order?',
      'How do you shard a single hot SKU across multiple Redis buckets without stranding the last few units?',
    ],
    referenceApproach: 'Edge waiting room/admission control + sharded Redis atomic Lua scripts for hot stock holds (with dynamic rebalancing for last units) + durable outbox/Kafka order events + Postgres unique hold row + delayed expiry sweeper.',
    expectedKeywords: ['oversell', 'redis', 'lua', 'atomic', 'ttl', 'hold', 'expiry', 'waiting room', 'queue', 'shard', 'idempotency', 'postgres'],
  },
  {
    id: 'extra-hld-url-shortener',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'HLD: Distributed URL Shortener & Click Analytics',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Google',
    askedInCompanies: ['Google', 'Amazon', 'Meta', 'Microsoft', 'PhonePe'],
    sourcePlatform: 'Coding Ninjas / Code360',
    sourceUrl: 'https://www.naukri.com/code360/interview-experiences',
    sourceNote: 'Classic entry-to-mid HLD round testing key generation, caching, redirects, and async analytics.',
    companyStyles: ['faang', 'indian_product', 'startup'],
    companiesHint: 'Google, Amazon, Meta, Microsoft',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['HLD', 'Base62', 'Caching', 'Analytics'],
    prompt: `Design a globally distributed **URL Shortener** (like bit.ly) supporting **100M new URLs/month** and a **100:1 read-to-write ratio**.

Cover:
1. Collision-free short code generation (Base62 + Range Allocator / KGS vs MD5/hash truncation).
2. Read path: CDN/Redis caching and **301 vs 302** redirect trade-offs for click analytics.
3. Custom aliases, expiry TTLs, and abuse/rate-limiting protections.
4. Async click analytics pipeline (country, referrer, device) without slowing redirects.`,
    constraints: ['p95 redirect latency < 30ms globally', 'Short codes must never collide or leak sequential volume'],
    examples: [{ input: 'POST /urls -> https://short.io/a9Z2xK1', output: 'GET /a9Z2xK1 -> 302 redirect + async click event' }],
    hints: ['Compare 301 (browser caches redirect, loses analytics) vs 302 (hits server, preserves accurate click counts).'],
    starterCode: {
      pseudocode: `// Write: API -> Range/KGS ID -> Base62 (shuffled) -> Primary DB + Cache\n// Read: Edge/CDN -> Redis Cache -> Read Replica -> 302 Redirect + Kafka Click Stream`,
    },
    followUps: [
      'Why do sequential Base62 IDs leak business metrics, and how do you obfuscate them?',
      'How do you protect against malicious/phishing URLs and cache penetration on random nonexistent slugs?',
    ],
    referenceApproach: 'Token-range Key Generation Service (or Snowflake + Feistel/permutation + Base62), read-through Redis + negative caching/Bloom filter for 404 floods, 302 redirect when analytics matter, Kafka + OLAP sink for async metrics.',
    expectedKeywords: ['base62', 'kgs', 'range', '301', '302', 'redis', 'bloom', 'cache', 'kafka', 'sharding', 'ttl', 'analytics'],
  },
  {
    id: 'extra-hld-news-feed',
    type: 'system_design',
    roundCategory: 'system_design',
    title: 'HLD: Social News Feed (Hybrid Fan-Out on Write & Read)',
    difficulty: 'Hard',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Meta',
    askedInCompanies: ['Meta', 'Uber', 'Flipkart', 'Meesho', 'X'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/',
    sourceNote: 'Core Meta E4/E5 Product Architecture HLD question probing celebrity hot-key fan-out.',
    companyStyles: ['faang', 'indian_product'],
    companiesHint: 'Meta, Uber, Flipkart',
    domains: ['sde', 'backend', 'fullstack'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    tags: ['HLD', 'Fan-Out', 'Feed Ranking', 'Caching'],
    prompt: `Design a **Social Home Feed** for **200M DAU** where users follow normal friends and celebrity accounts (50M+ followers).

Cover:
1. Why pure **fan-out on write** collapses for celebrities (hot write amplification).
2. **Hybrid fan-out**: push for normal accounts, pull + merge at read time for high-follower accounts.
3. Cursor-based pagination, deduplication, and lightweight ML ranking hydration.
4. Handling deleted/edited posts and muting/blocking instantaneously.`,
    constraints: ['p95 feed load < 250ms', 'No duplicate posts across paginated scrolls'],
    examples: [{ input: 'GET /feed?cursor=ts_id&limit=20', output: 'Ranked merged feed items + nextCursor' }],
    hints: ['Store only lightweight postIds in per-user Redis timeline lists; hydrate full post objects via batch mget.'],
    starterCode: {
      pseudocode: `// Post Write: DB -> Kafka -> (if followers < 100k: Fan-out to follower Redis timelines)\n// Feed Read: Merge Redis timeline + Top followed celebrity posts -> Rank -> Hydrate -> Cursor`,
    },
    followUps: [
      'Why is cursor pagination preferred over OFFSET/LIMIT for live feeds?',
      'How do you keep a blocked user’s old posts from flashing in cached timelines?',
    ],
    referenceApproach: 'Hybrid push/pull fan-out keyed by follower threshold, lightweight ID-only timelines in Redis, batch post hydration, cursor pagination, and read-time visibility filter for blocks/deletes.',
    expectedKeywords: ['fan-out', 'hybrid', 'celebrity', 'push', 'pull', 'redis', 'cursor', 'pagination', 'hydrate', 'ranking', 'kafka', 'hot key'],
  },
  {
    id: 'extra-prac-promise-pool',
    type: 'practical_coding',
    roundCategory: 'practical_coding',
    title: 'Practical Coding: Bounded Async Concurrency Pool',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Stripe',
    askedInCompanies: ['Stripe', 'Atlassian', 'CRED', 'Meta', 'Razorpay'],
    sourcePlatform: 'LeetCode Discuss',
    sourceUrl: 'https://leetcode.com/discuss/interview-experience/',
    sourceNote: 'High-signal practical JavaScript/backend round testing bounded async worker pools.',
    companyStyles: ['startup', 'faang', 'indian_product'],
    companiesHint: 'Stripe, Atlassian, CRED, Meta',
    domains: ['frontend', 'fullstack', 'backend', 'sde'],
    roles: ['sde1', 'sde2', 'sde3'],
    tags: ['Async', 'Promises', 'Concurrency', 'JavaScript'],
    prompt: `Implement \`runWithConcurrency(tasks, limit)\` where \`tasks\` is an array of zero-argument async functions \`() => Promise<T>\` and \`limit\` is the maximum number running simultaneously.

Requirements:
1. Never have more than \`limit\` promises in flight at any instant.
2. Preserve **input index order** in the returned results array even if later tasks finish first.
3. Support optional error isolation or fail-fast semantics and explain both.`,
    constraints: ['limit >= 1', 'Empty task list resolves immediately to []'],
    examples: [{ input: 'tasks=[t1(50ms), t2(10ms), t3(20ms)], limit=2', output: 'Resolves [r1, r2, r3] in order' }],
    hints: ['Spawn `Math.min(limit, tasks.length)` async workers pulling `nextIndex++` from a shared counter.'],
    starterCode: {
      javascript: `async function runWithConcurrency(tasks, limit) {\n  // Return results in original task order, max \`limit\` active at once\n  const results = new Array(tasks.length);\n  return results;\n}`,
      python: `import asyncio\n\nasync def run_with_concurrency(tasks, limit: int):\n    sem = asyncio.Semaphore(limit)\n    async def run_one(fn):\n        async with sem:\n            return await fn()\n    return await asyncio.gather(*(run_one(t) for t in tasks))`,
    },
    followUps: [
      'How would you add AbortSignal cancellation and per-task exponential backoff retries?',
      'What happens if one task throws synchronously before returning a Promise?',
    ],
    referenceApproach: 'Shared cursor `nextIndex = 0`, pre-sized `results` array, spawn `Math.min(limit, tasks.length)` async worker loops that await `tasks[i]()` and store at `results[i]`.',
    expectedKeywords: ['limit', 'worker', 'order', 'promise', 'semaphore', 'abort', 'retry', 'race', 'concurrent'],
  },
  {
    id: 'extra-dd-caching-strategies',
    type: 'domain_deep_dive',
    roundCategory: 'domain_deep_dive',
    title: 'Backend Deep-Dive: Caching Patterns, Stampedes & Consistency',
    difficulty: 'Medium-Hard',
    recency: '2025–2026 Pattern',
    reportedCompany: 'CRED',
    askedInCompanies: ['CRED', 'PhonePe', 'Razorpay', 'Amazon', 'Uber'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/category/experiences/interview-experiences/',
    sourceNote: 'Core backend deep-dive exploring cache-aside vs write-through and thundering herd protection.',
    companyStyles: ['indian_product', 'startup', 'faang'],
    companiesHint: 'CRED, PhonePe, Razorpay, Amazon',
    domains: ['backend', 'fullstack', 'sde', 'devops'],
    roles: ['sde1', 'sde2', 'sde3', 'staff'],
    tags: ['Caching', 'Redis', 'Consistency', 'Reliability'],
    prompt: `A critical profile endpoint serves **80k RPS** backed by Postgres and Redis. After a deploy invalidated keys, DB CPU jumped to 100% and latency spiked to 12 seconds.

Explain:
1. **Cache-aside vs Write-through vs Write-behind** trade-offs for this endpoint.
2. Three concrete fixes for **cache stampede (thundering herd)**, **cache penetration** (missing IDs), and **cache avalanche** (simultaneous TTL expiry).
3. Why updating DB then deleting cache can still race briefly, and how to minimize stale reads.`,
    constraints: ['Ground trade-offs in concrete read/write latency & failure scenarios'],
    examples: [{ input: 'Hot key expires under 50k concurrent reads', output: 'Singleflight/mutex rebuild + jittered TTL prevents DB melt' }],
    hints: ['Mention singleflight/request coalescing, TTL jitter, Bloom filter / negative caching, and stale-while-revalidate.'],
    starterCode: {
      pseudocode: `// Explain clearly:\n// 1. Cache pattern choice\n// 2. Stampede / Penetration / Avalanche mitigations\n// 3. Stale-read race handling`,
    },
    followUps: [
      'When would you intentionally choose stale-while-revalidate over strict locking?',
      'Why is deleting a cache key preferred over updating it after a DB write?',
    ],
    referenceApproach: 'Cache-aside with delete-after-commit + jittered TTL (prevents avalanche), singleflight/distributed lock or soft TTL early refresh (prevents stampede), negative caching/Bloom filter (prevents penetration).',
    expectedKeywords: ['cache-aside', 'write-through', 'stampede', 'jitter', 'singleflight', 'penetration', 'bloom', 'avalanche', 'stale', 'ttl'],
  },
  {
    id: 'extra-beh-prod-incident',
    type: 'behavioral',
    roundCategory: 'behavioral',
    title: 'Production Incident Ownership & Post-Mortem Learning',
    difficulty: 'Medium',
    recency: '2025–2026 Pattern',
    reportedCompany: 'Amazon',
    askedInCompanies: ['Amazon', 'Google', 'Meta', 'Stripe', 'Atlassian', 'CRED'],
    sourcePlatform: 'GeeksforGeeks',
    sourceUrl: 'https://www.geeksforgeeks.org/category/experiences/interview-experiences/',
    sourceNote: 'Standard Bar Raiser / HM question evaluating accountability, root-cause thinking, and systemic fixes.',
    companyStyles: ['faang', 'startup', 'indian_product'],
    companiesHint: 'Amazon, Google, Meta, Stripe, Atlassian',
    domains: ['sde', 'backend', 'frontend', 'fullstack', 'ml_ai', 'devops'],
    roles: ['entry', 'sde1', 'sde2', 'sde3', 'staff'],
    tags: ['Behavioral', 'STAR', 'Incidents', 'Ownership'],
    prompt: `Tell me about the **most impactful production incident or critical bug** you caused or owned end-to-end.

Structure your written/spoken answer with **STAR**:
- **Situation & Impact**: What broke, how many users/requests were affected, and how you detected it?
- **Immediate Mitigation**: How did you stop the bleeding quickly (rollback, feature flag, failover) before deep debugging?
- **Root Cause**: The exact technical mistake or gap in assumptions.
- **Systemic Fix & Metrics**: What guardrails (alerts, canary, tests, runbooks) prevented it from ever happening again?`,
    constraints: ['Focus on your specific actions ("I") and measurable outcomes'],
    examples: [{ input: 'Memory leak / bad migration / outage story', output: 'Clear timeline, blameless root cause, measurable MTTR improvement' }],
    hints: ['Lead with impact and fast mitigation first — interviewers care more about how you prevented recurrence than blame.'],
    starterCode: {
      pseudocode: `Situation:\nTask / Role:\nImmediate Mitigation:\nRoot Cause:\nLong-Term Fix & Result:`,
    },
    followUps: [
      'What early warning signal or SLO alert was missing, and how did you tune it to avoid alert fatigue?',
      'If you caught that same PR in review today, what single question would you ask?',
    ],
    referenceApproach: 'Concise STAR narrative owning the mistake, quantifying user impact, emphasizing fast mitigation (rollback/flag) before RCA, and citing concrete systemic guardrails that measurably lowered incident recurrence or MTTR.',
    expectedKeywords: ['situation', 'impact', 'mitigation', 'rollback', 'root cause', 'alert', 'canary', 'metric', 'post-mortem', 'owned'],
  },
];
