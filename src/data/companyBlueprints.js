/**
 * Real-world reported interview loop blueprints synthesized from publicly reported candidate
 * experiences on LeetCode Discuss, GeeksforGeeks, and Naukri Code360 (Coding Ninjas) (2025–2026).
 */

export const FEATURED_COMPANIES = [
  'Amazon',
  'Google',
  'Flipkart',
  'Stripe',
  'Microsoft',
  'Razorpay',
  'Zomato',
  'Atlassian',
  'Uber',
  'Swiggy',
  'PhonePe',
  'Meesho',
];

export const COMPANY_BLUEPRINTS = {
  amazon: {
    company: 'Amazon',
    trackId: 'faang',
    reportedWindow: '2025–2026 Reports',
    sources: [
      { platform: 'GeeksforGeeks', label: 'Amazon SDE-1 Off-Campus (Aug 2025)', url: 'https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-i-off-campus-2025/' },
      { platform: 'LeetCode Discuss', label: 'Amazon SDE-1/SDE-2 Loop (2025–2026)', url: 'https://leetcode.com/discuss/interview-experience/7407012/' },
    ],
    summary: 'Reported loops pair 2 DSA/coding questions with Amazon Leadership Principles (Ownership, Dive Deep, Learn & Be Curious) in nearly every round, finishing with a Bar Raiser.',
    rounds: [
      { roundNumber: 1, type: 'dsa', label: 'Round 1 · OA / Coding Screen (2 Problems)', durationMin: 45, note: 'Reported: Intervals/Greedy, Rotten Oranges, Heap min-sum, plus Work Style LP signals.' },
      { roundNumber: 2, type: 'dsa', label: 'Round 2 · Technical DSA + 2 LPs', durationMin: 55, note: 'Reported: Brute-force to optimal + dry run (e.g. Subarrays, Tree Width, Next Greater) + Dive Deep LP.' },
      { roundNumber: 3, type: 'system_design', label: 'Round 3 · High-Level Design (HLD) + LPs', durationMin: 55, note: 'Mandatory for SDE-1 to SDE-3: Scalable service design & trade-offs paired with Leadership Principles.' },
      { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Bar Raiser (4–5 Leadership Principles)', durationMin: 50, note: 'Reported: Deep past-project probing, conflicts, negative feedback, and measurable ownership.' },
    ],
  },
  google: {
    company: 'Google',
    trackId: 'faang',
    reportedWindow: 'Dec 2025 Reports',
    sources: [
      { platform: 'LeetCode Discuss', label: 'Google SDE-1 Experience (Dec 2025)', url: 'https://leetcode.com/discuss/interview-experience/7414988/' },
    ],
    summary: 'Structured 45-min whiteboard/doc loops: 5 min clarify → 15 min approach & edge cases → 20 min clean coding → 5 min complexity analysis & follow-up scaling.',
    rounds: [
      { roundNumber: 1, type: 'dsa', label: 'Round 1 · Preliminary Phone Screen (DSA)', durationMin: 45, note: 'Strict edge-case discussion before coding; heavy signal on communication & clean optimal code.' },
      { roundNumber: 2, type: 'dsa', label: 'Round 2 · Algorithmic Coding & Follow-Ups', durationMin: 45, note: 'Graph/DP/Tree core problem with progressive harder follow-up constraints.' },
      { roundNumber: 3, type: 'system_design', label: 'Round 3 · High-Level System Design (HLD)', durationMin: 50, note: 'Mandatory for SDE-1 to SDE-3: End-to-end scale, data modeling, and latency/consistency trade-offs.' },
      { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Googleyness & Leadership', durationMin: 40, note: 'Ambiguity, collaboration, constructive disagreement, and engineering judgment.' },
    ],
  },
  flipkart: {
    company: 'Flipkart',
    trackId: 'indian_product',
    reportedWindow: '2025 Reports',
    sources: [
      { platform: 'LeetCode Discuss', label: 'Flipkart SDE-2 Loop (2025)', url: 'https://leetcode.com/discuss/post/6933851/' },
      { platform: 'LeetCode Discuss', label: 'Flipkart SDE-1 Machine Coding', url: 'https://leetcode.com/discuss/interview-question/1496034/flipkart-sde-1-offer/' },
    ],
    summary: 'Signature modular Machine Coding (in-memory, extensible OOP, runnable demo) followed by PS/DS, High-Level Design, and a practical Hiring Manager discussion.',
    rounds: [
      { roundNumber: 1, type: 'lld', label: 'Round 1 · Machine Coding (Extensible In-Memory)', durationMin: 60, note: 'Reported: E-commerce billing/discounts, chat support app, or cab matching — clean OOP & edge cases.' },
      { roundNumber: 2, type: 'dsa', label: 'Round 2 · PS/DS Coding (2 Mediums)', durationMin: 45, note: 'Reported: Binary tree rightmost leaf, missing smallest non-negative, linked list arithmetic.' },
      { roundNumber: 3, type: 'system_design', label: 'Round 3 · HLD System Design', durationMin: 50, note: 'Reported: Real-time tournament leaderboard / event logging library / zero-lag notifications.' },
      { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Hiring Manager & Projects', durationMin: 35, note: 'Reported: Past challenges, conflict resolution, app feedback, and team fit.' },
    ],
  },
  stripe: {
    company: 'Stripe',
    trackId: 'startup',
    reportedWindow: '2026 Reports',
    sources: [
      { platform: 'LeetCode Discuss', label: 'Stripe Backend & Practical Loop (2026)', url: 'https://leetcode.com/discuss/post/8597814/stripe-interview-experience-by-anonymous-fhk5/' },
    ],
    summary: 'Skips traditional LeetCode trick DSA in favor of multi-part practical string/API parsing, working in existing codebases, debugging unfamiliar bugs, and deep project ownership.',
    rounds: [
      { roundNumber: 1, type: 'practical_coding', label: 'Round 1 · Multi-Part Practical Coding Screen', durationMin: 50, note: 'Reported: Incremental string/HTTP/JSON parsing with growing requirements & edge cases.' },
      { roundNumber: 2, type: 'practical_coding', label: 'Round 2 · Bug Hunt / Unfamiliar Codebase', durationMin: 50, note: 'Reported: Trace root cause, preserve existing behavior, write targeted fix & tests.' },
      { roundNumber: 3, type: 'system_design', label: 'Round 3 · Integration & Payment Reliability Design', durationMin: 50, note: 'Reported: Idempotency, webhook replay safety, rate limiting, and clean API contracts.' },
      { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Engineering Experience Deep-Dive', durationMin: 45, note: 'Reported: Complex project ownership, trade-offs, mentoring, and measurable impact.' },
    ],
  },
  microsoft: {
    company: 'Microsoft',
    trackId: 'faang',
    reportedWindow: '2025–2026 Reports',
    sources: [
      { platform: 'Naukri Code360', label: 'Microsoft SE-2 & SDE-1 (Oct–Dec 2025)', url: 'https://www.naukri.com/code360/interview-experiences/microsoft' },
      { platform: 'LeetCode Discuss', label: 'Microsoft L61 SDE-2 Drive (Nov 2025)', url: 'https://leetcode.com/discuss/interview-experience/7356816/' },
    ],
    summary: 'Balanced 4–5 round drive testing clean DSA implementation, LLD/system component design (e.g., PhotoCache), CS/domain depth, and collaborative HM engineering culture.',
    rounds: [
      { roundNumber: 1, type: 'dsa', label: 'Round 1 · Coding & Data Structures', durationMin: 45, note: 'Focus on clean readable code, edge cases, and dry-run correctness.' },
      { roundNumber: 2, type: 'lld', label: 'Round 2 · Component / LLD Design', durationMin: 50, note: 'Reported: Cache / PhotoCache / object modeling with extensibility & concurrency.' },
      { roundNumber: 3, type: 'system_design', label: 'Round 3 · System Architecture (L61+)', durationMin: 50, note: 'Cloud scale, reliability, data partitioning, and API contracts.' },
      { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Hiring Manager / AA Round', durationMin: 40, note: 'Deep past-project architecture, collaboration, and growth mindset.' },
    ],
  },
  razorpay: {
    company: 'Razorpay',
    trackId: 'startup',
    reportedWindow: '2025–2026 Reports',
    sources: [
      { platform: 'Naukri Code360', label: 'Razorpay Experiences (2025)', url: 'https://www.naukri.com/code360/interview-experiences/razorpay' },
      { platform: 'LeetCode Discuss', label: 'Razorpay SSE Experience (Apr 2025)', url: 'https://leetcode.com/discuss/interview-experience/6651036/' },
    ],
    summary: 'Practical fintech backend & API rigor: CRUD/service design, payment webhook idempotency, DBMS/OS/OOP depth, plus strong DSA screening for junior roles.',
    rounds: [
      { roundNumber: 1, type: 'practical_coding', label: 'Round 1 · Practical Coding / API Design', durationMin: 50, note: 'Clean CRUD/service module, validation, error handling, and idempotency.' },
      { roundNumber: 2, type: 'domain_deep_dive', label: 'Round 2 · DB Internals, OS & Backend Craft', durationMin: 45, note: 'Transactions, isolation levels, indexing, caching, and concurrency.' },
      { roundNumber: 3, type: 'system_design', label: 'Round 3 · Payments / High-Throughput HLD', durationMin: 50, note: 'Webhook retries, ledger consistency, DLQ, and multi-vendor failover.' },
      { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Hiring Manager & Ownership', durationMin: 35, note: 'Fintech reliability mindset, incidents owned, and cross-team delivery.' },
    ],
  },
  zomato: {
    company: 'Zomato',
    trackId: 'indian_product',
    reportedWindow: '2025–2026 Reports',
    sources: [
      { platform: 'LeetCode Discuss', label: 'Zomato SDE-1 UI & Backend (2025–2026)', url: 'https://thita.ai/blog/take-homes/zomato-take-home-assignment' },
      { platform: 'Naukri Code360', label: 'Community Reports (2025–2026)', url: 'https://www.naukri.com/code360/interview-experiences' },
    ],
    summary: 'Fast-paced 3–4 round loops mixing intense coding/machine coding (LFU cache, JS Event Loop / React reconciliation for UI) with system design and EM/VP culture fit.',
    rounds: [
      { roundNumber: 1, type: 'dsa', label: 'Round 1 · Intensive DSA / Core Coding', durationMin: 45, note: 'Reported: LFU Cache, DP/Graphs, or JS Event Loop + React reconciliation (UI track).' },
      { roundNumber: 2, type: 'lld', label: 'Round 2 · Machine Coding / Domain Design', durationMin: 50, note: 'Live screen-share coding focused on speed, clean modularity, and state handling.' },
      { roundNumber: 3, type: 'system_design', label: 'Round 3 · Hyperlocal Scale / HLD', durationMin: 45, note: 'Live order tracking, dispatch latency, surge traffic, and caching.' },
      { roundNumber: 4, type: 'behavioral', label: 'Round 4 · EM / VP Culture & Motivation', durationMin: 35, note: 'High ownership, expectations, product thinking, and long-term fit.' },
    ],
  },
};

export function findCompanyBlueprint(companyName = '') {
  const key = companyName.trim().toLowerCase();
  if (!key) return null;
  if (COMPANY_BLUEPRINTS[key]) return COMPANY_BLUEPRINTS[key];
  const matchKey = Object.keys(COMPANY_BLUEPRINTS).find(
    (k) => key.includes(k) || k.includes(key)
  );
  return matchKey ? COMPANY_BLUEPRINTS[matchKey] : null;
}
