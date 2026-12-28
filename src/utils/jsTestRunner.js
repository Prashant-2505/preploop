/**
 * Safe client-side JavaScript unit test runner for PrepLoop coding rounds.
 * Executes candidate code inside an isolated Web Worker (no DOM, storage, or main-thread blocking)
 * with a strict 2-second timeout so infinite loops terminate cleanly — ZERO API key required.
 */

export const TEST_SUITES = {
  'extra-dsa-two-sum-pairs': {
    label: 'twoSum(nums, target)',
    runner: `
      if (typeof twoSum !== 'function') throw new Error('Define function twoSum(nums, target)');
      return [
        { name: 'Basic pair', input: '[2,7,11,15], 9', expected: [0, 1], actual: twoSum([2, 7, 11, 15], 9) },
        { name: 'Duplicate values', input: '[3,3], 6', expected: [0, 1], actual: twoSum([3, 3], 6) },
        { name: 'Negatives', input: '[-3,4,3,90], 0', expected: [0, 2], actual: twoSum([-3, 4, 3, 90], 0) },
        { name: 'No solution', input: '[1,2,3], 10', expected: [], actual: twoSum([1, 2, 3], 10) },
      ];
    `,
  },
  'extra-dsa-valid-parentheses': {
    label: 'isValidBrackets(s)',
    runner: `
      if (typeof isValidBrackets !== 'function') throw new Error('Define function isValidBrackets(s)');
      return [
        { name: 'Nested valid', input: '"{[()]}"', expected: true, actual: isValidBrackets('{[()]}') },
        { name: 'Crossed invalid', input: '"([)]"', expected: false, actual: isValidBrackets('([)]') },
        { name: 'With text', input: '"fn(a[0], {b: 1})"', expected: true, actual: isValidBrackets('fn(a[0], {b: 1})') },
        { name: 'Empty string', input: '""', expected: true, actual: isValidBrackets('') },
        { name: 'Trailing close', input: '")("', expected: false, actual: isValidBrackets(')(') },
      ];
    `,
  },
  'extra-dsa-longest-substring': {
    label: 'lengthOfLongestSubstring(s)',
    runner: `
      if (typeof lengthOfLongestSubstring !== 'function') throw new Error('Define function lengthOfLongestSubstring(s)');
      return [
        { name: 'Repeating mix', input: '"abcabcbb"', expected: 3, actual: lengthOfLongestSubstring('abcabcbb') },
        { name: 'Stale left trap', input: '"abba"', expected: 2, actual: lengthOfLongestSubstring('abba') },
        { name: 'All same', input: '"bbbb"', expected: 1, actual: lengthOfLongestSubstring('bbbb') },
        { name: 'Empty string', input: '""', expected: 0, actual: lengthOfLongestSubstring('') },
      ];
    `,
  },
  'extra-dsa-group-anagrams': {
    label: 'groupAnagrams(strs)',
    runner: `
      if (typeof groupAnagrams !== 'function') throw new Error('Define function groupAnagrams(strs)');
      const norm = (groups) => (Array.isArray(groups) ? groups.map((g) => [...g].sort()).sort((a, b) => a.join(',').localeCompare(b.join(','))) : groups);
      return [
        { name: 'Standard set', input: '["eat","tea","tan","ate","nat","bat"]', expected: norm([['eat','tea','ate'],['tan','nat'],['bat']]), actual: norm(groupAnagrams(['eat','tea','tan','ate','nat','bat'])) },
        { name: 'Empty strings', input: '["",""]', expected: norm([['','']]), actual: norm(groupAnagrams(['',''])) },
        { name: 'Single word', input: '["a"]', expected: norm([['a']]), actual: norm(groupAnagrams(['a'])) },
      ];
    `,
  },
  'extra-dsa-merge-intervals': {
    label: 'mergeIntervals(intervals)',
    runner: `
      if (typeof mergeIntervals !== 'function') throw new Error('Define function mergeIntervals(intervals)');
      return [
        { name: 'Standard overlap', input: '[[1,3],[2,6],[8,10],[15,18]]', expected: [[1,6],[8,10],[15,18]], actual: mergeIntervals([[1,3],[2,6],[8,10],[15,18]]) },
        { name: 'Touching edges', input: '[[1,4],[4,5]]', expected: [[1,5]], actual: mergeIntervals([[1,4],[4,5]]) },
        { name: 'Unsorted input', input: '[[5,7],[1,3],[2,6]]', expected: [[1,7]], actual: mergeIntervals([[5,7],[1,3],[2,6]]) },
        { name: 'Empty input', input: '[]', expected: [], actual: mergeIntervals([]) },
      ];
    `,
  },
  'rep-amazon-sliding-max': {
    label: 'maxSlidingWindow(nums, k)',
    runner: `
      if (typeof maxSlidingWindow !== 'function') throw new Error('Define function maxSlidingWindow(nums, k)');
      return [
        { name: 'Standard window', input: '[1,3,-1,-3,5,3,6,7], k=3', expected: [3,3,5,5,6,7], actual: maxSlidingWindow([1,3,-1,-3,5,3,6,7], 3) },
        { name: 'Window size 1', input: '[4,-2], k=1', expected: [4,-2], actual: maxSlidingWindow([4,-2], 1) },
        { name: 'Full array window', input: '[2,1,5,3], k=4', expected: [5], actual: maxSlidingWindow([2,1,5,3], 4) },
      ];
    `,
  },
  'dsa-lru-ttl': {
    label: 'LRUCache(capacity)',
    runner: `
      if (typeof LRUCache !== 'function') throw new Error('Define class LRUCache');
      const c1 = new LRUCache(2);
      c1.put('a', 1, 5000, 0);
      c1.put('b', 2, null, 100);
      const r1 = c1.get('a', 200);
      c1.put('c', 3, null, 300);
      const r2 = c1.get('b', 400);
      const r3 = c1.get('a', 5001);

      const c2 = new LRUCache(1);
      c2.put('x', 10, null, 0);
      c2.put('x', 20, null, 50);
      const r4 = c2.get('x', 60);

      return [
        { name: 'Get promotes MRU', input: 'get("a", 200)', expected: 1, actual: r1 },
        { name: 'Evicts LRU entry', input: 'get("b", 400) after put("c")', expected: -1, actual: r2 },
        { name: 'TTL expiry enforced', input: 'get("a", 5001)', expected: -1, actual: r3 },
        { name: 'Overwrite keeps cap=1', input: 'put("x",10); put("x",20); get("x")', expected: 20, actual: r4 },
      ];
    `,
  },
  'dsa-merge-k-intervals': {
    label: 'allocateRooms(intervals, buffer)',
    runner: `
      if (typeof allocateRooms !== 'function') throw new Error('Define function allocateRooms(intervals, buffer)');
      const r1 = allocateRooms([[0, 30], [5, 10], [15, 20]], 0);
      const r2 = allocateRooms([[1, 5], [5, 10]], 0);
      const r3 = allocateRooms([[1, 5], [5, 10]], 1);
      const r4 = allocateRooms([], 0);
      return [
        { name: 'Overlapping meetings', input: '[[0,30],[5,10],[15,20]], buffer=0', expected: 2, actual: r1?.rooms },
        { name: 'Touching no buffer', input: '[[1,5],[5,10]], buffer=0', expected: 1, actual: r2?.rooms },
        { name: 'Touching with buffer=1', input: '[[1,5],[5,10]], buffer=1', expected: 2, actual: r3?.rooms },
        { name: 'Empty input', input: '[], buffer=0', expected: 0, actual: r4?.rooms },
      ];
    `,
  },
  'dsa-sliding-window-logs': {
    label: 'minWindow(events, required)',
    runner: `
      if (typeof minWindow !== 'function') throw new Error('Define function minWindow(events, required)');
      return [
        { name: 'Classic minimum', input: '"ADOBECODEBANC", "ABC"', expected: 'BANC', actual: minWindow('ADOBECODEBANC', 'ABC') },
        { name: 'Exact match', input: '"a", "a"', expected: 'a', actual: minWindow('a', 'a') },
        { name: 'Impossible', input: '"a", "aa"', expected: '', actual: minWindow('a', 'aa') },
        { name: 'Empty required', input: '"abc", ""', expected: '', actual: minWindow('abc', '') },
      ];
    `,
  },
  'rep-zomato-lfu-cache': {
    label: 'LFUCache(capacity)',
    runner: `
      if (typeof LFUCache !== 'function') throw new Error('Define class LFUCache');
      const cache = new LFUCache(2);
      cache.put(1, 1);
      cache.put(2, 2);
      const g1 = cache.get(1);
      cache.put(3, 3);
      const g2 = cache.get(2);
      const g3 = cache.get(3);
      cache.put(4, 4);
      const g4 = cache.get(1);
      const g5 = cache.get(3);
      const g6 = cache.get(4);
      return [
        { name: 'Get promotes freq', input: 'get(1)', expected: 1, actual: g1 },
        { name: 'Evicts least frequent', input: 'get(2) after put(3)', expected: -1, actual: g2 },
        { name: 'Keeps new key', input: 'get(3)', expected: 3, actual: g3 },
        { name: 'Tie-breaks by LRU', input: 'get(1), get(3), get(4)', expected: [-1, 3, 4], actual: [g4, g5, g6] },
      ];
    `,
  },
  'rep-amazon-rotten-oranges-lp': {
    label: 'orangesRotting(grid)',
    runner: `
      if (typeof orangesRotting !== 'function') throw new Error('Define function orangesRotting(grid)');
      return [
        { name: 'Standard grid', input: '[[2,1,1],[1,1,0],[0,1,1]]', expected: 4, actual: orangesRotting([[2,1,1],[1,1,0],[0,1,1]]) },
        { name: 'Unreachable fresh', input: '[[2,1,1],[0,1,1],[1,0,1]]', expected: -1, actual: orangesRotting([[2,1,1],[0,1,1],[1,0,1]]) },
        { name: 'No fresh oranges', input: '[[0,2]]', expected: 0, actual: orangesRotting([[0,2]]) },
      ];
    `,
  },
  'rep-stripe-http-parser': {
    label: 'parseAcceptLanguage(header, supportedTags)',
    runner: `
      if (typeof parseAcceptLanguage !== 'function') throw new Error('Define function parseAcceptLanguage(header, supportedTags)');
      return [
        { name: 'Exact ordering', input: '"en-US, fr-CA, fr-FR"', expected: ['en-US', 'fr-CA'], actual: parseAcceptLanguage('en-US, fr-CA, fr-FR', ['fr-CA', 'en-US', 'de-DE']) },
        { name: 'Prefix fallback', input: '"fr, en-US"', expected: ['fr-CA', 'fr-FR', 'en-US'], actual: parseAcceptLanguage('fr, en-US', ['en-US', 'fr-CA', 'fr-FR']) },
        { name: 'Empty header', input: '""', expected: [], actual: parseAcceptLanguage('', ['en-US']) },
      ];
    `,
  },
  'prac-rate-limiter': {
    label: 'TokenBucketLimiter(opts)',
    runner: `
      if (typeof TokenBucketLimiter !== 'function') throw new Error('Define class TokenBucketLimiter');
      const rl = new TokenBucketLimiter({ capacity: 2, refillRatePerSec: 1 });
      const c1 = rl.check('u1', 0);
      const c2 = rl.check('u1', 0);
      const c3 = rl.check('u1', 0);
      const c4 = rl.check('u1', 1000);
      const allowed = (r) => Boolean(typeof r === 'object' ? r?.allowed : r);
      return [
        { name: '1st request allowed', input: 'check("u1", 0)', expected: true, actual: allowed(c1) },
        { name: '2nd request allowed', input: 'check("u1", 0)', expected: true, actual: allowed(c2) },
        { name: '3rd request throttled', input: 'check("u1", 0)', expected: false, actual: allowed(c3) },
        { name: 'Refills after 1s', input: 'check("u1", 1000)', expected: true, actual: allowed(c4) },
      ];
    `,
  },
  'src-tuf-koko-bananas': {
    label: 'minEatingSpeed(piles, h)',
    runner: `
      if (typeof minEatingSpeed !== 'function') throw new Error('Define function minEatingSpeed(piles, h)');
      return [
        { name: 'Standard case', input: '[3,6,7,11], h=8', expected: 4, actual: minEatingSpeed([3, 6, 7, 11], 8) },
        { name: 'Tight deadline', input: '[30,11,23,4,20], h=5', expected: 30, actual: minEatingSpeed([30, 11, 23, 4, 20], 5) },
        { name: 'Relaxed deadline', input: '[30,11,23,4,20], h=6', expected: 23, actual: minEatingSpeed([30, 11, 23, 4, 20], 6) },
      ];
    `,
  },
  'src-ib-gas-station': {
    label: 'canCompleteCircuit(gas, cost)',
    runner: `
      if (typeof canCompleteCircuit !== 'function') throw new Error('Define function canCompleteCircuit(gas, cost)');
      return [
        { name: 'Valid loop', input: '[1,2,3,4,5], [3,4,5,1,2]', expected: 3, actual: canCompleteCircuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2]) },
        { name: 'Impossible loop', input: '[2,3,4], [3,4,3]', expected: -1, actual: canCompleteCircuit([2, 3, 4], [3, 4, 3]) },
        { name: 'Single station', input: '[5], [4]', expected: 0, actual: canCompleteCircuit([5], [4]) },
      ];
    `,
  },
};

export function hasRunnableTests(questionId) {
  return Boolean(TEST_SUITES[questionId]);
}

export function getTestSuiteLabel(questionId) {
  return TEST_SUITES[questionId]?.label || '';
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function runJsTestsInSandbox(questionId, userCode, timeoutMs = 2000, customCases = []) {
  const suite = TEST_SUITES[questionId];
  if (!suite) {
    return Promise.resolve({ supported: false, passed: 0, total: 0, cases: [], error: '' });
  }
  if (!String(userCode || '').trim()) {
    return Promise.resolve({
      supported: true,
      passed: 0,
      total: 0,
      cases: [],
      error: 'Write or paste your JavaScript solution first, then click Run Tests.',
    });
  }

  const fnName = suite.label.split('(')[0].trim();
  const isClassSuite = /^[A-Z]/.test(fnName);
  const validCustom = !isClassSuite && Array.isArray(customCases)
    ? customCases.filter((c) => c?.args?.trim() && c?.expected?.trim())
    : [];

  const customRunner = validCustom.length
    ? `\nconst __extra = [];\n` +
      validCustom
        .map((c, idx) => {
          const name = JSON.stringify(c.name || `Custom ${idx + 1}`);
          const input = JSON.stringify(c.args);
          return `try { __extra.push({ name: ${name}, input: ${input}, expected: JSON.parse(${JSON.stringify(c.expected)}), actual: ${fnName}(${c.args}) }); } catch (ce) { __extra.push({ name: ${name}, input: ${input}, expected: ${JSON.stringify(c.expected)}, actual: 'Error: ' + (ce && ce.message ? ce.message : ce) }); }`;
        })
        .join('\n')
    : '';

  const combinedRunner = validCustom.length
    ? `const __base = (() => { ${suite.runner} })();\n${customRunner}\nreturn __base.concat(__extra);`
    : suite.runner;

  return new Promise((resolve) => {
    const workerSrc = `
      self.onmessage = function(e) {
        const start = performance.now();
        try {
          const fn = new Function(e.data.code + '\\n' + e.data.runner);
          const rawCases = fn();
          const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
          self.postMessage({ ok: true, cases: rawCases, elapsedMs });
        } catch (err) {
          self.postMessage({ ok: false, error: err && err.message ? err.message : String(err) });
        }
      };
    `;

    let worker;
    let blobUrl;
    let settled = false;

    const cleanup = () => {
      if (worker) worker.terminate();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        supported: true,
        passed: 0,
        total: 0,
        cases: [],
        error: `Execution timed out after ${timeoutMs / 1000}s (check for an infinite loop).`,
      });
    }, timeoutMs);

    try {
      blobUrl = URL.createObjectURL(new Blob([workerSrc], { type: 'application/javascript' }));
      worker = new Worker(blobUrl);
      worker.onmessage = (evt) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        const data = evt.data;
        if (!data.ok) {
          resolve({ supported: true, passed: 0, total: 0, cases: [], error: data.error });
          return;
        }
        const evaluated = (data.cases || []).map((c) => ({
          name: c.name,
          input: c.input,
          expected: c.expected,
          actual: c.actual,
          pass: deepEqual(c.actual, c.expected),
        }));
        const passed = evaluated.filter((c) => c.pass).length;
        resolve({
          supported: true,
          runtime: 'js-worker',
          passed,
          total: evaluated.length,
          elapsedMs: data.elapsedMs,
          cases: evaluated,
          error: '',
        });
      };
      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve({
          supported: true,
          passed: 0,
          total: 0,
          cases: [],
          error: err?.message || 'Runtime error while running tests.',
        });
      };
      worker.postMessage({ code: userCode, runner: combinedRunner });
    } catch (err) {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve({
          supported: true,
          passed: 0,
          total: 0,
          cases: [],
          error: err?.message || 'Could not start test sandbox in this browser.',
        });
      }
    }
  });
}
