/**
 * Enriches EVERY DSA practice question (all 160 curated + any AI-generated)
 * with consistent LeetCode-style:
 *  - Input / Output Examples
 *  - Constraints
 *  - Progressive Hints
 *  - Multi-approach breakdown (Brute Force -> Better -> Optimal with Time/Space)
 *  - Multi-language starter boilerplate (reusing src/utils/boilerplate.js)
 */

import { DSA_HANDCRAFTED_SPECS } from '../data/practiceDsaSpecs.js';
import { getBoilerplateForLanguage } from './boilerplate.js';

const SUBTOPIC_DEFAULTS = {
  Arrays: {
    examples: [
      { input: 'nums = [2, 1, 5, 1, 3, 2]', output: 'Computed array result per problem invariant', explanation: 'Trace indices carefully for empty, single-element, and all-negative edge cases.' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4', 'Target: O(N) time, O(1) extra space where feasible'],
    brute: { name: 'Brute Force', time: 'O(N^2)', space: 'O(1)', intuition: 'Enumerate all index pairs/subarrays and check the condition directly.' },
    better: { name: 'Sorting / Extra Space', time: 'O(N log N) or O(N)', space: 'O(N)', intuition: 'Sort or store prefix/frequency state in an auxiliary structure.' },
    sig: 'function solveArray(nums) {\n  // TODO: implement optimal single-pass solution\n}',
  },
  'Two Pointers': {
    examples: [
      { input: 'nums = [1, 2, 3, 4, 6], target = 6', output: 'Indices or filtered result satisfying pointer condition', explanation: 'Move left/right pointers based on monotonicity without revisiting pairs.' },
    ],
    constraints: ['1 <= n <= 10^5', 'Handle duplicate values & boundary crossover (l < r vs l <= r)', 'Target: O(N) time, O(1) extra space'],
    brute: { name: 'All Pairs', time: 'O(N^2)', space: 'O(1)', intuition: 'Test every (i, j) pair with nested loops.' },
    better: { name: 'Hash Lookup', time: 'O(N)', space: 'O(N)', intuition: 'Track previously seen elements in a Set/Map.' },
    sig: 'function solveTwoPointers(nums, target) {\n  let l = 0, r = nums.length - 1;\n  // TODO: converge pointers while maintaining invariant\n}',
  },
  'Hash Map': {
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: 'O(1)-lookup frequency/index result', explanation: 'Store previously seen keys/counts before or after checking complement.' },
    ],
    constraints: ['1 <= n <= 10^5', 'Handle negative keys, duplicates, and integer overflow', 'Target: O(N) average time, O(N) space'],
    brute: { name: 'Nested Scan', time: 'O(N^2)', space: 'O(1)', intuition: 'Scan remaining elements for each index.' },
    better: { name: 'Sort + Scan', time: 'O(N log N)', space: 'O(1) or O(N)', intuition: 'Group identical values by sorting first.' },
    sig: 'function solveHashMap(nums, k) {\n  const map = new Map();\n  // TODO: track frequencies/indices for O(1) lookup\n}',
  },
  'Sliding Window': {
    examples: [
      { input: 's = "abcabcbb" or nums = [2, 3, 1, 2, 4, 3], k = 7', output: 'Optimal window length / count / max', explanation: 'Expand right pointer; shrink left pointer while invariant is violated (or satisfied).' },
    ],
    constraints: ['1 <= n <= 10^5', 'Verify window monotonicity (if negative numbers exist, use Prefix Sum + Map)', 'Target: O(N) time'],
    brute: { name: 'Check Every Subarray', time: 'O(N^2)', space: 'O(1)', intuition: 'Re-evaluate each [l..r] substring/subarray from scratch.' },
    better: { name: 'Binary Search + Check', time: 'O(N log N)', space: 'O(N)', intuition: 'Binary search answer length and check fixed window validity.' },
    sig: 'function solveWindow(input, k) {\n  let left = 0;\n  // TODO: expand right, shrink left, track best answer\n}',
  },
  'Prefix Sum & Intervals': {
    examples: [
      { input: 'intervals = [[1,3],[2,6],[8,10]] (or prefix queries [l, r])', output: 'Merged intervals / O(1) range result', explanation: 'Check closed [s, e] vs half-open [s, e) endpoint semantics.' },
    ],
    constraints: ['1 <= n <= 10^5', 'Handle empty, single, and touching intervals cleanly', 'Target: O(N log N) sorting or O(1) query'],
    brute: { name: 'Re-scan Every Query/Pair', time: 'O(N * Q) or O(N^2)', space: 'O(1)', intuition: 'Sum each range or check all interval pairs directly.' },
    better: { name: 'Aux Array / Map', time: 'O(N log N)', space: 'O(N)', intuition: 'Track deltas or sorted endpoints separately.' },
    sig: 'function solveIntervals(intervals) {\n  intervals.sort((a, b) => a[0] - b[0]);\n  // TODO: sweep or accumulate prefix sums\n}',
  },
  'Binary Search': {
    examples: [
      { input: 'nums = [1, 3, 5, 7, 9, 11], target = 7', output: 'Index or minimum feasible answer', explanation: 'Always use overflow-safe mid = lo + Math.floor((hi - lo) / 2).' },
    ],
    constraints: ['1 <= n <= 10^5', 'Search space must be monotonic', 'Target: O(log N) or O(N log(Range))'],
    brute: { name: 'Linear Search', time: 'O(N)', space: 'O(1)', intuition: 'Test every element or candidate value one by one.' },
    better: { name: 'Jump / Exponential Search', time: 'O(sqrt(N))', space: 'O(1)', intuition: 'Skip blocks before scanning linearly.' },
    sig: 'function binarySearch(nums, target) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = lo + ((hi - lo) >> 1);\n    // TODO: narrow [lo, hi] safely\n  }\n  return -1;\n}',
  },
  'Stack & Queue': {
    examples: [
      { input: 'items = [2, 1, 5, 6, 2, 3]', output: 'Resolved monotonic / LIFO-FIFO output', explanation: 'Each element is pushed and popped at most once -> amortized O(N).' },
    ],
    constraints: ['1 <= n <= 10^5', 'Handle empty stack checks before peek/pop', 'Target: O(N) time, O(N) space'],
    brute: { name: 'Nested Lookahead', time: 'O(N^2)', space: 'O(1)', intuition: 'Scan left/right from each element to locate its boundary.' },
    better: { name: 'Ordered Set / Heap', time: 'O(N log N)', space: 'O(N)', intuition: 'Maintain sorted active candidates.' },
    sig: 'function solveStack(items) {\n  const stack = [];\n  // TODO: maintain monotonic / LIFO invariant\n}',
  },
  'Linked List': {
    examples: [
      { input: 'head = [1, 2, 3, 4, 5]', output: 'Transformed head node (no extra array copy)', explanation: 'Use a dummy sentinel head node to simplify edge cases at index 0.' },
    ],
    constraints: ['0 <= nodes <= 10^5', 'Avoid cycles/dangling pointers', 'Target: O(N) time, O(1) extra space'],
    brute: { name: 'Copy Values to Array', time: 'O(N)', space: 'O(N)', intuition: 'Dump node values to an array, manipulate, and rebuild list.' },
    better: { name: 'Recursion', time: 'O(N)', space: 'O(N) stack', intuition: 'Clean recursive pointer flips (risks stack overflow on huge lists).' },
    sig: 'function solveList(head) {\n  const dummy = { val: 0, next: head };\n  // TODO: rewire pointers in-place safely\n  return dummy.next;\n}',
  },
  'Heap / Priority Queue': {
    examples: [
      { input: 'nums = [3, 2, 1, 5, 6, 4], k = 2', output: 'Top-K / K-way merged result', explanation: 'Keep heap size bounded to K for O(N log K) time.' },
    ],
    constraints: ['1 <= k <= n <= 10^5', 'Clarify streaming vs in-memory constraints', 'Target: O(N log K) time, O(K) space'],
    brute: { name: 'Full Sort', time: 'O(N log N)', space: 'O(N)', intuition: 'Sort the entire dataset even when K << N.' },
    better: { name: 'Balanced BST', time: 'O(N log K)', space: 'O(K)', intuition: 'Ordered set supports delete/predecessor at higher constant factor.' },
    sig: 'function solveTopK(nums, k) {\n  // TODO: maintain bounded Min-Heap of size k\n}',
  },
  Greedy: {
    examples: [
      { input: 'items = [choice_1, choice_2, ...]', output: 'Globally optimal count / value', explanation: 'Verify local greedy choice with an exchange argument or counterexample.' },
    ],
    constraints: ['1 <= n <= 10^5', 'Watch for edge cases where greedy fails (e.g., negative weights)', 'Target: O(N log N) or O(N)'],
    brute: { name: 'Explore All Subsets', time: 'O(2^N)', space: 'O(N)', intuition: 'Try every include/exclude decision recursively.' },
    better: { name: 'Dynamic Programming', time: 'O(N^2)', space: 'O(N)', intuition: 'Solve via overlapping subproblems when greedy cannot be proven.' },
    sig: 'function solveGreedy(items) {\n  // TODO: sort by greedy key and commit locally optimal choices\n}',
  },
  'Backtracking & Recursion': {
    examples: [
      { input: 'candidates = [1, 2, 3]', output: 'All valid combinations / permutations / paths', explanation: 'Follow choose -> explore -> unchoose and push a shallow copy at base case.' },
    ],
    constraints: ['1 <= n <= 20 (exponential output space)', 'Skip duplicates cleanly when input repeats', 'Prune invalid branches early'],
    brute: { name: 'Generate All & Filter', time: 'O(N! or 2^N)', space: 'O(N)', intuition: 'Build full search tree and filter validity only at leaves.' },
    better: { name: 'Pruned Backtracking', time: 'O(valid states)', space: 'O(N) stack', intuition: 'Terminate invalid branches early using O(1) constraint sets.' },
    sig: 'function solveBacktrack(nums) {\n  const res = [], path = [];\n  function dfs(start) {\n    // TODO: choose -> explore -> unchoose\n  }\n  dfs(0);\n  return res;\n}',
  },
  'Trees & Graphs': {
    examples: [
      { input: 'n = 4, edges = [[0,1],[1,2],[2,3]] (or root tree)', output: 'Traversal / shortest depth / topological order', explanation: 'Track visited set for graphs to prevent infinite loops on cycles.' },
    ],
    constraints: ['1 <= V <= 10^5, 0 <= E <= 2 * 10^5', 'Handle disconnected graphs & skewed trees', 'Target: O(V + E) time'],
    brute: { name: 'Repeated Path Search', time: 'O(V * (V + E))', space: 'O(V)', intuition: 'Re-traverse subtrees/paths without memoizing or tracking visited nodes.' },
    better: { name: 'DFS / BFS Traversal', time: 'O(V + E)', space: 'O(V)', intuition: 'Visit each vertex and edge once; use queue for shortest unweighted path.' },
    sig: 'function solveGraph(n, edges) {\n  const adj = Array.from({ length: n }, () => []);\n  for (const [u, v] of edges) adj[u].push(v);\n  // TODO: BFS/DFS traversal with visited tracking\n}',
  },
  'Tries & Strings': {
    examples: [
      { input: 'words = ["app", "apple", "api"], prefix = "ap"', output: 'Matching prefix / pattern index result', explanation: 'Operations run in O(L) where L is word length, independent of dictionary count N.' },
    ],
    constraints: ['1 <= words.length <= 5 * 10^4', 'Lowercase English letters (unless Unicode specified)', 'Target: O(L) lookup'],
    brute: { name: 'Scan All Words / Substrings', time: 'O(N * L)', space: 'O(1)', intuition: 'Compare prefix against every word linearly.' },
    better: { name: 'Sorted List + Binary Search', time: 'O(L log N)', space: 'O(N * L)', intuition: 'Binary search prefix range in sorted dictionary.' },
    sig: 'class TrieNode {\n  constructor() {\n    this.children = new Map();\n    this.isEnd = false;\n  }\n}\nfunction solveTrie(words, prefix) {\n  // TODO: insert words and query prefix\n}',
  },
  'Bit Manipulation': {
    examples: [
      { input: 'n = 13 (binary 1101) or nums = [4, 1, 2, 1, 2]', output: 'Bitwise result (e.g., 4 or 3 set bits)', explanation: 'Leverage a ^ a = 0 and n & (n - 1) clearing the lowest set bit.' },
    ],
    constraints: ['32-bit signed integers (watch unsigned >>> in JS)', 'Target: O(N) time, O(1) extra space'],
    brute: { name: 'HashMap / String Binary', time: 'O(N)', space: 'O(N)', intuition: 'Count frequencies in a map or convert integers to binary strings.' },
    better: { name: 'Per-Bit Loop', time: 'O(32 * N)', space: 'O(1)', intuition: 'Inspect each bit position independently.' },
    sig: 'function solveBits(nums) {\n  // TODO: apply XOR / mask invariant in O(1) space\n}',
  },
  'Union-Find & Shortest Path': {
    examples: [
      { input: 'n = 5, edges = [[0,1,4],[1,2,2],[0,2,8]]', output: 'Min distance / connected components / cycle flag', explanation: 'Watch for negative edge weights (use Bellman-Ford instead of Dijkstra).' },
    ],
    constraints: ['1 <= V <= 10^5, 0 <= E <= 2 * 10^5', 'Handle unreachable nodes cleanly (Infinity / -1)', 'Target: O((V + E) log V) or O(E * alpha(V))'],
    brute: { name: 'All-Paths Relaxation', time: 'O(V * E)', space: 'O(V)', intuition: 'Relax all edges V-1 times regardless of weights.' },
    better: { name: 'Lazy Dijkstra / DSU', time: 'O((V + E) log V)', space: 'O(V + E)', intuition: 'Pop smallest tentative distance (or compress DSU parent pointers).' },
    sig: 'function solveShortestPath(n, edges, src) {\n  const dist = new Array(n).fill(Infinity);\n  dist[src] = 0;\n  // TODO: relax edges using Min-Heap or Union-Find\n  return dist;\n}',
  },
  'Dynamic Programming': {
    examples: [
      { input: 'state input (e.g., n = 5 or nums = [1,2,3])', output: 'Optimal min/max/count answer', explanation: 'Define dp[state] clearly, write base cases, then state transition before optimizing space.' },
    ],
    constraints: ['1 <= n <= 10^4 (check mod 10^9 + 7 if counting)', 'Avoid exponential recomputation', 'Target: polynomial time with space compression'],
    brute: { name: 'Plain Recursion', time: 'O(2^N)', space: 'O(N) stack', intuition: 'Explore all overlapping subproblems directly.' },
    better: { name: 'Top-Down Memoization', time: 'O(States * Transition)', space: 'O(States)', intuition: 'Cache computed subproblem results in a table or Map.' },
    sig: 'function solveDP(nums) {\n  const dp = new Array(nums.length + 1).fill(0);\n  // TODO: initialize base cases and transition\n  return dp[nums.length];\n}',
  },
};

/**
 * Returns an enriched DSA practice question with guaranteed:
 * - examples[] ({ input, output, explanation })
 * - constraints[]
 * - hints[]
 * - approaches[] ({ name, time, space, intuition })
 * - starterCode (multi-language object)
 * - solutions (optional per-language solutions map)
 */
export function getPracticeDsaSpec(question) {
  if (!question) return null;
  const handcrafted = DSA_HANDCRAFTED_SPECS[question.id] || null;
  const def = SUBTOPIC_DEFAULTS[question.subTopic] || SUBTOPIC_DEFAULTS.Arrays;

  const starterCode = {
    ...(def.sig ? { javascript: def.sig } : {}),
    ...(question.codeSnippet ? { javascript: question.codeSnippet } : {}),
    ...(handcrafted?.starterCode || {}),
  };

  // For coding editor starter, if a question ONLY has a full codeSnippet (not handcrafted),
  // extract its function/class signature as a clean empty boilerplate so we don't spoil the answer!
  const editorStarterCode = handcrafted?.starterCode
    ? handcrafted.starterCode
    : buildCleanStarterFromSnippet(question.codeSnippet || def.sig, question.title);

  const examples = handcrafted?.examples || question.examples || def.examples;
  const constraints = handcrafted?.constraints || question.constraints || def.constraints;
  const hints = handcrafted?.hints || [
    ...(question.hint ? [question.hint] : []),
    def.better.intuition,
  ];

  const approaches = handcrafted?.approaches || [
    def.brute,
    def.better,
    {
      name: `${question.subTopic} Optimal`,
      time: extractComplexity(question.modelAnswer, 'time') || (question.subTopic === 'Binary Search' ? 'O(log N)' : 'O(N)'),
      space: extractComplexity(question.modelAnswer, 'space') || 'O(1)–O(N)',
      intuition: (question.modelAnswer || '').replace(/\*\*|`/g, '').slice(0, 260),
    },
  ];

  const solutions = {
    ...(handcrafted?.solutions || {}),
    ...(!handcrafted?.solutions?.javascript && question.codeSnippet ? { javascript: question.codeSnippet } : {}),
  };

  return {
    examples,
    constraints,
    hints,
    approaches,
    starterCode: editorStarterCode,
    solutions,
    getStarterForLang: (lang) =>
      getBoilerplateForLanguage({ title: question.title, starterCode: editorStarterCode || starterCode }, lang),
  };
}

function buildCleanStarterFromSnippet(snippet = '', title = 'Solution') {
  const fnMatch = snippet.match(/function\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/);
  if (fnMatch) {
    return {
      javascript: `function ${fnMatch[1]}(${fnMatch[2].trim()}) {\n  // TODO: implement ${fnMatch[1]}\n}`,
    };
  }
  const clsMatch = snippet.match(/class\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{/);
  if (clsMatch) {
    return {
      javascript: `class ${clsMatch[1]} {\n  constructor() {\n    // TODO: initialize state\n  }\n}`,
    };
  }
  return {
    javascript: `// ${title}\nfunction solve(input) {\n  // TODO: implement your solution\n}`,
  };
}

function extractComplexity(text = '', kind = 'time') {
  const re =
    kind === 'time'
      ? /(O\([^)]+\))\s*(?:time|pass)/i
      : /(O\([^)]+\))\s*(?:extra\s+|aux(?:iliary)?\s+)?space/i;
  const m = String(text || '').match(re);
  return m ? m[1] : '';
}
