/**
 * Lazy-loaded client-side Python test runner powered by Pyodide (WebAssembly).
 * Only fetches Pyodide from CDN the first time a candidate clicks "Run Python Tests" —
 * zero backend cost, zero API key required, zero initial bundle bloat.
 */

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

export const PYTHON_TEST_SUITES = {
  'extra-dsa-two-sum-pairs': {
    label: 'two_sum(nums, target)',
    runner: `
if 'two_sum' not in globals():
    raise RuntimeError('Define function two_sum(nums, target)')
_cases = [
    {'name': 'Basic pair', 'input': '[2,7,11,15], 9', 'expected': [0, 1], 'actual': two_sum([2, 7, 11, 15], 9)},
    {'name': 'Duplicate values', 'input': '[3,3], 6', 'expected': [0, 1], 'actual': two_sum([3, 3], 6)},
    {'name': 'Negatives', 'input': '[-3,4,3,90], 0', 'expected': [0, 2], 'actual': two_sum([-3, 4, 3, 90], 0)},
    {'name': 'No solution', 'input': '[1,2,3], 10', 'expected': [], 'actual': two_sum([1, 2, 3], 10)},
]
`,
  },
  'extra-dsa-valid-parentheses': {
    label: 'is_valid_brackets(s)',
    runner: `
if 'is_valid_brackets' not in globals():
    raise RuntimeError('Define function is_valid_brackets(s)')
_cases = [
    {'name': 'Nested valid', 'input': '"{[()]}"', 'expected': True, 'actual': is_valid_brackets('{[()]}')},
    {'name': 'Crossed invalid', 'input': '"([)]"', 'expected': False, 'actual': is_valid_brackets('([)]')},
    {'name': 'With text', 'input': '"fn(a[0], {b: 1})"', 'expected': True, 'actual': is_valid_brackets('fn(a[0], {b: 1})')},
    {'name': 'Empty string', 'input': '""', 'expected': True, 'actual': is_valid_brackets('')},
]
`,
  },
  'extra-dsa-longest-substring': {
    label: 'length_of_longest_substring(s)',
    runner: `
if 'length_of_longest_substring' not in globals():
    raise RuntimeError('Define function length_of_longest_substring(s)')
_cases = [
    {'name': 'Repeating mix', 'input': '"abcabcbb"', 'expected': 3, 'actual': length_of_longest_substring('abcabcbb')},
    {'name': 'Stale left trap', 'input': '"abba"', 'expected': 2, 'actual': length_of_longest_substring('abba')},
    {'name': 'All same', 'input': '"bbbb"', 'expected': 1, 'actual': length_of_longest_substring('bbbb')},
    {'name': 'Empty string', 'input': '""', 'expected': 0, 'actual': length_of_longest_substring('')},
]
`,
  },
  'extra-dsa-group-anagrams': {
    label: 'group_anagrams(strs)',
    runner: `
if 'group_anagrams' not in globals():
    raise RuntimeError('Define function group_anagrams(strs)')
def _norm(g):
    return sorted([sorted(x) for x in g]) if isinstance(g, list) else g
_cases = [
    {'name': 'Standard set', 'input': '["eat","tea","tan","ate","nat","bat"]', 'expected': _norm([['eat','tea','ate'],['tan','nat'],['bat']]), 'actual': _norm(group_anagrams(['eat','tea','tan','ate','nat','bat']))},
    {'name': 'Empty strings', 'input': '["",""]', 'expected': _norm([['','']]), 'actual': _norm(group_anagrams(['','']))},
    {'name': 'Single word', 'input': '["a"]', 'expected': _norm([['a']]), 'actual': _norm(group_anagrams(['a']))},
]
`,
  },
  'extra-dsa-merge-intervals': {
    label: 'merge_intervals(intervals)',
    runner: `
if 'merge_intervals' not in globals():
    raise RuntimeError('Define function merge_intervals(intervals)')
_cases = [
    {'name': 'Standard overlap', 'input': '[[1,3],[2,6],[8,10],[15,18]]', 'expected': [[1,6],[8,10],[15,18]], 'actual': merge_intervals([[1,3],[2,6],[8,10],[15,18]])},
    {'name': 'Touching edges', 'input': '[[1,4],[4,5]]', 'expected': [[1,5]], 'actual': merge_intervals([[1,4],[4,5]])},
    {'name': 'Empty input', 'input': '[]', 'expected': [], 'actual': merge_intervals([])},
]
`,
  },
  'dsa-sliding-window-logs': {
    label: 'min_window(events, required)',
    runner: `
if 'min_window' not in globals():
    raise RuntimeError('Define function min_window(events, required)')
_cases = [
    {'name': 'Classic minimum', 'input': '"ADOBECODEBANC", "ABC"', 'expected': 'BANC', 'actual': min_window('ADOBECODEBANC', 'ABC')},
    {'name': 'Exact match', 'input': '"a", "a"', 'expected': 'a', 'actual': min_window('a', 'a')},
    {'name': 'Impossible', 'input': '"a", "aa"', 'expected': '', 'actual': min_window('a', 'aa')},
]
`,
  },
  'rep-stripe-http-parser': {
    label: 'parse_accept_language(header, supported_tags)',
    runner: `
if 'parse_accept_language' not in globals():
    raise RuntimeError('Define function parse_accept_language(header, supported_tags)')
_cases = [
    {'name': 'Exact ordering', 'input': '"en-US, fr-CA, fr-FR"', 'expected': ['en-US', 'fr-CA'], 'actual': parse_accept_language('en-US, fr-CA, fr-FR', ['fr-CA', 'en-US', 'de-DE'])},
    {'name': 'Prefix fallback', 'input': '"fr, en-US"', 'expected': ['fr-CA', 'fr-FR', 'en-US'], 'actual': parse_accept_language('fr, en-US', ['en-US', 'fr-CA', 'fr-FR'])},
]
`,
  },
  'src-tuf-koko-bananas': {
    label: 'min_eating_speed(piles, h)',
    runner: `
if 'min_eating_speed' not in globals():
    raise RuntimeError('Define function min_eating_speed(piles, h)')
_cases = [
    {'name': 'Standard case', 'input': '[3,6,7,11], h=8', 'expected': 4, 'actual': min_eating_speed([3, 6, 7, 11], 8)},
    {'name': 'Tight deadline', 'input': '[30,11,23,4,20], h=5', 'expected': 30, 'actual': min_eating_speed([30, 11, 23, 4, 20], 5)},
]
`,
  },
  'src-ib-gas-station': {
    label: 'can_complete_circuit(gas, cost)',
    runner: `
if 'can_complete_circuit' not in globals():
    raise RuntimeError('Define function can_complete_circuit(gas, cost)')
_cases = [
    {'name': 'Valid loop', 'input': '[1,2,3,4,5], [3,4,5,1,2]', 'expected': 3, 'actual': can_complete_circuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2])},
    {'name': 'Impossible loop', 'input': '[2,3,4], [3,4,3]', 'expected': -1, 'actual': can_complete_circuit([2, 3, 4], [3, 4, 3])},
]
`,
  },
};

let pyodidePromise = null;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Python runner is only available in the browser.'));
      return;
    }
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.loadPyodide) resolve();
      else {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load Pyodide runtime.')), { once: true });
      }
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not download Python (Pyodide) runtime. Check your network connection or switch to JavaScript.'));
    document.head.appendChild(script);
  });
}

async function getPyodide() {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadScriptOnce(PYODIDE_SCRIPT_URL);
      return window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

export function hasPythonTests(questionId) {
  return Boolean(PYTHON_TEST_SUITES[questionId]);
}

export function getPythonSuiteLabel(questionId) {
  return PYTHON_TEST_SUITES[questionId]?.label || '';
}

export async function runPythonTestsInSandbox(questionId, userCode, customCases = [], onStatus) {
  const suite = PYTHON_TEST_SUITES[questionId];
  if (!suite) {
    return { supported: false, passed: 0, total: 0, cases: [], error: '' };
  }
  if (!String(userCode || '').trim()) {
    return {
      supported: true,
      passed: 0,
      total: 0,
      cases: [],
      error: 'Write or paste your Python solution first, then click Run Tests.',
    };
  }

  try {
    onStatus?.('Loading Python (Pyodide WebAssembly) runtime…');
    const pyodide = await getPyodide();
    onStatus?.('Executing unit tests in Python sandbox…');

    const start = performance.now();
    const fnName = suite.label.split('(')[0].trim();

    const customSnippet = Array.isArray(customCases) && customCases.length > 0
      ? customCases
          .filter((c) => c.args?.trim() && c.expected?.trim())
          .map((c, idx) => {
            const label = JSON.stringify(c.name || `Custom ${idx + 1}`);
            return `_cases.append({'name': ${label}, 'input': ${JSON.stringify(c.args)}, 'expected': json.loads(${JSON.stringify(c.expected)}), 'actual': ${fnName}(${c.args})})`;
          })
          .join('\n')
      : '';

    const script = `
import json
${userCode}
${suite.runner}
${customSnippet}
_out = []
for _c in _cases:
    _pass = json.dumps(_c['actual'], sort_keys=True) == json.dumps(_c['expected'], sort_keys=True)
    _out.append({'name': _c['name'], 'input': _c['input'], 'expected': _c['expected'], 'actual': _c['actual'], 'pass': _pass})
json.dumps(_out)
`;
    const rawJson = await pyodide.runPythonAsync(script);
    const evaluated = JSON.parse(rawJson);
    const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
    const passed = evaluated.filter((c) => c.pass).length;

    return {
      supported: true,
      runtime: 'python-pyodide',
      passed,
      total: evaluated.length,
      elapsedMs,
      cases: evaluated,
      error: '',
    };
  } catch (err) {
    return {
      supported: true,
      runtime: 'python-pyodide',
      passed: 0,
      total: 0,
      cases: [],
      error: err?.message || 'Python runtime error while running tests.',
    };
  }
}
