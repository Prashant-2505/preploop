/**
 * Complete built-in visual lesson for "Intersection of Two Linked Lists" (LeetCode 160).
 * Showcases 3 selectable approaches (Brute Force -> HashSet -> Optimal Two-Pointer Switch),
 * each with its OWN theory, 6-language code, and animated linked-list dry runs.
 */

export const INTERSECTION_LINKED_LIST_LESSON = {
  id: 'dsa-intersection-ll',
  keywords: [
    'intersection of two linked lists',
    'intersection linked list',
    'linked list intersection',
    'getintersectionnode',
    'y shaped linked list',
    'lc 160',
    '160',
  ],
  title: 'Intersection of Two Linked Lists — Brute Force to O(1) Two Pointers',
  difficulty: 'Easy',
  pattern: 'Two Pointers · Linked List',
  plainEnglish:
    'You are given the heads of two singly linked lists `headA` and `headB`. Find the exact **memory node** (not just matching value!) where both lists merge into a shared Y-shaped tail — or return `null` if they never meet.',
  realWorldAnalogy:
    'Imagine two friends leaving from different houses (`headA` and `headB`) who eventually merge onto the same highway (`C1 → C2 → null`) to reach the city. Even if Friend A has a shorter starting road than Friend B, if each friend **switches to the other’s starting house** after reaching the end of the highway, both walk the EXACT same total distance (`lenA + lenB`) and meet side-by-side at the highway entrance!',
  keyInsight:
    'The intersection is hard only because the two prefixes before the merge point can have different lengths (`a != b`). When pointer `pA` finishes List A and jumps to `headB`, and `pB` finishes List B and jumps to `headA`, both pointers travel `a + c + b == b + c + a` steps — canceling out the length difference automatically with `O(1)` extra space!',
  mentalModel: [
    'Clarify first: intersection means **same node reference** (`pA == pB`), NOT equal `node.val`. Also confirm lists have no cycles and must not be modified.',
    'Start with Brute Force: for every node in List A, scan all of List B to see if any node reference matches (`O(M * N)`, `O(1)` space).',
    'Eliminate the inner scan with a HashSet: store every node reference from List A, then walk List B looking for the first hit (`O(M + N)` time, `O(M)` space).',
    'Remove the `O(M)` HashSet by equalizing travel distance: let `pA` walk `A + B` and `pB` walk `B + A` so they hit the shared node — or both hit `null` — on the exact same step!',
  ],
  constraints: [
    'Compare node **identity/reference** (`pA === pB`), never node values.',
    'Lists contain **no cycles**; original list structure must remain intact.',
    'List lengths can be `1 <= M, N <= 3 * 10^4`, and either list may end without intersecting (`null`).',
  ],
  edgeCases: [
    'No intersection at all — both `pA` and `pB` reach `null` simultaneously after `M + N` steps and return `null` (avoid infinite loop!).',
    'Equal-length prefixes — pointers meet on the very first pass before switching heads.',
    'One list is entirely a suffix of the other (`headA` IS the intersection node).',
    'Duplicate values exist in separate unshared nodes — only pointer equality counts.',
  ],
  complexityNotes:
    'Brute Force compares up to `M × N` pairs (`O(M·N)` time, `O(1)` space). HashSet visits each node once with `O(1)` average lookup (`O(M+N)` time, `O(M)` space). Two-Pointer Switch traverses each list at most twice (`<= 2·(M+N)` steps → `O(M+N)` time) using only two pointer variables (`O(1)` space).',
  interviewTips: [
    'Always say out loud: "I am comparing **node references**, not `val`, because two different nodes could both hold `4`."',
    'Trace the **no-intersection** case to prove your `while (pA != pB)` loop terminates (`null == null` breaks the loop!).',
    'Watch out for a subtle bug: write `pA = (pA == null) ? headB : pA.next`, NOT `pA.next == null ? headB : pA.next` — the second version loops forever when lists don’t intersect!',
  ],
  followUps: [
    'What if the lists might contain cycles? First run Floyd’s cycle detection on both lists; if one has a cycle and the other doesn’t, they can’t intersect. If both have cycles, compare entry nodes and walk the cycle.',
    'How do you prove the Two-Pointer solution terminates with no intersection? After `M + N` steps, `pA` finishes `A` then `B` and lands on `null`, while `pB` finishes `B` then `A` and also lands on `null` (`null == null`).',
  ],
  approaches: [
    {
      name: 'Brute Force (Nested Loops)',
      tier: 'brute',
      time: 'O(M * N)',
      space: 'O(1)',
      intuition:
        'Pick one node `pA` from List A, and scan through every single node `pB` in List B checking whether `pA == pB`. The very first matching reference is the intersection node.',
      howItWorks: [
        'Start `pA` at `headA`.',
        'For each `pA`, reset `pB` back to `headB` and walk List B to the end.',
        'If `pA == pB` (same memory node!), return `pA` immediately.',
        'If `pA` finishes all nodes of List A without a match, return `null`.',
      ],
      whyItWorks:
        'Because we check every pair `(a, b)` in `A × B`, the earliest node of `A` that also belongs to `B` is guaranteed to be the exact merge point.',
      tradeoffs:
        'Zero extra memory and impossible to mess up, but repeats scanning List B `M` times — too slow when `M, N ≈ 30,000` (`~9 × 10^8` checks).',
      code: {
        pseudocode: `1. pA = headA
2. while pA != null:
3.   pB = headB
4.   while pB != null:
5.     if pA == pB:
6.       return pA
7.     pB = pB.next
8.   pA = pA.next
9. return null`,
        cpp: `ListNode* getIntersectionNode(ListNode* headA, ListNode* headB) {
    for (ListNode* pA = headA; pA != nullptr; pA = pA->next) {
        for (ListNode* pB = headB; pB != nullptr; pB = pB->next) {
            if (pA == pB) return pA;
        }
    }
    return nullptr;
}`,
        java: `public ListNode getIntersectionNode(ListNode headA, ListNode headB) {
    for (ListNode pA = headA; pA != null; pA = pA.next) {
        for (ListNode pB = headB; pB != null; pB = pB.next) {
            if (pA == pB) return pA;
        }
    }
    return null;
}`,
        python: `def getIntersectionNode(headA, headB):
    pA = headA
    while pA:
        pB = headB
        while pB:
            if pA is pB:
                return pA
            pB = pB.next
        pA = pA.next
    return None`,
        javascript: `function getIntersectionNode(headA, headB) {
  for (let pA = headA; pA !== null; pA = pA.next) {
    for (let pB = headB; pB !== null; pB = pB.next) {
      if (pA === pB) return pA;
    }
  }
  return null;
}`,
        go: `func getIntersectionNode(headA, headB *ListNode) *ListNode {
    for pA := headA; pA != nil; pA = pA.Next {
        for pB := headB; pB != nil; pB = pB.Next {
            if pA == pB {
                return pA
            }
        }
    }
    return nil
}`,
      },
      examples: [
        {
          label: 'Example 1: Y-Shaped Merge at C1(8)',
          inputText: 'A: A1(4)→A2(1)→C1(8)→C2(5), B: B1(5)→B2(6)→C1(8)→C2(5)',
          outputText: 'Node C1(8)',
          visualType: 'linkedlist',
          array: ['A1(4)', 'A2(1)', 'C1(8)', 'C2(5)', 'B1(5)', 'B2(6)'],
          steps: [
            {
              line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
              narration: 'Start `pA` at `A1(4)`. For every single node in A, we will scan all of List B (`B1 → B2 → C1 → C2`).',
              pointers: { pA: 0, pB: 4 },
              states: { 0: 'active', 4: 'active' },
              vars: { pA: 'A1(4)', pB: 'B1(5)', checks: 0 },
              auxTitle: 'Outer/Inner Scan',
              auxItems: ['Testing A1(4) against List B'],
            },
            {
              line: { pseudocode: 5, cpp: 4, java: 4, python: 6, javascript: 4, go: 4 },
              narration: 'Check `pA = A1(4)` vs `pB = B1(5)` → different nodes. Advance `pB` to `B2(6)`.',
              pointers: { pA: 0, pB: 5 },
              states: { 0: 'active', 4: 'visited', 5: 'active' },
              vars: { pA: 'A1(4)', pB: 'B2(6)', checks: 2 },
              auxTitle: 'Outer/Inner Scan',
              auxItems: ['A1 != B1', 'A1 != B2'],
            },
            {
              line: { pseudocode: 5, cpp: 4, java: 4, python: 6, javascript: 4, go: 4 },
              narration: '`pB` walks through `C1(8)` and `C2(5)` — neither equals `A1(4)`. Inner loop finishes with no match!',
              pointers: { pA: 0, pB: 3 },
              states: { 0: 'discard', 4: 'visited', 5: 'visited', 2: 'visited', 3: 'visited' },
              vars: { pA: 'A1(4)', pB: 'null', checks: 4 },
              auxTitle: 'Outer/Inner Scan',
              auxItems: ['4 checks wasted for A1(4)'],
            },
            {
              line: { pseudocode: 8, cpp: 2, java: 2, python: 9, javascript: 2, go: 2 },
              narration: 'Move `pA` to `A2(1)` and reset `pB` back to `B1(5)`. Scan all of List B again — still no match (4 more checks).',
              pointers: { pA: 1, pB: 4 },
              states: { 0: 'discard', 1: 'discard', 4: 'visited', 5: 'visited' },
              vars: { pA: 'A2(1)', pB: 'null', checks: 8 },
              auxTitle: 'Outer/Inner Scan',
              auxItems: ['Total checks so far: 8'],
            },
            {
              line: { pseudocode: 3, cpp: 3, java: 3, python: 4, javascript: 3, go: 3 },
              narration: 'Advance `pA` to `C1(8)` and reset `pB` to `B1(5)`. Compare `C1` vs `B1`, then `C1` vs `B2`.',
              pointers: { pA: 2, pB: 5 },
              states: { 0: 'discard', 1: 'discard', 2: 'active', 4: 'visited', 5: 'active' },
              vars: { pA: 'C1(8)', pB: 'B2(6)', checks: 10 },
              auxTitle: 'Outer/Inner Scan',
              auxItems: ['C1 != B1', 'C1 != B2'],
            },
            {
              line: { pseudocode: 6, cpp: 4, java: 4, python: 7, javascript: 4, go: 5 },
              narration: '`pB` steps onto `C1(8)`! `pA === pB` (exact same memory node!). Return `C1(8)` after 11 total checks.',
              pointers: { pA: 2, pB: 2 },
              states: { 0: 'discard', 1: 'discard', 2: 'match', 3: 'visited', 4: 'discard', 5: 'discard' },
              vars: { pA: 'C1(8)', pB: 'C1(8)', checks: 11, answer: 'C1(8)' },
              auxTitle: 'Match Found ✓',
              auxItems: ['Same node ref: C1(8)'],
            },
          ],
        },
      ],
    },
    {
      name: 'HashSet (Visited Nodes)',
      tier: 'better',
      time: 'O(M + N)',
      space: 'O(M)',
      intuition:
        'Trade a little memory for linear speed: record every node reference from List A in a HashSet, then walk List B once. The first node already inside the set is the intersection!',
      howItWorks: [
        'Create an empty `HashSet` called `seen`.',
        'Walk `headA` from start to end, inserting every node reference into `seen`.',
        'Walk `headB` from start to end; on each node check `seen.contains(node)`.',
        'First hit is guaranteed to be the merge node — otherwise return `null`.',
      ],
      whyItWorks:
        'Because `seen` stores exact object/memory references, checking membership takes `O(1)` average time and naturally distinguishes duplicate values sitting at different addresses.',
      tradeoffs:
        'Super clean and fast (`O(M + N)`), great second step in an interview. Only downside is `O(M)` extra memory for the HashSet.',
      code: {
        pseudocode: `1. seen = empty HashSet of nodes
2. curr = headA
3. while curr != null:
4.   seen.add(curr); curr = curr.next
5. curr = headB
6. while curr != null:
7.   if curr in seen: return curr
8.   curr = curr.next
9. return null`,
        cpp: `ListNode* getIntersectionNode(ListNode* headA, ListNode* headB) {
    unordered_set<ListNode*> seen;
    for (ListNode* curr = headA; curr != nullptr; curr = curr->next) {
        seen.insert(curr);
    }
    for (ListNode* curr = headB; curr != nullptr; curr = curr->next) {
        if (seen.count(curr)) return curr;
    }
    return nullptr;
}`,
        java: `public ListNode getIntersectionNode(ListNode headA, ListNode headB) {
    Set<ListNode> seen = new HashSet<>();
    for (ListNode curr = headA; curr != null; curr = curr.next) {
        seen.add(curr);
    }
    for (ListNode curr = headB; curr != null; curr = curr.next) {
        if (seen.contains(curr)) return curr;
    }
    return null;
}`,
        python: `def getIntersectionNode(headA, headB):
    seen = set()
    curr = headA
    while curr:
        seen.add(curr)
        curr = curr.next
    curr = headB
    while curr:
        if curr in seen:
            return curr
        curr = curr.next
    return None`,
        javascript: `function getIntersectionNode(headA, headB) {
  const seen = new Set();
  for (let curr = headA; curr !== null; curr = curr.next) {
    seen.add(curr);
  }
  for (let curr = headB; curr !== null; curr = curr.next) {
    if (seen.has(curr)) return curr;
  }
  return null;
}`,
        go: `func getIntersectionNode(headA, headB *ListNode) *ListNode {
    seen := make(map[*ListNode]bool)
    for curr := headA; curr != nil; curr = curr.Next {
        seen[curr] = true
    }
    for curr := headB; curr != nil; curr = curr.Next {
        if seen[curr] {
            return curr
        }
    }
    return nil
}`,
      },
      examples: [
        {
          label: 'Example 1: Store A, Probe B',
          inputText: 'A: A1(4)→A2(1)→C1(8)→C2(5), B: B1(5)→B2(6)→C1(8)→C2(5)',
          outputText: 'Node C1(8)',
          visualType: 'linkedlist',
          array: ['A1(4)', 'A2(1)', 'C1(8)', 'C2(5)', 'B1(5)', 'B2(6)'],
          steps: [
            {
              line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
              narration: 'Create an empty HashSet `seen` that stores **node pointers/references** (not integer values!).',
              pointers: { curr: 0 },
              states: { 0: 'active' },
              vars: { phase: 'Pass 1 (A)', curr: 'A1(4)' },
              auxTitle: 'HashSet (seen)',
              auxItems: [],
            },
            {
              line: { pseudocode: 4, cpp: 4, java: 4, python: 5, javascript: 4, go: 4 },
              narration: 'Walk List A and insert `A1(4)` and `A2(1)` into `seen`.',
              pointers: { curr: 1 },
              states: { 0: 'visited', 1: 'visited' },
              vars: { phase: 'Pass 1 (A)', size: 2 },
              auxTitle: 'HashSet (seen)',
              auxItems: ['A1(4)', 'A2(1)'],
            },
            {
              line: { pseudocode: 4, cpp: 4, java: 4, python: 5, javascript: 4, go: 4 },
              narration: 'Insert shared tail nodes `C1(8)` and `C2(5)` into `seen`. Pass 1 complete!',
              pointers: { curr: 3 },
              states: { 0: 'visited', 1: 'visited', 2: 'visited', 3: 'visited' },
              vars: { phase: 'Pass 1 done', size: 4 },
              auxTitle: 'HashSet (seen)',
              auxItems: ['A1(4)', 'A2(1)', 'C1(8)', 'C2(5)'],
            },
            {
              line: { pseudocode: 7, cpp: 7, java: 7, python: 9, javascript: 7, go: 7 },
              narration: 'Start Pass 2 at `B1(5)`. Is `B1` in `seen`? No! (Even though `C2` also has value 5, different memory node!)',
              pointers: { curr: 4 },
              states: { 0: 'visited', 1: 'visited', 2: 'visited', 3: 'visited', 4: 'active' },
              vars: { phase: 'Pass 2 (B)', curr: 'B1(5)', hit: 'No' },
              auxTitle: 'HashSet (seen)',
              auxItems: ['A1(4)', 'A2(1)', 'C1(8)', 'C2(5)'],
            },
            {
              line: { pseudocode: 8, cpp: 6, java: 6, python: 11, javascript: 6, go: 6 },
              narration: 'Check `B2(6)` — not in `seen`. Advance to `B2.next`, which is `C1(8)`.',
              pointers: { curr: 5 },
              states: { 0: 'visited', 1: 'visited', 2: 'visited', 3: 'visited', 4: 'discard', 5: 'active' },
              vars: { phase: 'Pass 2 (B)', curr: 'B2(6)', hit: 'No' },
              auxTitle: 'HashSet (seen)',
              auxItems: ['A1(4)', 'A2(1)', 'C1(8)', 'C2(5)'],
            },
            {
              line: { pseudocode: 7, cpp: 7, java: 7, python: 10, javascript: 7, go: 8 },
              narration: 'Check `C1(8)` — HIT! `seen.has(C1)` is `true`! Return `C1(8)` immediately in `O(M + N)` time.',
              pointers: { curr: 2 },
              states: { 0: 'discard', 1: 'discard', 2: 'match', 3: 'visited', 4: 'discard', 5: 'discard' },
              vars: { phase: 'Done', curr: 'C1(8)', hit: 'Yes ✓', answer: 'C1(8)' },
              auxTitle: 'HashSet (seen)',
              auxItems: ['A1(4)', 'A2(1)', 'C1(8) ✓', 'C2(5)'],
            },
          ],
        },
      ],
    },
    {
      name: 'Two Pointers — Switch Heads (Optimal)',
      tier: 'optimal',
      time: 'O(M + N)',
      space: 'O(1)',
      intuition:
        'Start `pA` at `headA` and `pB` at `headB`. Move both one step at a time. When a pointer hits `null`, jump it to the **other list’s head**. Both travel `lenA + lenB` steps and collide right at the intersection — or both hit `null` together!',
      howItWorks: [
        'Initialize `pA = headA`, `pB = headB`.',
        'Loop while `pA != pB`:',
        '  Move `pA = (pA == null) ? headB : pA.next`.',
        '  Move `pB = (pB == null) ? headA : pB.next`.',
        'When the loop exits, `pA` is either the exact intersection node OR `null` (if disjoint)!',
      ],
      whyItWorks:
        'Suppose A has unique prefix `a`, B has unique prefix `b`, and shared tail has length `c`. Before colliding: `pA` walks `a + c + b` and `pB` walks `b + c + a`. Those sums are identical! With no intersection (`c = 0`), both walk `a + b` and become `null` on the exact same iteration.',
      tradeoffs:
        'Best possible time (`O(M + N)`) and constant space (`O(1)`). Zero modifications to input lists. This is the exact solution senior interviewers hope to see.',
      code: {
        pseudocode: `1. pA = headA, pB = headB
2. while pA != pB:
3.   if pA == null: pA = headB
4.   else: pA = pA.next
5.   if pB == null: pB = headA
6.   else: pB = pB.next
7. return pA  // intersection node or null`,
        cpp: `ListNode* getIntersectionNode(ListNode* headA, ListNode* headB) {
    ListNode* pA = headA;
    ListNode* pB = headB;
    while (pA != pB) {
        pA = (pA == nullptr) ? headB : pA->next;
        pB = (pB == nullptr) ? headA : pB->next;
    }
    return pA;
}`,
        java: `public ListNode getIntersectionNode(ListNode headA, ListNode headB) {
    ListNode pA = headA;
    ListNode pB = headB;
    while (pA != pB) {
        pA = (pA == null) ? headB : pA.next;
        pB = (pB == null) ? headA : pB.next;
    }
    return pA;
}`,
        python: `def getIntersectionNode(headA, headB):
    pA, pB = headA, headB
    while pA is not pB:
        pA = headB if pA is None else pA.next
        pB = headA if pB is None else pB.next
    return pA`,
        javascript: `function getIntersectionNode(headA, headB) {
  let pA = headA;
  let pB = headB;
  while (pA !== pB) {
    pA = pA === null ? headB : pA.next;
    pB = pB === null ? headA : pB.next;
  }
  return pA;
}`,
        go: `func getIntersectionNode(headA, headB *ListNode) *ListNode {
    pA, pB := headA, headB
    for pA != pB {
        if pA == nil {
            pA = headB
        } else {
            pA = pA.Next
        }
        if pB == nil {
            pB = headA
        } else {
            pB = pB.Next
        }
    }
    return pA
}`,
      },
      examples: [
        {
          label: 'Example 1: Different Lengths (Meet at C1)',
          inputText: 'A: A1(4)→C1(8)→C2(5), B: B1(5)→B2(6)→B3(1)→C1(8)→C2(5)',
          outputText: 'Node C1(8)',
          visualType: 'linkedlist',
          array: ['A1(4)', 'C1(8)', 'C2(5)', 'B1(5)', 'B2(6)', 'B3(1)'],
          steps: [
            {
              line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
              narration: 'Place `pA = A1(4)` (short path, length 3) and `pB = B1(5)` (long path, length 5). Notice A is **2 nodes shorter** than B!',
              pointers: { pA: 0, pB: 3 },
              states: { 0: 'active', 3: 'active' },
              vars: { pA: 'A1(4)', pB: 'B1(5)', step: 0 },
              auxTitle: 'Path Traveled',
              auxItems: ['pA: A1', 'pB: B1'],
            },
            {
              line: { pseudocode: 4, cpp: 5, java: 5, python: 4, javascript: 5, go: 7 },
              narration: '`pA != pB`, advance both! `pA → C1(8)` and `pB → B2(6)`.',
              pointers: { pA: 1, pB: 4 },
              states: { 0: 'visited', 1: 'active', 3: 'visited', 4: 'active' },
              vars: { pA: 'C1(8)', pB: 'B2(6)', step: 1 },
              auxTitle: 'Path Traveled',
              auxItems: ['pA: A1→C1', 'pB: B1→B2'],
            },
            {
              line: { pseudocode: 4, cpp: 5, java: 5, python: 4, javascript: 5, go: 7 },
              narration: 'Advance both again: `pA → C2(5)` and `pB → B3(1)`.',
              pointers: { pA: 2, pB: 5 },
              states: { 0: 'visited', 1: 'visited', 2: 'active', 3: 'visited', 4: 'visited', 5: 'active' },
              vars: { pA: 'C2(5)', pB: 'B3(1)', step: 2 },
              auxTitle: 'Path Traveled',
              auxItems: ['pA: A1→C1→C2', 'pB: B1→B2→B3'],
            },
            {
              line: { pseudocode: 3, cpp: 5, java: 5, python: 4, javascript: 5, go: 4 },
              narration: '`pA` hits **`null`** (end of List A!), while `pB` steps onto `C1(8)`. Next step `pA` will jump to `headB`!',
              pointers: { pA: 'null', pB: 1 },
              states: { 1: 'active', 2: 'visited', 5: 'visited' },
              vars: { pA: 'null (switch!)', pB: 'C1(8)', step: 3 },
              auxTitle: 'Magic Moment',
              auxItems: ['pA reached end of A → switch to headB'],
            },
            {
              line: { pseudocode: 3, cpp: 5, java: 5, python: 4, javascript: 5, go: 5 },
              narration: '`pA` jumps to **`B1(5)`** (`headB`), and `pB` moves to `C2(5)`.',
              pointers: { pA: 3, pB: 2 },
              states: { 2: 'active', 3: 'active' },
              vars: { pA: 'B1(5)', pB: 'C2(5)', step: 4 },
              auxTitle: 'Switched Heads',
              auxItems: ['pA now on B', 'pB finishing A'],
            },
            {
              line: { pseudocode: 5, cpp: 6, java: 6, python: 5, javascript: 6, go: 9 },
              narration: '`pA → B2(6)`, and `pB` hits **`null`** (end of List B → switches to `headA` next!).',
              pointers: { pA: 4, pB: 'null' },
              states: { 2: 'visited', 3: 'visited', 4: 'active' },
              vars: { pA: 'B2(6)', pB: 'null (switch!)', step: 5 },
              auxTitle: 'Switched Heads',
              auxItems: ['pB reached end → switch to headA'],
            },
            {
              line: { pseudocode: 5, cpp: 6, java: 6, python: 5, javascript: 6, go: 10 },
              narration: '`pA → B3(1)` and `pB` jumps to **`A1(4)`** (`headA`). Both are NOW exactly **1 hop** away from `C1(8)`!!',
              pointers: { pA: 5, pB: 0 },
              states: { 0: 'active', 5: 'active' },
              vars: { pA: 'B3(1)', pB: 'A1(4)', step: 6 },
              auxTitle: 'Distance Synced!',
              auxItems: ['pA hops left: 1', 'pB hops left: 1'],
            },
            {
              line: { pseudocode: 7, cpp: 8, java: 8, python: 6, javascript: 8, go: 14 },
              narration: 'BOOM! Both step onto **`C1(8)`** at the exact same moment (`pA === pB`)! Both walked **7 steps** total. Return `C1(8)`!',
              pointers: { pA: 1, pB: 1 },
              states: { 0: 'discard', 1: 'match', 2: 'visited', 3: 'discard', 4: 'discard', 5: 'discard' },
              vars: { pA: 'C1(8)', pB: 'C1(8)', step: 7, answer: 'C1(8)' },
              auxTitle: 'Intersection Found ✓',
              auxItems: ['pA steps: 7', 'pB steps: 7'],
            },
          ],
        },
        {
          label: 'Example 2: No Intersection (Both → null)',
          inputText: 'A: A1(2)→A2(6), B: B1(1)→B2(5)→B3(4) (Disjoint)',
          outputText: 'null',
          visualType: 'linkedlist',
          array: ['A1(2)', 'A2(6)', 'B1(1)', 'B2(5)', 'B3(4)'],
          steps: [
            {
              line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
              narration: 'Start `pA = A1(2)` (length 2) and `pB = B1(1)` (length 3). These lists never share a node.',
              pointers: { pA: 0, pB: 2 },
              states: { 0: 'active', 2: 'active' },
              vars: { pA: 'A1(2)', pB: 'B1(1)', step: 0 },
              auxTitle: 'Disjoint Check',
              auxItems: ['Will both hit null together?'],
            },
            {
              line: { pseudocode: 4, cpp: 5, java: 5, python: 4, javascript: 5, go: 7 },
              narration: 'Step forward twice: `pA` finishes A (`null`), while `pB` is at `B3(4)`.',
              pointers: { pA: 'null', pB: 4 },
              states: { 0: 'visited', 1: 'visited', 2: 'visited', 3: 'visited', 4: 'active' },
              vars: { pA: 'null', pB: 'B3(4)', step: 2 },
              auxTitle: 'Pass 1',
              auxItems: ['pA switches to headB next'],
            },
            {
              line: { pseudocode: 3, cpp: 5, java: 5, python: 4, javascript: 5, go: 5 },
              narration: '`pA` jumps to `B1(1)`, and `pB` reaches `null` (switches to `headA` next).',
              pointers: { pA: 2, pB: 'null' },
              states: { 2: 'active', 4: 'visited' },
              vars: { pA: 'B1(1)', pB: 'null', step: 3 },
              auxTitle: 'Switching',
              auxItems: ['pA on B (3 nodes)', 'pB → A (2 nodes)'],
            },
            {
              line: { pseudocode: 5, cpp: 6, java: 6, python: 5, javascript: 6, go: 10 },
              narration: '`pA → B2(5)`, `pB → A1(2)`. Notice both have **2 steps left** before hitting `null`!',
              pointers: { pA: 3, pB: 0 },
              states: { 0: 'active', 3: 'active' },
              vars: { pA: 'B2(5)', pB: 'A1(2)', step: 4 },
              auxTitle: 'Synced!',
              auxItems: ['pA remaining: B3 → null', 'pB remaining: A2 → null'],
            },
            {
              line: { pseudocode: 4, cpp: 5, java: 5, python: 4, javascript: 5, go: 7 },
              narration: '`pA → B3(4)`, `pB → A2(6)`. Last nodes of both lists!',
              pointers: { pA: 4, pB: 1 },
              states: { 1: 'active', 4: 'active' },
              vars: { pA: 'B3(4)', pB: 'A2(6)', step: 5 },
              auxTitle: 'Final Nodes',
              auxItems: ['Next move for both is null!'],
            },
            {
              line: { pseudocode: 7, cpp: 8, java: 8, python: 6, javascript: 8, go: 14 },
              narration: 'Both become **`null`** on step 6 (`null === null`). Loop exits cleanly — ZERO infinite loop! Return `null`.',
              pointers: { pA: 'null', pB: 'null' },
              states: { 0: 'discard', 1: 'discard', 2: 'discard', 3: 'discard', 4: 'discard' },
              vars: { pA: 'null', pB: 'null', step: 6, answer: 'null' },
              auxTitle: 'Terminated Safely ✓',
              auxItems: ['lenA + lenB = 2 + 3 = 5 (+1 to null)'],
            },
          ],
        },
      ],
    },
  ],
};
