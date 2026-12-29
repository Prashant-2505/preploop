/**
 * Rich theory + per-approach Brute Force code & animated dry runs for the
 * 5 built-in DSA lessons in explainOfflineDsa.js so EVERY approach tab
 * switches both code AND animation cleanly.
 */

export const DSA_LESSON_ENRICHMENTS = {
  'dsa-two-sum': {
    pattern: 'HashMap · Complement Lookup',
    keyInsight:
      'Instead of asking "which future number pairs with `nums[i]`?", flip the question to **"have I already walked past `target - nums[i]`?"** One HashMap lookup turns an `O(N)` inner scan into `O(1)`.',
    mentalModel: [
      'Clarify: are indices 0-based? Can the same element be used twice? Is there always exactly one valid pair?',
      'Start with Brute Force: check every pair `(i, j)` with `j > i` — guaranteed correct, `O(N²)` time, `O(1)` space.',
      'Spot wasted work: for a fixed `i`, we search the rest of the array linearly just to ask "does `target - nums[i]` exist?"',
      'Store `value → index` as you scan once so every complement check takes `O(1)` average time.',
    ],
    constraints: ['`2 <= nums.length <= 10^4`', 'Do NOT use the same index twice (`i != j`).', 'Array may contain negative numbers and duplicates.'],
    edgeCases: ['Duplicate values that sum to target, e.g. `[3, 3], target = 6` — check map BEFORE inserting!', 'Negative numbers, e.g. `[-3, 4, 3], target = 0`.', 'Target equals twice one element when no duplicate exists — must not match itself.'],
    complexityNotes:
      'Brute Force tests `N(N-1)/2` pairs → `O(N²)` time, `O(1)` space. HashMap visits each element once with `O(1)` amortized lookup/insert → `O(N)` time, `O(N)` space.',
    interviewTips: [
      'Always check `if (seen.has(need))` **before** `seen.set(nums[i], i)` to avoid matching an element with itself.',
      'Mention the `O(N log N)` Sort + Two Pointers alternative if the interviewer asks "what if we only need values, not indices?"',
    ],
    followUps: ['What if the input is already sorted? Use Two Pointers (`O(N)` time, `O(1)` space).', 'What if there are multiple valid pairs? Store a list of indices per value instead of a single index.'],
    approachExtras: {
      0: {
        tier: 'brute',
        howItWorks: [
          'Fix outer index `i` from `0` to `n - 2`.',
          'Scan every later index `j` from `i + 1` to `n - 1`.',
          'If `nums[i] + nums[j] == target`, return `[i, j]`.',
        ],
        whyItWorks: 'Tests every unordered pair `(i, j)` with `i < j` exactly once, so if any valid pair exists it cannot be missed.',
        tradeoffs: 'Zero extra space, easy to write in 10 seconds, but `O(N²)` degrades sharply on large arrays.',
        code: {
          pseudocode: `1. for i from 0 to n - 2:
2.   for j from i + 1 to n - 1:
3.     if nums[i] + nums[j] == target:
4.       return [i, j]
5. return []`,
          cpp: `vector<int> twoSumBrute(vector<int>& nums, int target) {
    for (int i = 0; i < (int)nums.size(); i++) {
        for (int j = i + 1; j < (int)nums.size(); j++) {
            if (nums[i] + nums[j] == target) return {i, j};
        }
    }
    return {};
}`,
          java: `int[] twoSumBrute(int[] nums, int target) {
    for (int i = 0; i < nums.length; i++) {
        for (int j = i + 1; j < nums.length; j++) {
            if (nums[i] + nums[j] == target) return new int[]{i, j};
        }
    }
    return new int[]{};
}`,
          python: `def two_sum_brute(nums, target):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []`,
          javascript: `function twoSumBrute(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) return [i, j];
    }
  }
  return [];
}`,
          go: `func twoSumBrute(nums []int, target int) []int {
    for i := 0; i < len(nums); i++ {
        for j := i + 1; j < len(nums); j++ {
            if nums[i]+nums[j] == target {
                return []int{i, j}
            }
        }
    }
    return nil
}`,
        },
        examples: [
          {
            label: 'Example 1: Nested Pair Checks',
            inputText: 'nums = [2, 11, 7, 15], target = 9',
            outputText: '[0, 2]',
            array: [2, 11, 7, 15],
            steps: [
              {
                line: { pseudocode: 2, cpp: 3, java: 3, python: 4, javascript: 3, go: 3 },
                narration: 'Fix `i = 0` (`2`), start inner loop at `j = 1` (`11`).',
                pointers: { i: 0, j: 1 },
                states: { 0: 'active', 1: 'active' },
                vars: { i: 0, j: 1, sum: 13, target: 9 },
                auxTitle: 'Pair Check',
                auxItems: ['2 + 11 = 13 ≠ 9'],
              },
              {
                line: { pseudocode: 4, cpp: 4, java: 4, python: 6, javascript: 4, go: 5 },
                narration: 'Keep `i = 0`, advance `j = 2` (`7`). `2 + 7 = 9 === target`! Match found at `[0, 2]`.',
                pointers: { i: 0, j: 2 },
                states: { 0: 'match', 1: 'discard', 2: 'match', 3: 'idle' },
                vars: { i: 0, j: 2, sum: 9, answer: '[0, 2]' },
                auxTitle: 'Match Found ✓',
                auxItems: ['2 + 7 = 9 ✓'],
              },
            ],
          },
          {
            label: 'Example 2: Worst-Case Late Match',
            inputText: 'nums = [1, 5, 3, 7], target = 10',
            outputText: '[2, 3]',
            array: [1, 5, 3, 7],
            steps: [
              {
                line: { pseudocode: 2, cpp: 3, java: 3, python: 4, javascript: 3, go: 3 },
                narration: 'Try `i = 0` (`1`) with `j = 1` (`5`), `2` (`3`), `3` (`7`) → sums `6, 4, 8`. None equal `10`!',
                pointers: { i: 0, j: 3 },
                states: { 0: 'discard', 1: 'visited', 2: 'visited', 3: 'visited' },
                vars: { i: 0, checks: 3, target: 10 },
                auxTitle: 'Checks Done',
                auxItems: ['1+5=6', '1+3=4', '1+7=8'],
              },
              {
                line: { pseudocode: 2, cpp: 3, java: 3, python: 4, javascript: 3, go: 3 },
                narration: 'Try `i = 1` (`5`) with `j = 2` (`3`) and `j = 3` (`7`) → sums `8, 12`. Still no match!',
                pointers: { i: 1, j: 3 },
                states: { 0: 'discard', 1: 'discard', 2: 'visited', 3: 'visited' },
                vars: { i: 1, checks: 5, target: 10 },
                auxTitle: 'Checks Done',
                auxItems: ['5+3=8', '5+7=12'],
              },
              {
                line: { pseudocode: 4, cpp: 4, java: 4, python: 6, javascript: 4, go: 5 },
                narration: 'Finally `i = 2` (`3`) + `j = 3` (`7`) = `10`! Took all `6` pairs (`N*(N-1)/2`).',
                pointers: { i: 2, j: 3 },
                states: { 0: 'discard', 1: 'discard', 2: 'match', 3: 'match' },
                vars: { i: 2, j: 3, checks: 6, answer: '[2, 3]' },
                auxTitle: 'Match Found ✓',
                auxItems: ['3 + 7 = 10 ✓'],
              },
            ],
          },
        ],
      },
      1: {
        tier: 'better',
        howItWorks: [
          'Pair each value with its original index: `(nums[i], i)`.',
          'Sort the pairs by value in ascending order (`O(N log N)`).',
          'Move `left` and `right` pointers inward based on whether `sum < target` or `sum > target`.',
        ],
        whyItWorks: 'Once sorted, increasing `left` strictly raises the sum and decreasing `right` strictly lowers it — so no valid pair is ever skipped.',
        tradeoffs: 'Slower than HashMap (`O(N log N)` vs `O(N)`) and still needs `O(N)` space to remember original indices.',
      },
    },
  },
  'dsa-kadane': {
    pattern: 'Dynamic Programming · Greedy Running State',
    keyInsight:
      'At any index `i`, a **negative running sum only drags you down**. So the best subarray ending at `i` is simply `max(nums[i], currentSum + nums[i])`.',
    mentalModel: [
      'Clarify: can the subarray be empty? (Usually NO — must contain at least 1 element!)',
      'Brute Force tries every `(start, end)` slice in `O(N²)` time.',
      'Key question at index `i`: "Does keeping my previous streak help, or am I better off restarting fresh at `nums[i]`?"',
      'Track `best = max(best, curr)` on every step so all-negative arrays still return the largest single number.',
    ],
    constraints: ['`1 <= nums.length <= 10^5`', 'Must pick at least one contiguous element.'],
    edgeCases: ['All negative numbers, e.g. `[-5, -2, -9]` → answer is `-2`, NOT `0`!', 'Single element array `[x]` → answer is `x`.'],
    complexityNotes: 'Brute Force checks `O(N²)` slices. Kadane visits each element once using only 2 variables → `O(N)` time, `O(1)` space.',
    interviewTips: ['Initialize `curr = nums[0]` and `best = nums[0]` (never `0`!) to ace the all-negative edge case.'],
    followUps: ['How do you return the actual subarray indices too? Track `tempStart`, `bestStart`, `bestEnd` whenever `curr` restarts or `best` improves.'],
    approachExtras: {
      0: {
        tier: 'brute',
        howItWorks: [
          'Pick every starting index `i`.',
          'Extend ending index `j` from `i` to `n - 1`, accumulating `sum`.',
          'Track the largest `sum` seen across all `(i, j)` pairs.',
        ],
        whyItWorks: 'Enumerates every possible contiguous subarray explicitly.',
        tradeoffs: 'Simple and bug-free baseline, but `O(N²)` times out for `N = 10^5`.',
        code: {
          pseudocode: `1. best = nums[0]
2. for i from 0 to n - 1:
3.   sum = 0
4.   for j from i to n - 1:
5.     sum += nums[j]
6.     best = max(best, sum)
7. return best`,
          cpp: `int maxSubArrayBrute(vector<int>& nums) {
    int best = nums[0];
    for (int i = 0; i < (int)nums.size(); i++) {
        int sum = 0;
        for (int j = i; j < (int)nums.size(); j++) {
            sum += nums[j];
            best = max(best, sum);
        }
    }
    return best;
}`,
          java: `int maxSubArrayBrute(int[] nums) {
    int best = nums[0];
    for (int i = 0; i < nums.length; i++) {
        int sum = 0;
        for (int j = i; j < nums.length; j++) {
            sum += nums[j];
            best = Math.max(best, sum);
        }
    }
    return best;
}`,
          python: `def max_subarray_brute(nums):
    best = nums[0]
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            best = max(best, total)
    return best`,
          javascript: `function maxSubArrayBrute(nums) {
  let best = nums[0];
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      best = Math.max(best, sum);
    }
  }
  return best;
}`,
          go: `func maxSubArrayBrute(nums []int) int {
    best := nums[0]
    for i := range nums {
        sum := 0
        for j := i; j < len(nums); j++ {
            sum += nums[j]
            if sum > best { best = sum }
        }
    }
    return best
}`,
        },
        examples: [
          {
            label: 'Example 1: Checking All Ranges',
            inputText: 'nums = [-2, 4, -1, 3]',
            outputText: '6 (subarray [4, -1, 3])',
            array: [-2, 4, -1, 3],
            steps: [
              {
                line: { pseudocode: 5, cpp: 6, java: 6, python: 6, javascript: 6, go: 6 },
                narration: 'Start at `i = 0`: check `[-2]`, `[-2,4]=2`, `[-2,4,-1]=1`, `[-2,4,-1,3]=4`. Best so far: `4`.',
                pointers: { i: 0, j: 3 },
                states: { 0: 'active', 1: 'visited', 2: 'visited', 3: 'visited' },
                vars: { i: 0, best: 4 },
                auxTitle: 'Subarray Sums',
                auxItems: ['-2', '2', '1', '4'],
              },
              {
                line: { pseudocode: 6, cpp: 7, java: 7, python: 7, javascript: 7, go: 7 },
                narration: 'Start at `i = 1`: check `[4]=4`, `[4,-1]=3`, **`[4,-1,3]=6`**! New best = `6`.',
                pointers: { i: 1, j: 3 },
                states: { 0: 'discard', 1: 'match', 2: 'match', 3: 'match' },
                vars: { i: 1, sum: 6, best: 6 },
                auxTitle: 'New Best ✓',
                auxItems: ['[4, -1, 3] = 6'],
              },
              {
                line: { pseudocode: 7, cpp: 10, java: 10, python: 8, javascript: 10, go: 10 },
                narration: 'Starting at `i = 2` gives `-1, 2`; starting at `i = 3` gives `3`. None beat `6`! Return `6`.',
                pointers: {},
                states: { 0: 'discard', 1: 'match', 2: 'match', 3: 'match' },
                vars: { best: 6, answer: 6 },
                auxTitle: 'Done ✓',
                auxItems: ['Checked 10 subarrays'],
              },
            ],
          },
        ],
      },
    },
  },
  'dsa-binary-search': {
    pattern: 'Binary Search · Divide & Conquer',
    keyInsight:
      'Every comparison against the middle element throws away **half of the remaining search space**. After `log2(N)` guesses, even 1,000,000 elements shrink to 1!',
    mentalModel: [
      'Precondition: the array MUST be sorted (or monotonic true/false predicate).',
      'Linear scan checks every element left-to-right (`O(N)`).',
      'Pick `mid = lo + Math.floor((hi - lo) / 2)` (overflow-safe!).',
      'Shrink `[lo, hi]` strictly (`lo = mid + 1` or `hi = mid - 1`) so the loop always terminates.',
    ],
    constraints: ['Array is sorted in ascending order.', 'Return index if found, else `-1`.'],
    edgeCases: ['Target smaller than `nums[0]` or larger than `nums[n-1]`.', 'Empty array or single-element array.', 'Integer overflow on `(lo + hi) / 2` in C++/Java.'],
    complexityNotes: 'Each iteration halves `(hi - lo + 1)` → at most `⌈log2(N)⌉` iterations (`O(log N)` time, `O(1)` space).',
    interviewTips: ['Write `lo + (hi - lo) / 2` in Java/C++ and explicitly mention overflow safety!'],
    followUps: ['How do you find the FIRST occurrence with duplicates? Keep searching left (`hi = mid - 1`) after recording `ans = mid`.'],
  },
  'dsa-valid-parentheses': {
    pattern: 'Stack · LIFO Matching',
    keyInsight:
      'The **most recently opened** bracket must always be the **first one closed**. A Stack matches that Last-In-First-Out rule 1-to-1.',
    mentalModel: [
      'Odd-length strings can never be valid — fast fail!',
      'Push every opening bracket `(`, `{`, `[` onto the stack.',
      'On a closing bracket, pop the top — if the stack is empty or the pair mismatches, return `false`.',
      'At the end, the stack MUST be empty (no unclosed openers left!).',
    ],
    constraints: ['String contains only `()[]{}`.', 'Must close in exact nested order.'],
    edgeCases: ['Starts with a closing bracket like `")("` — empty stack pop!', 'Only openers like `"((("` — check `stack.isEmpty()` at the end!'],
    complexityNotes: 'Every character is pushed at most once and popped at most once → `O(N)` time, `O(N)` worst-case space.',
    interviewTips: ['Always explain the classic interview trap: returning `true` without checking `stack.length === 0`.'],
    followUps: ['What if only `()` exist? You can drop the Stack and use a single `balance` counter in `O(1)` space!'],
  },
  'dsa-move-zeroes': {
    pattern: 'Two Pointers · In-Place Partition',
    keyInsight:
      'Think of `write` as the boundary of the clean zone. Whenever `read` spots a **non-zero**, swap it into `write` and advance `write` — zeroes naturally drift to the tail while keeping relative order intact!',
    mentalModel: [
      'Naive solution builds a brand-new array (`O(N)` space) — violate in-place rule!',
      'Use two pointers starting at `0`: `read` explores every element, `write` marks the next slot for a non-zero.',
      'Swapping (instead of just overwriting) pushes zeroes right automatically in a single pass.',
    ],
    constraints: ['Modify array **in-place** (`O(1)` extra space).', 'Preserve relative order of non-zero elements.'],
    edgeCases: ['All zeroes `[0, 0, 0]` — zero swaps.', 'No zeroes `[1, 2, 3]` — self-swaps harmlessly (skip swap when `read === write`).'],
    complexityNotes: 'Single pass with `read` from `0` to `n - 1` → `O(N)` time, `O(1)` space.',
    interviewTips: ['Add `if (read !== write)` before swapping to minimize writes when leading elements are already non-zero.'],
    followUps: ['How do you minimize total array writes? Overwrite non-zeroes at `write++`, then fill the remaining slots with `0`.'],
  },
};

export function enrichOfflineDsaLessons(lessons = []) {
  return lessons.map((lesson) => {
    const extra = DSA_LESSON_ENRICHMENTS[lesson.id];
    if (!extra) return lesson;
    const baseApproaches = Array.isArray(lesson.approaches) ? lesson.approaches : [];
    const optIdx = baseApproaches.length - 1;
    const enrichedApproaches = baseApproaches.map((ap, idx) => {
      const ae = extra.approachExtras?.[idx] || {};
      const isOpt = idx === optIdx;
      return {
        ...ap,
        tier: ae.tier || (isOpt ? 'optimal' : idx === 0 ? 'brute' : 'better'),
        howItWorks: ae.howItWorks || (isOpt ? extra.mentalModel : []),
        whyItWorks: ae.whyItWorks || (isOpt ? extra.keyInsight : ''),
        tradeoffs: ae.tradeoffs || '',
        code: ae.code || (isOpt ? lesson.code : {}),
        examples: ae.examples || (isOpt ? lesson.examples : []),
        hasOwnDryRun: Boolean(ae.examples?.length || (isOpt && lesson.examples?.length)),
      };
    });

    return {
      ...lesson,
      pattern: extra.pattern,
      keyInsight: extra.keyInsight,
      mentalModel: extra.mentalModel,
      constraints: extra.constraints,
      edgeCases: extra.edgeCases,
      complexityNotes: extra.complexityNotes,
      interviewTips: extra.interviewTips,
      followUps: extra.followUps,
      approaches: enrichedApproaches,
    };
  });
}
