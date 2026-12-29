/**
 * Hand-authored LeetCode-style specs (I/O examples, constraints, progressive hints,
 * multi-language starter boilerplate, and Brute Force -> Optimal approaches)
 * for PrepLoop's flagship DSA practice questions.
 */

export const DSA_HANDCRAFTED_SPECS = {
  'p-dsa-arr-beg': {
    examples: [
      { input: 'ops = ["append 10", "append 20", "append 30", "get 1"]', output: '20 (capacity grew: 1 -> 2 -> 4)', explanation: 'Resizing copies happen only at powers of 2, so total copies across N appends stay < 2N.' },
      { input: 'ops = ["append 5", "resize check for N = 8"]', output: 'totalCopies = 7 (< 2 * 8)', explanation: 'Geometric series 1 + 2 + 4 = 7 yields amortized O(1) per append.' },
    ],
    constraints: ['1 <= N <= 10^6 append operations', 'Growth factor k = 1.5 or 2.0', 'Support O(1) random index access'],
    hints: [
      'Write out the exact capacity after every resize: 1, 2, 4, 8, 16, ..., N.',
      'Sum the copied elements (geometric series) and divide by total appends N.',
    ],
    starterCode: {
      javascript: `class DynamicArray {\n  constructor(initialCapacity = 2) {\n    this.data = new Array(initialCapacity);\n    this.size = 0;\n  }\n  push(val) {\n    // TODO: double capacity when full, then append\n  }\n  get(idx) {\n    // TODO: O(1) bounds-checked access\n  }\n}`,
      python: `class DynamicArray:\n    def __init__(self, capacity: int = 2):\n        self.data = [None] * capacity\n        self.size = 0\n\n    def push(self, val) -> None:\n        # TODO: double capacity when full, then append\n        pass\n\n    def get(self, idx: int):\n        # TODO: O(1) bounds-checked access\n        pass`,
      java: `class DynamicArray {\n    private int[] data;\n    private int size = 0;\n    public DynamicArray(int capacity) { this.data = new int[capacity]; }\n    public void push(int val) {\n        // TODO: double capacity when full, then append\n    }\n    public int get(int idx) {\n        // TODO: O(1) bounds-checked access\n        return -1;\n    }\n}`,
      cpp: `class DynamicArray {\n    vector<int> data;\n    int sz = 0;\npublic:\n    DynamicArray(int cap = 2) : data(cap) {}\n    void push(int val) {\n        // TODO: double capacity when full, then append\n    }\n    int get(int idx) {\n        // TODO: O(1) bounds-checked access\n        return -1;\n    }\n};`,
    },
    approaches: [
      { name: 'Fixed +100 Growth', time: 'O(N) amortized', space: 'O(N)', intuition: 'Copying on every 100 inserts yields 100 + 200 + ... + N = O(N^2) total work across N appends.' },
      { name: 'Geometric 2x Resize (Optimal)', time: 'O(1) amortized', space: 'O(N)', intuition: 'Doubling capacity makes total copies 1 + 2 + 4 + ... + N < 2N, averaging < 2 writes per append.' },
    ],
  },
  'p-dsa-arr-easy': {
    examples: [
      { input: 'nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]', output: '6', explanation: 'Subarray [4, -1, 2, 1] has the largest sum 6.' },
      { input: 'nums = [-5, -2, -8, -1]', output: '-1', explanation: 'All numbers are negative — initialize with nums[0] so the best single element (-1) is returned.' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4', 'Target: O(N) time, O(1) extra space'],
    hints: [
      'At index i, should you extend the previous subarray or start fresh at nums[i]?',
      'Track curr = max(nums[i], curr + nums[i]) and best = max(best, curr), both initialized to nums[0].',
    ],
    starterCode: {
      javascript: `function maxSubArray(nums) {\n  // TODO: return maximum contiguous subarray sum\n}`,
      python: `def max_sub_array(nums: list[int]) -> int:\n    # TODO: return maximum contiguous subarray sum\n    pass`,
      java: `class Solution {\n    public int maxSubArray(int[] nums) {\n        // TODO: return maximum contiguous subarray sum\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        // TODO: return maximum contiguous subarray sum\n        return 0;\n    }\n};`,
    },
    approaches: [
      { name: 'Brute Force (All Pairs)', time: 'O(N^2)', space: 'O(1)', intuition: 'Fix start i, accumulate end j, and track the global maximum sum.' },
      { name: 'Divide & Conquer', time: 'O(N log N)', space: 'O(log N)', intuition: 'Max is in left half, right half, or crosses midpoint; useful for segment-tree range queries.' },
      { name: "Kadane's Algorithm (Optimal)", time: 'O(N)', space: 'O(1)', intuition: 'Maintain curr = max(nums[i], curr + nums[i]); never carry a negative prefix forward.' },
    ],
    solutions: {
      javascript: `function maxSubArray(nums) {\n  let curr = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    curr = Math.max(nums[i], curr + nums[i]);\n    best = Math.max(best, curr);\n  }\n  return best;\n}`,
      python: `def max_sub_array(nums: list[int]) -> int:\n    curr = best = nums[0]\n    for x in nums[1:]:\n        curr = max(x, curr + x)\n        best = max(best, curr)\n    return best`,
      java: `class Solution {\n    public int maxSubArray(int[] nums) {\n        int curr = nums[0], best = nums[0];\n        for (int i = 1; i < nums.length; i++) {\n            curr = Math.max(nums[i], curr + nums[i]);\n            best = Math.max(best, curr);\n        }\n        return best;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        int curr = nums[0], best = nums[0];\n        for (size_t i = 1; i < nums.size(); i++) {\n            curr = max(nums[i], curr + nums[i]);\n            best = max(best, curr);\n        }\n        return best;\n    }\n};`,
    },
  },
  'p-dsa-2p-beg': {
    examples: [
      { input: 's = "A man, a plan, a canal: Panama"', output: 'true', explanation: 'After stripping non-alphanumerics and lowercasing: "amanaplanacanalpanama".' },
      { input: 's = "race a car"', output: 'false', explanation: 'Mismatch between "e" and "a".' },
    ],
    constraints: ['1 <= s.length <= 2 * 10^5', 'Printable ASCII characters only', 'Ignore case and non-alphanumeric chars'],
    hints: [
      'Avoid allocating a filtered copy if you want O(1) extra space.',
      'Advance l forward and r backward while skipping non-alphanumeric chars, then compare lowercased chars.',
    ],
    starterCode: {
      javascript: `function isPalindrome(s) {\n  // TODO: return true if alphanumeric chars read same both ways\n}`,
      python: `def is_palindrome(s: str) -> bool:\n    # TODO: return True if alphanumeric chars read same both ways\n    pass`,
      java: `class Solution {\n    public boolean isPalindrome(String s) {\n        // TODO\n        return false;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    bool isPalindrome(string s) {\n        // TODO\n        return false;\n    }\n};`,
    },
    approaches: [
      { name: 'Filter + Reverse Copy', time: 'O(N)', space: 'O(N)', intuition: 'Strip non-alphanumerics, lowercase into a new string, compare with its reverse.' },
      { name: 'Two Pointers In-Place (Optimal)', time: 'O(N)', space: 'O(1)', intuition: 'Converge l and r from both ends, skipping non-alphanumerics and comparing lowercased chars directly.' },
    ],
  },
  'p-dsa-2p-med': {
    examples: [
      { input: 'nums = [-1, 0, 1, 2, -1, -4]', output: '[[-1, -1, 2], [-1, 0, 1]]', explanation: 'Each unique triplet sums to 0 with no duplicate triplets in output.' },
      { input: 'nums = [0, 0, 0, 0]', output: '[[0, 0, 0]]', explanation: 'Deduplication skips repeated zeros cleanly.' },
    ],
    constraints: ['3 <= nums.length <= 3000', '-10^5 <= nums[i] <= 10^5', 'Result must not contain duplicate triplets'],
    hints: [
      'Sort the array first — duplicates become adjacent and two pointers work for the remaining 2Sum!',
      'Skip duplicate values for i (i > 0 && nums[i] === nums[i-1]) AND advance l/r past duplicates after recording a hit.',
    ],
    starterCode: {
      javascript: `function threeSum(nums) {\n  // TODO: return all unique [a, b, c] with a + b + c === 0\n}`,
      python: `def three_sum(nums: list[int]) -> list[list[int]]:\n    # TODO: return all unique [a, b, c] with a + b + c == 0\n    pass`,
      java: `class Solution {\n    public List<List<Integer>> threeSum(int[] nums) {\n        // TODO\n        return new ArrayList<>();\n    }\n}`,
      cpp: `class Solution {\npublic:\n    vector<vector<int>> threeSum(vector<int>& nums) {\n        // TODO\n        return {};\n    }\n};`,
    },
    approaches: [
      { name: 'Triple Nested Loop + Set', time: 'O(N^3)', space: 'O(U)', intuition: 'Check all (i, j, k) and store sorted tuples in a Set to deduplicate.' },
      { name: 'Hash Set 2Sum per Pivot', time: 'O(N^2)', space: 'O(N)', intuition: 'Fix i, solve 2Sum on remaining elements using a HashSet.' },
      { name: 'Sort + Two Pointers (Optimal)', time: 'O(N^2)', space: 'O(1) aux', intuition: 'Sort ascending, prune when nums[i] > 0, sweep l/r inward while skipping adjacent duplicates.' },
    ],
  },
  'p-dsa-2p-hard': {
    examples: [
      { input: 'height = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]', output: '6', explanation: 'Water pools sum to 1 + 1 + 2 + 1 + 1 = 6 units.' },
      { input: 'height = [4, 2, 0, 3, 2, 5]', output: '9', explanation: 'Bounded by left wall 4 and right wall 5.' },
    ],
    constraints: ['n == height.length', '1 <= n <= 2 * 10^4', '0 <= height[i] <= 10^5', 'Target: O(N) time, O(1) extra space'],
    hints: [
      'Water above bar i equals max(0, min(leftMax[i], rightMax[i]) - height[i]).',
      'With two pointers l/r: whichever side has the smaller max height is the guaranteed bottleneck!',
    ],
    starterCode: {
      javascript: `function trap(height) {\n  // TODO: compute total trapped rainwater in O(N) time, O(1) space\n}`,
      python: `def trap(height: list[int]) -> int:\n    # TODO: compute total trapped rainwater in O(N) time, O(1) space\n    pass`,
      java: `class Solution {\n    public int trap(int[] height) {\n        // TODO\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int trap(vector<int>& height) {\n        // TODO\n        return 0;\n    }\n};`,
    },
    approaches: [
      { name: 'Brute Force Scan', time: 'O(N^2)', space: 'O(1)', intuition: 'For each index, scan left and right to find max wall heights.' },
      { name: 'Prefix / Suffix Max Arrays', time: 'O(N)', space: 'O(N)', intuition: 'Precompute leftMax[] and rightMax[] in two linear passes.' },
      { name: 'Two Pointers (Optimal)', time: 'O(N)', space: 'O(1)', intuition: 'Advance the smaller-max pointer (leftMax < rightMax) because the opposite side already guarantees a taller wall.' },
    ],
  },
  'p-dsa-map-med': {
    examples: [
      { input: 'nums = [1, 1, 1], k = 2', output: '2', explanation: 'Subarrays [0..1] and [1..2] both sum to 2.' },
      { input: 'nums = [3, 4, -7, 1, 3, 3, 1, -4], k = 7', output: '4', explanation: 'Negative values break sliding window monotonicity, so prefix-sum HashMap is required.' },
    ],
    constraints: ['1 <= nums.length <= 2 * 10^4', '-1000 <= nums[i] <= 1000', '-10^7 <= k <= 10^7'],
    hints: [
      'A subarray (i..j] sums to k iff prefix[j] - prefix[i] == k, i.e., prefix[i] == prefix[j] - k.',
      'Seed the frequency map with { 0: 1 } so subarrays starting at index 0 are counted!',
    ],
    starterCode: {
      javascript: `function subarraySum(nums, k) {\n  // TODO: return count of contiguous subarrays summing to k\n}`,
      python: `def subarray_sum(nums: list[int], k: int) -> int:\n    # TODO: return count of contiguous subarrays summing to k\n    pass`,
      java: `class Solution {\n    public int subarraySum(int[] nums, int k) {\n        // TODO\n        return 0;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int subarraySum(vector<int>& nums, int k) {\n        // TODO\n        return 0;\n    }\n};`,
    },
    approaches: [
      { name: 'Brute Force Running Sum', time: 'O(N^2)', space: 'O(1)', intuition: 'Try every start index i and extend j while accumulating sum.' },
      { name: 'Prefix Sum + HashMap (Optimal)', time: 'O(N)', space: 'O(N)', intuition: 'Seed map with {0: 1}; for each running sum add map.get(sum - k) to count, then increment map[sum].' },
    ],
  },
  'p-dsa-sw-hard': {
    examples: [
      { input: 'nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3', output: '[3, 3, 5, 5, 6, 7]', explanation: 'Maximum of each contiguous window of size 3.' },
      { input: 'nums = [9, 8, 7], k = 1', output: '[9, 8, 7]', explanation: 'Each single-element window is its own max.' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4', '1 <= k <= nums.length', 'Target: O(N) time'],
    hints: [
      'If a newer element is >= an older element in the window, the older one can never be the max again.',
      'Store indices in a decreasing monotonic deque; drop expired indices <= i - k from the front.',
    ],
    starterCode: {
      javascript: `function maxSlidingWindow(nums, k) {\n  // TODO: return array of window maximums in O(N)\n}`,
      python: `def max_sliding_window(nums: list[int], k: int) -> list[int]:\n    # TODO: return list of window maximums in O(N)\n    pass`,
      java: `class Solution {\n    public int[] maxSlidingWindow(int[] nums, int k) {\n        // TODO\n        return new int[0];\n    }\n}`,
      cpp: `class Solution {\npublic:\n    vector<int> maxSlidingWindow(vector<int>& nums, int k) {\n        // TODO\n        return {};\n    }\n};`,
    },
    approaches: [
      { name: 'Scan Each Window', time: 'O(N * K)', space: 'O(1)', intuition: 'Recompute max for every window directly — times out on large k.' },
      { name: 'Lazy Max-Heap', time: 'O(N log N)', space: 'O(N)', intuition: 'Push (val, idx) and lazily pop entries with idx <= i - k.' },
      { name: 'Monotonic Deque (Optimal)', time: 'O(N)', space: 'O(K)', intuition: 'Keep decreasing candidate indices in a deque; each index enters and leaves once.' },
    ],
  },
  'p-dsa-bs-med': {
    examples: [
      { input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0', output: '4', explanation: 'Left half [4..7] is sorted; target lies in right half [0..2].' },
      { input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 3', output: '-1', explanation: 'Target is absent.' },
    ],
    constraints: ['1 <= nums.length <= 5000', 'All values are unique', 'Target: O(log N) time, O(1) space'],
    hints: [
      'At any mid, at least ONE of [lo..mid] or [mid..hi] is strictly sorted.',
      'Check if target lies inside the sorted half; if yes narrow into it, else discard it.',
    ],
    starterCode: {
      javascript: `function search(nums, target) {\n  // TODO: return index of target in rotated sorted array, or -1\n}`,
      python: `def search(nums: list[int], target: int) -> int:\n    # TODO: return index of target or -1\n    pass`,
      java: `class Solution {\n    public int search(int[] nums, int target) {\n        // TODO\n        return -1;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int search(vector<int>& nums, int target) {\n        // TODO\n        return -1;\n    }\n};`,
    },
    approaches: [
      { name: 'Linear Scan', time: 'O(N)', space: 'O(1)', intuition: 'Check each index sequentially — misses the O(log N) requirement.' },
      { name: 'Find Pivot + Binary Search', time: 'O(log N)', space: 'O(1)', intuition: 'First locate rotation pivot, then run standard binary search on the right half.' },
      { name: 'Single-Pass Binary Search (Optimal)', time: 'O(log N)', space: 'O(1)', intuition: 'Use mid = lo + ((hi - lo) >> 1); identify the sorted half and narrow bounds immediately.' },
    ],
  },
  'p-dsa-stack-med': {
    examples: [
      { input: 'temperatures = [73, 74, 75, 71, 69, 72, 76, 73]', output: '[1, 1, 4, 2, 1, 1, 0, 0]', explanation: 'Day 2 (75) waits 4 days for Day 6 (76).' },
      { input: 'temperatures = [30, 40, 50, 60]', output: '[1, 1, 1, 0]', explanation: 'Strictly increasing sequence resolves each day on the very next step.' },
    ],
    constraints: ['1 <= temperatures.length <= 10^5', '30 <= temperatures[i] <= 100', 'Target: O(N) time'],
    hints: [
      'Keep a stack of indices whose temperatures are monotonically non-increasing.',
      'Whenever temp[i] > temp[stack.top], pop idx and set ans[idx] = i - idx.',
    ],
    starterCode: {
      javascript: `function dailyTemperatures(temperatures) {\n  // TODO: return days until warmer temperature for each day\n}`,
      python: `def daily_temperatures(temperatures: list[int]) -> list[int]:\n    # TODO: return days until warmer temperature\n    pass`,
      java: `class Solution {\n    public int[] dailyTemperatures(int[] temperatures) {\n        // TODO\n        return new int[temperatures.length];\n    }\n}`,
      cpp: `class Solution {\npublic:\n    vector<int> dailyTemperatures(vector<int>& temperatures) {\n        // TODO\n        return {};\n    }\n};`,
    },
    approaches: [
      { name: 'Brute Force Lookahead', time: 'O(N^2)', space: 'O(1)', intuition: 'Scan right from every day until a warmer reading appears.' },
      { name: 'Monotonic Decreasing Stack (Optimal)', time: 'O(N)', space: 'O(N)', intuition: 'Push unresolved day indices; resolve all colder days immediately when a warmer day arrives.' },
    ],
  },
  'p-dsa-pref-med': {
    examples: [
      { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]', explanation: '[1,3] and [2,6] overlap and merge into [1,6].' },
      { input: 'intervals = [[1,4],[4,5]]', output: '[[1,5]]', explanation: 'Closed intervals touching at 4 are merged.' },
    ],
    constraints: ['1 <= intervals.length <= 10^4', '0 <= start <= end <= 10^4'],
    hints: [
      'Sort by start time ascending so overlaps only happen with the last merged interval.',
      'When curr[0] <= last[1], set last[1] = Math.max(last[1], curr[1]).',
    ],
    starterCode: {
      javascript: `function merge(intervals) {\n  // TODO: merge all overlapping intervals\n}`,
      python: `def merge(intervals: list[list[int]]) -> list[list[int]]:\n    # TODO: merge all overlapping intervals\n    pass`,
      java: `class Solution {\n    public int[][] merge(int[][] intervals) {\n        // TODO\n        return new int[0][];\n    }\n}`,
      cpp: `class Solution {\npublic:\n    vector<vector<int>> merge(vector<vector<int>>& intervals) {\n        // TODO\n        return {};\n    }\n};`,
    },
    approaches: [
      { name: 'Connected Components Graph', time: 'O(N^2)', space: 'O(N^2)', intuition: 'Connect overlapping interval pairs and merge each component — unnecessary overhead.' },
      { name: 'Sort + Linear Sweep (Optimal)', time: 'O(N log N)', space: 'O(N)', intuition: 'Sort by start time and greedily coalesce adjacent overlapping intervals in one pass.' },
    ],
  },
  'p-dsa-ll-beg': {
    examples: [
      { input: 'head = [1, 2, 3, 4, 5]', output: '[5, 4, 3, 2, 1]', explanation: 'All next pointers are reversed in-place.' },
      { input: 'head = []', output: '[]', explanation: 'Empty list returns null/None.' },
    ],
    constraints: ['0 <= nodes <= 5000', 'Target: O(N) time, O(1) extra space'],
    hints: [
      'Save next = curr.next before flipping curr.next = prev.',
      'Advance prev = curr and curr = next until curr is null.',
    ],
    starterCode: {
      javascript: `function reverseList(head) {\n  // TODO: reverse singly linked list in-place\n}`,
      python: `def reverse_list(head):\n    # TODO: reverse singly linked list in-place\n    pass`,
      java: `class Solution {\n    public ListNode reverseList(ListNode head) {\n        // TODO\n        return null;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    ListNode* reverseList(ListNode* head) {\n        // TODO\n        return nullptr;\n    }\n};`,
    },
    approaches: [
      { name: 'Recursive Reversal', time: 'O(N)', space: 'O(N) stack', intuition: 'Reverse rest of list then point head.next.next = head — risks stack overflow for huge lists.' },
      { name: 'Iterative 3-Pointer (Optimal)', time: 'O(N)', space: 'O(1)', intuition: 'Track prev, curr, next and reverse links cleanly in one linear pass.' },
    ],
  },
  'p-dsa-ll-med': {
    examples: [
      { input: 'ops = [LRUCache(2), put(1,1), put(2,2), get(1), put(3,3), get(2)]', output: '[null, null, null, 1, null, -1]', explanation: 'Key 2 was least recently used when key 3 was inserted, so key 2 is evicted.' },
    ],
    constraints: ['1 <= capacity <= 3000', '0 <= key, value <= 10^5', 'Both get() and put() must run in O(1)'],
    hints: [
      'Use a HashMap from key -> doubly linked list node.',
      'Use dummy head and tail sentinel nodes so remove/insert never have null checks.',
    ],
    starterCode: {
      javascript: `class LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n  }\n  get(key) {\n    // TODO: O(1)\n  }\n  put(key, value) {\n    // TODO: O(1)\n  }\n}`,
      python: `class LRUCache:\n    def __init__(self, capacity: int):\n        self.capacity = capacity\n\n    def get(self, key: int) -> int:\n        # TODO: O(1)\n        return -1\n\n    def put(self, key: int, value: int) -> None:\n        # TODO: O(1)\n        pass`,
      java: `class LRUCache {\n    public LRUCache(int capacity) {}\n    public int get(int key) { return -1; }\n    public void put(int key, int value) {}\n}`,
      cpp: `class LRUCache {\npublic:\n    LRUCache(int capacity) {}\n    int get(int key) { return -1; }\n    void put(int key, int value) {}\n};`,
    },
    approaches: [
      { name: 'HashMap + ArrayList', time: 'O(N) update', space: 'O(C)', intuition: 'Moving an accessed key to the front shifts elements in O(N).' },
      { name: 'HashMap + Doubly Linked List (Optimal)', time: 'O(1)', space: 'O(C)', intuition: 'O(1) key lookup plus O(1) unlink/re-insert using prev/next pointers with dummy sentinels.' },
    ],
  },
  'p-dsa-uf-med': {
    examples: [
      { input: 'n = 5, edges = [[0,1],[1,2],[3,4]]', output: 'components = 2', explanation: 'Two connected components: {0,1,2} and {3,4}.' },
      { input: 'union(2, 3)', output: 'components = 1 (merged)', explanation: 'Path compression flattens lookup paths to near O(1).' },
    ],
    constraints: ['1 <= n <= 2 * 10^5', '0 <= u, v < n', 'Amortized O(alpha(N)) per operation'],
    hints: [
      'Compress paths recursively: parent[x] = find(parent[x]).',
      'Always attach the smaller-rank tree under the larger-rank root.',
    ],
    starterCode: {
      javascript: `class DSU {\n  constructor(n) {\n    this.parent = Array.from({ length: n }, (_, i) => i);\n    this.rank = new Array(n).fill(0);\n  }\n  find(x) {\n    // TODO: path compression\n  }\n  union(a, b) {\n    // TODO: union by rank\n  }\n}`,
      python: `class DSU:\n    def __init__(self, n: int):\n        self.parent = list(range(n))\n        self.rank = [0] * n\n\n    def find(self, x: int) -> int:\n        # TODO: path compression\n        return x\n\n    def union(self, a: int, b: int) -> bool:\n        # TODO: union by rank\n        return False`,
      java: `class DSU {\n    int[] parent, rank;\n    DSU(int n) { parent = new int[n]; rank = new int[n]; for (int i = 0; i < n; i++) parent[i] = i; }\n    int find(int x) { return x; }\n    boolean union(int a, int b) { return false; }\n}`,
      cpp: `struct DSU {\n    vector<int> parent, rnk;\n    DSU(int n) : parent(n), rnk(n, 0) { iota(parent.begin(), parent.end(), 0); }\n    int find(int x) { return x; }\n    bool unite(int a, int b) { return false; }\n};`,
    },
    approaches: [
      { name: 'DFS/BFS per Query', time: 'O(V + E) per query', space: 'O(V)', intuition: 'Re-traverse graph on every connectivity query — slow for streaming edges.' },
      { name: 'Naive Union-Find', time: 'O(N) worst', space: 'O(N)', intuition: 'Unbalanced parent chains degrade into a linked list.' },
      { name: 'Path Compression + Union by Rank (Optimal)', time: 'O(alpha(N)) amortized', space: 'O(N)', intuition: 'Tree height stays virtually constant (inverse Ackermann <= 4 for all practical N).' },
    ],
  },
  'p-dsa-dp-hard': {
    examples: [
      { input: 'coins = [1, 2, 5], amount = 11', output: '3 (min coins) | 11 (combinations)', explanation: 'Unbounded knapsack iterates capacity forward; 0/1 iterates backward.' },
      { input: 'weights = [1, 3, 4], values = [15, 20, 30], W = 4', output: '35', explanation: 'Pick weights 1 and 3 once each in 0/1 knapsack.' },
    ],
    constraints: ['1 <= items <= 1000', '1 <= capacity <= 10^4', 'State space reduction: 2D -> 1D array'],
    hints: [
      '0/1 Knapsack: loop capacity W DOWN to w so each item is used AT MOST once.',
      'Unbounded Knapsack: loop capacity w UP to W so the same item can be reused immediately.',
    ],
    starterCode: {
      javascript: `function coinChange(coins, amount) {\n  // TODO: minimum coins to make amount, or -1\n}`,
      python: `def coin_change(coins: list[int], amount: int) -> int:\n    # TODO: minimum coins to make amount, or -1\n    pass`,
      java: `class Solution {\n    public int coinChange(int[] coins, int amount) {\n        // TODO\n        return -1;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    int coinChange(vector<int>& coins, int amount) {\n        // TODO\n        return -1;\n    }\n};`,
    },
    approaches: [
      { name: 'Recursion (Brute Force)', time: 'O(2^N)', space: 'O(N)', intuition: 'Branch take/skip on every item — exponential recomputation.' },
      { name: 'Top-Down Memoization', time: 'O(N * W)', space: 'O(N * W)', intuition: 'Cache (idx, remaining) pairs; intuitive but uses recursion stack.' },
      { name: 'Bottom-Up 1D DP (Optimal)', time: 'O(N * W)', space: 'O(W)', intuition: 'Compress table to 1D dp[w]; backward loop prevents reuse (0/1), forward loop enables reuse (unbounded).' },
    ],
  },
  // High-frequency fill questions with exact LeetCode specs
  'pf-dsa-arr-beg-rotate': {
    examples: [
      { input: 'nums = [1, 2, 3, 4, 5, 6, 7], k = 3', output: '[5, 6, 7, 1, 2, 3, 4]', explanation: 'Normalize k = 3 % 7 = 3, reverse all, reverse [0..2], reverse [3..6].' },
      { input: 'nums = [-1, -100, 3, 99], k = 2', output: '[3, 99, -1, -100]', explanation: 'In-place rotation with zero auxiliary array.' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '0 <= k <= 10^5', 'Modify nums in-place with O(1) extra space'],
    hints: ['Always reduce k = k % n first.', 'Reverse [0..n-1], then [0..k-1], then [k..n-1].'],
    approaches: [
      { name: 'Extra Array Copy', time: 'O(N)', space: 'O(N)', intuition: 'Place nums[i] at res[(i + k) % n], then copy back.' },
      { name: 'Three-Step Reversal (Optimal)', time: 'O(N)', space: 'O(1)', intuition: 'Three in-place reversals move every element to its rotated slot cleanly.' },
    ],
  },
  'pf-dsa-arr-med-prod': {
    examples: [
      { input: 'nums = [1, 2, 3, 4]', output: '[24, 12, 8, 6]', explanation: 'out[i] = product of all elements except nums[i].' },
      { input: 'nums = [-1, 1, 0, -3, 3]', output: '[0, 0, 9, 0, 0]', explanation: 'Zero is handled naturally without any division-by-zero branch.' },
    ],
    constraints: ['2 <= nums.length <= 10^5', '-30 <= nums[i] <= 30', 'Division is forbidden; O(1) extra space (excluding output)'],
    hints: ['Pass 1: write prefix product before i into out[i].', 'Pass 2: sweep right-to-left multiplying by a running suffix product.'],
    approaches: [
      { name: 'Nested Loop', time: 'O(N^2)', space: 'O(1)', intuition: 'Multiply every j != i for each position i.' },
      { name: 'Prefix & Suffix Arrays', time: 'O(N)', space: 'O(N)', intuition: 'Store left[] and right[] product arrays and multiply element-wise.' },
      { name: 'In-Place Output + Scalar Suffix (Optimal)', time: 'O(N)', space: 'O(1) aux', intuition: 'Reuse output array for prefix products and keep a single suffix scalar on the backward pass.' },
    ],
  },
};
