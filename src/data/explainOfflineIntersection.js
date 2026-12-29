/**
 * Complete built-in visual lesson for "Intersection of Two Linked Lists" (LeetCode 160).
 * Every example is generated deterministically by traceIntersectionLL() so every
 * pointer, variable, Y-shaped node, narration, and code line matches 100%.
 */

import { traceIntersectionLL } from '../utils/dsaTraceEngines.js';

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
        { ...traceIntersectionLL([4, 1], [5, 6], [8, 5], 0), label: 'Example 1: Y-Shaped Merge at C1(8)' },
        { ...traceIntersectionLL([2, 6], [1, 5], [], 0), label: 'Example 2: No Intersection (null)' },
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
        { ...traceIntersectionLL([4, 1], [5, 6], [8, 5], 1), label: 'Example 1: Store A, Probe B' },
        { ...traceIntersectionLL([2, 6], [1, 5], [], 1), label: 'Example 2: No Intersection (null)' },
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
        { ...traceIntersectionLL([4], [5, 6, 1], [8, 5], 2), label: 'Example 1: Different Lengths (Meet at C1)' },
        { ...traceIntersectionLL([2, 6], [1, 5, 4], [], 2), label: 'Example 2: No Intersection (Both → null)' },
        { ...traceIntersectionLL([1, 9], [3, 2], [4, 7], 2), label: 'Example 3: Equal Prefixes (Fast Meet)' },
      ],
    },
  ],
};
