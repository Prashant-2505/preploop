/**
 * Flagship textbook-style DSA lesson: "Container With Most Water" (LeetCode 11).
 * Powered 100% deterministically by traceContainerWater() so every bar, water fill,
 * formula substitution, narration, table row, and code line matches exactly.
 */

import { traceContainerWater } from '../utils/dsaTraceEngines.js';

export const CONTAINER_WATER_LESSON = {
  id: 'dsa-container-water',
  keywords: [
    'container with most water',
    'most water',
    'max area',
    'maxarea',
    'water container',
    'leetcode 11',
    'lc 11',
  ],
  title: 'Container With Most Water — Brute Force to O(N) Two Pointers',
  difficulty: 'Medium',
  pattern: 'Two Pointers · Greedy Elimination',
  formula: 'Area = (j − i) × min(height[i], height[j])',
  exampleIO: {
    input: 'height = [1, 8, 6, 2, 5, 4, 8, 3, 7]',
    output: '49',
    explanation: 'Pick index 1 (h = 8) and index 8 (h = 7): width = 8 − 1 = 7, limiting height = min(8, 7) = 7, so Area = 7 × 7 = 49.',
  },
  plainEnglish:
    'You are given an array `height[]`. Each number is the height of a vertical line standing at its index. Pick ANY **two lines** that, together with the ground (X-axis), hold the **most water** — without tilting the container.',
  realWorldAnalogy:
    'Picture building a rain tank using two wooden fences along a flat yard. Water spills over whichever fence is **shorter** (`min(hL, hR)`). The amount of water you trap is simply the **gap between the fences** (`right − left`) multiplied by the **shorter fence’s height**.',
  keyInsight:
    'Start as wide as possible (`left = 0`, `right = n − 1`). On every step, **always move the pointer at the shorter line**! Why? Because the shorter line is the bottleneck — moving the taller line shrinks the width while the water height stays capped at or below the same shorter line, so it can NEVER beat your current area.',
  caseComparison: {
    setup: 'Suppose `left` height = `4`, `right` height = `7`, `width` = `8` → Current area = `8 × min(4, 7) = 32`.',
    cases: [
      {
        title: 'Case A — Move the TALLER pointer (`right`)',
        badge: 'Never helps',
        tone: 'bad',
        points: [
          'Width shrinks from `8` to `7`.',
          'Left height is STILL `4`, so water height is capped at `<= 4`.',
          'New area is guaranteed `<= 7 × 4 = 28` — cannot beat `32`!',
        ],
      },
      {
        title: 'Case B — Move the SHORTER pointer (`left`)',
        badge: 'Smart move ✓',
        tone: 'good',
        points: [
          'Width shrinks from `8` to `7`.',
          'We might discover a taller line (say `9` or `8`).',
          'A taller limiting height can easily beat `32`!',
        ],
      },
    ],
    rule: 'The shorter line is the bottleneck. Moving the taller line cannot improve the limiting height.',
  },
  mentalModel: [
    'Clarify first: you are given `height[]` (`n >= 2`). Lines have zero thickness and cannot be tilted.',
    'Start with Brute Force: check every pair `(i, j)` with `j > i` — `O(n²)` time, `O(1)` space.',
    'Ask why Brute Force is slow: for `[1, 8, 6, 2, 5, 4, 8, 3, 7]`, it checks `36` pairs even though most can never win.',
    'Place `left = 0` and `right = n − 1` (maximum width!), and discard the shorter wall each step — only `8` checks (`O(n)`)!',
  ],
  constraints: [
    '`2 <= height.length <= 10^5`',
    '`0 <= height[i] <= 10^4`',
    'Original indices determine the width — so **do NOT sort** the array!',
  ],
  edgeCases: [
    'Only two elements: `height = [1, 2]` → answer is `1` (`1 × min(1, 2)`).',
    'All equal heights: `height = [5, 5, 5, 5]` → answer is `15` (`3 × 5`).',
    'Strictly increasing: `height = [1, 2, 3, 4, 5]` → answer is `6` (`(4 − 2) × 3` or `(4 − 1) × 2`).',
    'Strictly decreasing: `height = [5, 4, 3, 2, 1]` → answer is `6`.',
  ],
  complexityNotes:
    'Brute Force tests `n(n−1)/2` pairs → `O(n²)` time, `O(1)` space. Two Pointers moves one pointer inward every iteration until `left == right`, evaluating exactly `n − 1` containers → `O(n)` time, `O(1)` space. Note: there is no useful intermediate `O(n log n)` approach because sorting destroys the index positions needed for width.',
  interviewTips: [
    'Using `max(height[left], height[right])` instead of `min()` — water always spills over the shorter wall!',
    'Calculating width incorrectly — it is always `right − left` (NOT `right − left + 1`).',
    'Moving the taller pointer instead of the shorter pointer.',
    'Writing `while (left <= right)` instead of `while (left < right)` (same line gives width `0`).',
    'Forgetting to update `maxWater = max(maxWater, area)` on every single iteration.',
  ],
  interviewScript:
    'I will use the two-pointer technique. Initially, I place one pointer at the start and another at the end to maximize the width. In each iteration, I compute the area as (right − left) multiplied by min(height[left], height[right]) and update the maximum. Then I move the pointer with the smaller height inward, because the shorter line is the bottleneck — moving the taller line shrinks the width while keeping the limiting height at most the same, so it can never improve the area. I repeat until the pointers meet and return maxWater. Time complexity is O(n) and auxiliary space is O(1).',
  followUps: [
    'Why not use Sorting or Binary Search? Sorting breaks the original index positions that determine the container width.',
    'How does this differ from Trapping Rain Water (LeetCode 42)? Here you pick only 2 walls and ignore all walls between them; in LeetCode 42 water collects above every bar based on prefix/suffix max heights.',
  ],
  quiz: {
    question: 'Suppose height = [3, 9, 4, 7], left = 0 (h = 3), right = 3 (h = 7). Which pointer should you move and why?',
    options: [
      'Move left because its height (3) is smaller — it is the bottleneck.',
      'Move right because its height (7) is taller.',
      'Move both pointers inward at the same time.',
    ],
    answerIdx: 0,
    explanation:
      'Correct! Current area is (3 − 0) × min(3, 7) = 9. Keeping left = 0 (height 3) while moving right inward can only give width <= 2 and height <= 3 (area <= 6). So we discard left and move left++ to search for a taller line.',
  },
  approaches: [
    {
      name: 'Brute Force (Every Pair)',
      tier: 'brute',
      time: 'O(n^2)',
      space: 'O(1)',
      intuition:
        'Try every possible pair of lines `(i, j)` with `j > i`, calculate `width × min(height[i], height[j])`, and track the largest area.',
      howItWorks: [
        'Start `maxWater = 0`.',
        'Pick every left wall `i` from `0` to `n − 1`.',
        'Check every right wall `j` from `i + 1` to `n − 1`.',
        'Compute `area = (j − i) × min(height[i], height[j])` and update `maxWater`.',
      ],
      whyItWorks:
        'Tests all `n(n−1)/2` distinct pairs explicitly, so the true global maximum is guaranteed to be visited.',
      tradeoffs:
        'Super simple baseline, but painfully slow for `n = 10^5` (`~5 × 10^9` pair checks) because it checks pairs that can never win.',
      code: {
        pseudocode: `1. maxWater = 0
2. for i from 0 to n - 1:
3.   for j from i + 1 to n - 1:
4.     width = j - i
5.     h = min(height[i], height[j])
6.     maxWater = max(maxWater, width * h)
7. return maxWater`,
        cpp: `int maxArea(vector<int>& height) {
    int n = height.size();
    int maxWater = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            int width = j - i;
            int h = min(height[i], height[j]);
            maxWater = max(maxWater, width * h);
        }
    }
    return maxWater;
}`,
        java: `int maxArea(int[] height) {
    int n = height.length;
    int maxWater = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            int width = j - i;
            int h = Math.min(height[i], height[j]);
            maxWater = Math.max(maxWater, width * h);
        }
    }
    return maxWater;
}`,
        python: `def max_area(height):
    n = len(height)
    max_water = 0
    for i in range(n):
        for j in range(i + 1, n):
            width = j - i
            h = min(height[i], height[j])
            max_water = max(max_water, width * h)
    return max_water`,
        javascript: `function maxArea(height) {
  let maxWater = 0;
  for (let i = 0; i < height.length; i++) {
    for (let j = i + 1; j < height.length; j++) {
      const width = j - i;
      const h = Math.min(height[i], height[j]);
      maxWater = Math.max(maxWater, width * h);
    }
  }
  return maxWater;
}`,
        go: `func maxArea(height []int) int {
    maxWater := 0
    for i := 0; i < len(height); i++ {
        for j := i + 1; j < len(height); j++ {
            width := j - i
            h := min(height[i], height[j])
            if width*h > maxWater {
                maxWater = width * h
            }
        }
    }
    return maxWater
}`,
      },
      examples: [
        { ...traceContainerWater([1, 8, 6, 2], 0), label: 'Example 1: Small [1, 8, 6, 2] (6 pairs)' },
        { ...traceContainerWater([1, 8, 6, 2, 5, 4, 8, 3, 7], 0), label: 'Example 2: Full [1..7] (36 pairs)' },
      ],
    },
    {
      name: 'Two Pointers — Greedy (Optimal)',
      tier: 'optimal',
      time: 'O(n)',
      space: 'O(1)',
      intuition:
        'Start with the widest container (`left = 0`, `right = n − 1`). Compute the area, update `maxWater`, and **move whichever pointer has the smaller height** inward until they meet.',
      howItWorks: [
        'Initialize `left = 0`, `right = n − 1`, `maxWater = 0`.',
        'While `left < right`: compute `width = right − left` and `h = min(height[left], height[right])`.',
        'Update `maxWater = max(maxWater, width × h)`.',
        'If `height[left] < height[right]`, increment `left++`; otherwise decrement `right--`.',
      ],
      whyItWorks:
        'Suppose `left = 2, right = 8`, `h[left] = 4`, `h[right] = 7` → area = `(8 − 2) × 4 = 24`. If we move `right` to `7`, width shrinks and height is STILL capped at `4`, so new area `<= (7 − 2) × 4 = 20`. Discarding the shorter wall NEVER drops the optimal answer!',
      tradeoffs:
        'Checks only `n − 1` pairs (8 checks instead of 36 on the main example!) with `O(1)` extra space. Optimal possible time since every bar must be seen at least once.',
      code: {
        pseudocode: `1. left = 0, right = n - 1, maxWater = 0
2. while left < right:
3.   width = right - left
4.   h = min(height[left], height[right])
5.   maxWater = max(maxWater, width * h)
6.   if height[left] < height[right]:
7.     left = left + 1
8.   else: right = right - 1
9. return maxWater`,
        cpp: `int maxArea(vector<int>& height) {
    int left = 0;
    int right = height.size() - 1;
    int maxWater = 0;
    while (left < right) {
        int width = right - left;
        int h = min(height[left], height[right]);
        int area = width * h;
        maxWater = max(maxWater, area);
        if (height[left] < height[right]) {
            left++;
        } else {
            right--;
        }
    }
    return maxWater;
}`,
        java: `int maxArea(int[] height) {
    int left = 0;
    int right = height.length - 1;
    int maxWater = 0;
    while (left < right) {
        int width = right - left;
        int h = Math.min(height[left], height[right]);
        int area = width * h;
        maxWater = Math.max(maxWater, area);
        if (height[left] < height[right]) {
            left++;
        } else {
            right--;
        }
    }
    return maxWater;
}`,
        python: `def max_area(height):
    left, right = 0, len(height) - 1
    max_water = 0
    while left < right:
        width = right - left
        h = min(height[left], height[right])
        max_water = max(max_water, width * h)
        if height[left] < height[right]:
            left += 1
        else:
            right -= 1
    return max_water`,
        javascript: `function maxArea(height) {
  let left = 0;
  let right = height.length - 1;
  let maxWater = 0;
  while (left < right) {
    const width = right - left;
    const h = Math.min(height[left], height[right]);
    const area = width * h;
    maxWater = Math.max(maxWater, area);
    if (height[left] < height[right]) {
      left++;
    } else {
      right--;
    }
  }
  return maxWater;
}`,
        go: `func maxArea(height []int) int {
    left, right := 0, len(height)-1
    maxWater := 0
    for left < right {
        width := right - left
        h := min(height[left], height[right])
        area := width * h
        if area > maxWater {
            maxWater = area
        }
        if height[left] < height[right] {
            left++
        } else {
            right--
        }
    }
    return maxWater
}`,
      },
      examples: [
        { ...traceContainerWater([1, 8, 6, 2, 5, 4, 8, 3, 7], 1), label: 'Example 1: Classic [1,8,6,2,5,4,8,3,7]' },
        { ...traceContainerWater([5, 5, 5, 5], 1), label: 'Example 2: Equal Heights [5,5,5,5]' },
        { ...traceContainerWater([1, 2, 3, 4, 5], 1), label: 'Example 3: Increasing [1,2,3,4,5]' },
      ],
    },
  ],
};
