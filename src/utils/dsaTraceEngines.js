/**
 * Deterministic, 100% mathematically accurate DSA dry-run trace engines.
 * Instead of asking an LLM to guess pointer indices and line numbers (which
 * causes desynced animations), these engines ACTUALLY EXECUTE each algorithm
 * step-by-step on ANY custom user input so every pointer, variable, narration,
 * and highlighted code line across all 6 languages matches 100%.
 */

export function parseIntList(raw, fallback = [], maxLen = 10) {
  const nums = String(raw || '')
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter((x) => x !== '' && !Number.isNaN(Number(x)))
    .map((x) => Math.trunc(Number(x)));
  if (nums.length === 0) return fallback;
  return nums.slice(0, maxLen);
}

export function buildYList(prefixA = [4, 1], prefixB = [5, 6, 1], shared = [8, 4, 5]) {
  const aNodes = prefixA.map((val, i) => ({ id: `A${i + 1}`, label: `A${i + 1}`, val, lane: 'A' }));
  const bNodes = prefixB.map((val, i) => ({ id: `B${i + 1}`, label: `B${i + 1}`, val, lane: 'B' }));
  const cNodes = shared.map((val, i) => ({ id: `C${i + 1}`, label: `C${i + 1}`, val, lane: 'C' }));
  return { aNodes, bNodes, cNodes };
}

function nextNodeIn(id, aNodes, bNodes, cNodes) {
  if (!id) return null;
  const ai = aNodes.findIndex((n) => n.id === id);
  if (ai !== -1) return ai + 1 < aNodes.length ? aNodes[ai + 1].id : cNodes[0]?.id || null;
  const bi = bNodes.findIndex((n) => n.id === id);
  if (bi !== -1) return bi + 1 < bNodes.length ? bNodes[bi + 1].id : cNodes[0]?.id || null;
  const ci = cNodes.findIndex((n) => n.id === id);
  if (ci !== -1) return ci + 1 < cNodes.length ? cNodes[ci + 1].id : null;
  return null;
}

function nodeText(id, allMap) {
  if (!id) return 'null';
  const n = allMap.get(id);
  return n ? `${n.label}(${n.val})` : String(id);
}

export function traceIntersectionLL(prefixA = [4, 1], prefixB = [5, 6, 1], shared = [8, 4, 5], approachIdx = 2) {
  const { aNodes, bNodes, cNodes } = buildYList(prefixA, prefixB, shared);
  const allNodes = [...aNodes, ...bNodes, ...cNodes];
  const allMap = new Map(allNodes.map((n) => [n.id, n]));
  const headA = aNodes[0]?.id || cNodes[0]?.id || null;
  const headB = bNodes[0]?.id || cNodes[0]?.id || null;

  const listAStr = [...aNodes, ...cNodes].map((n) => `${n.label}(${n.val})`).join('→') || 'null';
  const listBStr = [...bNodes, ...cNodes].map((n) => `${n.label}(${n.val})`).join('→') || 'null';
  const expectedOut = cNodes[0] ? `${cNodes[0].label}(${cNodes[0].val})` : 'null';

  const makeYState = (extra) => ({
    aNodes,
    bNodes,
    cNodes,
    pA: null,
    pB: null,
    pAPass: '',
    pBPass: '',
    stepsA: 0,
    stepsB: 0,
    jumpEvent: '',
    foundNodeId: null,
    seenIds: [],
    discardIds: [],
    activeIds: [],
    ...extra,
  });

  const steps = [];

  // Approach 0: Brute Force (Nested Loops)
  if (approachIdx === 0) {
    let checks = 0;
    let pA = headA;
    const discardIds = [];
    steps.push({
      line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
      actionTitle: 'Initialize pA at headA',
      narration: `Start outer pointer pA at ${nodeText(pA, allMap)}. For every node in List A, we will scan all of List B looking for the exact same node reference.`,
      vars: { pA: nodeText(pA, allMap), pB: '-', checks: 0 },
      auxTitle: 'Comparisons',
      auxItems: ['0 checks so far'],
      yState: makeYState({ pA, activeIds: pA ? [pA] : [] }),
    });

    let found = null;
    while (pA && steps.length < 40) {
      let pB = headB;
      steps.push({
        line: { pseudocode: 3, cpp: 3, java: 3, python: 4, javascript: 3, go: 3 },
        actionTitle: `Reset pB to headB (testing ${nodeText(pA, allMap)})`,
        narration: `Fix pA = ${nodeText(pA, allMap)} and start inner scan pB from headB = ${nodeText(pB, allMap)}.`,
        vars: { pA: nodeText(pA, allMap), pB: nodeText(pB, allMap), checks },
        auxTitle: 'Current Pair',
        auxItems: [`Testing ${nodeText(pA, allMap)} against List B`],
        yState: makeYState({ pA, pB, discardIds: [...discardIds], activeIds: [pA, pB].filter(Boolean) }),
      });

      while (pB && steps.length < 40) {
        checks += 1;
        if (pA === pB) {
          found = pA;
          steps.push({
            line: { pseudocode: 6, cpp: 4, java: 4, python: 7, javascript: 4, go: 5 },
            actionTitle: `Match Found: ${nodeText(pA, allMap)}!`,
            narration: `pA and pB point to the EXACT SAME memory node ${nodeText(pA, allMap)}! Return ${nodeText(pA, allMap)} after ${checks} checks.`,
            vars: { pA: nodeText(pA, allMap), pB: nodeText(pB, allMap), checks, answer: nodeText(pA, allMap) },
            auxTitle: 'Result ✓',
            auxItems: [`Matched ${nodeText(pA, allMap)}`, `Total checks: ${checks}`],
            yState: makeYState({ pA, pB, foundNodeId: found, discardIds: [...discardIds] }),
          });
          break;
        }
        steps.push({
          line: { pseudocode: 5, cpp: 4, java: 4, python: 6, javascript: 4, go: 4 },
          actionTitle: `Compare ${nodeText(pA, allMap)} ≠ ${nodeText(pB, allMap)}`,
          narration: `Different node references (${nodeText(pA, allMap)} vs ${nodeText(pB, allMap)}). Advance pB to ${nodeText(nextNodeIn(pB, aNodes, bNodes, cNodes), allMap)}.`,
          vars: { pA: nodeText(pA, allMap), pB: nodeText(pB, allMap), checks },
          auxTitle: 'Check Result',
          auxItems: [`${nodeText(pA, allMap)} ≠ ${nodeText(pB, allMap)}`],
          yState: makeYState({ pA, pB, discardIds: [...discardIds], activeIds: [pA, pB] }),
        });
        pB = nextNodeIn(pB, aNodes, bNodes, cNodes);
      }
      if (found) break;
      discardIds.push(pA);
      pA = nextNodeIn(pA, aNodes, bNodes, cNodes);
    }

    if (!found) {
      steps.push({
        line: { pseudocode: 9, cpp: 7, java: 7, python: 10, javascript: 7, go: 9 },
        actionTitle: 'No Intersection — Return null',
        narration: `Finished checking every node in List A against List B (${checks} total checks). No shared node exists, so return null.`,
        vars: { pA: 'null', pB: 'null', checks, answer: 'null' },
        auxTitle: 'Result',
        auxItems: [`Total checks: ${checks}`, 'Disjoint lists'],
        yState: makeYState({ discardIds: allNodes.map((n) => n.id) }),
      });
    }

    return {
      label: `Custom: ${prefixA.length}A / ${prefixB.length}B / ${shared.length} shared`,
      inputText: `A: ${listAStr} | B: ${listBStr}`,
      outputText: expectedOut,
      visualType: 'y-linkedlist',
      array: [],
      steps,
    };
  }

  // Approach 1: HashSet (Visited Nodes)
  if (approachIdx === 1) {
    const seen = new Set();
    let curr = headA;
    steps.push({
      line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
      actionTitle: 'Create empty HashSet',
      narration: `Pass 1: walk List A starting at ${nodeText(curr, allMap)} and save every node REFERENCE (not just its number!) inside seen.`,
      vars: { phase: 'Pass 1 (A)', curr: nodeText(curr, allMap), setSize: 0 },
      auxTitle: 'HashSet (seen)',
      auxItems: [],
      yState: makeYState({ pA: curr, pAPass: 'Pass 1: Saving A', activeIds: curr ? [curr] : [] }),
    });

    while (curr && steps.length < 30) {
      seen.add(curr);
      const next = nextNodeIn(curr, aNodes, bNodes, cNodes);
      steps.push({
        line: { pseudocode: 4, cpp: 4, java: 4, python: 5, javascript: 4, go: 4 },
        actionTitle: `Save ${nodeText(curr, allMap)} in HashSet`,
        narration: `Added node reference ${nodeText(curr, allMap)} to seen (size = ${seen.size}). Next move to ${nodeText(next, allMap)}.`,
        vars: { phase: 'Pass 1 (A)', curr: nodeText(curr, allMap), setSize: seen.size },
        auxTitle: 'HashSet (seen)',
        auxItems: [...seen].map((id) => nodeText(id, allMap)),
        yState: makeYState({ pA: curr, pAPass: 'Pass 1: Saving A', seenIds: [...seen], activeIds: [curr] }),
      });
      curr = next;
    }

    curr = headB;
    let found = null;
    while (curr && steps.length < 40) {
      if (seen.has(curr)) {
        found = curr;
        steps.push({
          line: { pseudocode: 7, cpp: 7, java: 7, python: 10, javascript: 7, go: 8 },
          actionTitle: `HIT! ${nodeText(curr, allMap)} is in HashSet!`,
          narration: `Checking ${nodeText(curr, allMap)} in seen → TRUE! This is the exact first shared node. Return ${nodeText(curr, allMap)} immediately!`,
          vars: { phase: 'Done', curr: nodeText(curr, allMap), hit: 'Yes ✓', answer: nodeText(curr, allMap) },
          auxTitle: 'HashSet (seen)',
          auxItems: [...seen].map((id) => (id === curr ? `${nodeText(id, allMap)} ✓` : nodeText(id, allMap))),
          yState: makeYState({ pB: curr, pBPass: 'Pass 2: Hit!', seenIds: [...seen], foundNodeId: found }),
        });
        break;
      }
      steps.push({
        line: { pseudocode: 7, cpp: 7, java: 7, python: 9, javascript: 7, go: 7 },
        actionTitle: `Probe ${nodeText(curr, allMap)} — Not in seen`,
        narration: `Pass 2: is node reference ${nodeText(curr, allMap)} inside seen? No! Move pB to ${nodeText(nextNodeIn(curr, aNodes, bNodes, cNodes), allMap)}.`,
        vars: { phase: 'Pass 2 (B)', curr: nodeText(curr, allMap), hit: 'No', setSize: seen.size },
        auxTitle: 'HashSet (seen)',
        auxItems: [...seen].map((id) => nodeText(id, allMap)),
        yState: makeYState({ pB: curr, pBPass: 'Pass 2: Probing B', seenIds: [...seen], activeIds: [curr] }),
      });
      curr = nextNodeIn(curr, aNodes, bNodes, cNodes);
    }

    if (!found) {
      steps.push({
        line: { pseudocode: 9, cpp: 9, java: 9, python: 12, javascript: 9, go: 11 },
        actionTitle: 'No Match — Return null',
        narration: `Reached the end of List B without finding any node inside seen. The lists never intersect, so return null.`,
        vars: { phase: 'Done', curr: 'null', hit: 'No', answer: 'null' },
        auxTitle: 'HashSet (seen)',
        auxItems: [...seen].map((id) => nodeText(id, allMap)),
        yState: makeYState({ pB: null, pBPass: 'End of B', seenIds: [...seen] }),
      });
    }

    return {
      label: `Custom: ${prefixA.length}A / ${prefixB.length}B / ${shared.length} shared`,
      inputText: `A: ${listAStr} | B: ${listBStr}`,
      outputText: expectedOut,
      visualType: 'y-linkedlist',
      array: [],
      steps,
    };
  }

  // Approach 2 (Default Optimal): Two Pointers — Switch Heads
  let pA = headA;
  let pB = headB;
  let passA = 1;
  let passB = 1;
  let stepsA = 0;
  let stepsB = 0;

  steps.push({
    line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
    actionTitle: 'Place pA at headA & pB at headB',
    narration: `Start pA = ${nodeText(pA, allMap)} (List A length ${aNodes.length + cNodes.length}) and pB = ${nodeText(pB, allMap)} (List B length ${bNodes.length + cNodes.length}). When either hits null, it jumps to the other list's head!`,
    vars: { pA: nodeText(pA, allMap), pB: nodeText(pB, allMap), stepsA: 0, stepsB: 0 },
    auxTitle: 'Pointer Tracks',
    auxItems: [`pA: Pass 1 (A)`, `pB: Pass 1 (B)`],
    yState: makeYState({ pA, pB, pAPass: 'Pass 1 (A)', pBPass: 'Pass 1 (B)', stepsA, stepsB, activeIds: [pA, pB].filter(Boolean) }),
  });

  const maxIter = Math.min((aNodes.length + bNodes.length + cNodes.length + 4) * 2, 30);
  for (let iter = 0; iter < maxIter; iter += 1) {
    if (pA === pB) {
      if (pA === null) {
        steps.push({
          line: { pseudocode: 7, cpp: 8, java: 8, python: 6, javascript: 8, go: 15 },
          actionTitle: 'Both Hit null Together! Return null',
          narration: `pA === pB === null after ${stepsA} steps each! Because both walked (lenA + lenB), they terminate cleanly at null — no infinite loop!`,
          vars: { pA: 'null', pB: 'null', stepsA, stepsB, answer: 'null' },
          auxTitle: 'Terminated Safely ✓',
          auxItems: [`pA walked ${stepsA} steps`, `pB walked ${stepsB} steps`, 'null === null → exit'],
          yState: makeYState({ pA: null, pB: null, pAPass: 'Done (null)', pBPass: 'Done (null)', stepsA, stepsB, jumpEvent: 'BOTH hit null → return null' }),
        });
      } else {
        steps.push({
          line: { pseudocode: 7, cpp: 8, java: 8, python: 6, javascript: 8, go: 15 },
          actionTitle: `Meet at ${nodeText(pA, allMap)}!`,
          narration: `BOOM! pA === pB at node ${nodeText(pA, allMap)} after BOTH walked exactly ${stepsA} steps! Return ${nodeText(pA, allMap)}.`,
          vars: { pA: nodeText(pA, allMap), pB: nodeText(pB, allMap), stepsA, stepsB, answer: nodeText(pA, allMap) },
          auxTitle: 'Intersection Found ✓',
          auxItems: [`pA steps: ${stepsA}`, `pB steps: ${stepsB}`, `Both met at ${nodeText(pA, allMap)}`],
          yState: makeYState({ pA, pB, pAPass: 'Matched!', pBPass: 'Matched!', stepsA, stepsB, foundNodeId: pA, jumpEvent: `MATCH at ${nodeText(pA, allMap)}!` }),
        });
      }
      break;
    }

    const oldA = pA;
    const oldB = pB;
    const jumps = [];
    if (pA === null) {
      pA = headB;
      passA = 2;
      jumps.push(`pA jumped from null → headB (${nodeText(pA, allMap)})`);
    } else {
      pA = nextNodeIn(pA, aNodes, bNodes, cNodes);
    }
    if (pB === null) {
      pB = headA;
      passB = 2;
      jumps.push(`pB jumped from null → headA (${nodeText(pB, allMap)})`);
    } else {
      pB = nextNodeIn(pB, aNodes, bNodes, cNodes);
    }
    stepsA += 1;
    stepsB += 1;

    const line =
      oldA === null
        ? { pseudocode: 3, cpp: 5, java: 5, python: 4, javascript: 5, go: 5 }
        : oldB === null
          ? { pseudocode: 5, cpp: 6, java: 6, python: 5, javascript: 6, go: 10 }
          : { pseudocode: 4, cpp: 5, java: 5, python: 4, javascript: 5, go: 7 };

    const title = jumps.length
      ? jumps.length === 2
        ? 'Both pointers switched heads!'
        : oldA === null
          ? 'pA jumped to headB!'
          : 'pB jumped to headA!'
      : pA === null || pB === null
        ? `Step ${stepsA}: ${pA === null ? 'pA' : 'pB'} reached null`
        : `Step ${stepsA}: Move both pointers forward`;

    const narr = jumps.length
      ? `${jumps.join(' and ')}. Now pA = ${nodeText(pA, allMap)} and pB = ${nodeText(pB, allMap)}.`
      : `pA moved ${nodeText(oldA, allMap)} → ${nodeText(pA, allMap)} and pB moved ${nodeText(oldB, allMap)} → ${nodeText(pB, allMap)}. ${pA === pB ? 'They just collided!' : 'Still different — keep walking!'}`;

    steps.push({
      line,
      actionTitle: title,
      narration: narr,
      vars: { pA: nodeText(pA, allMap), pB: nodeText(pB, allMap), stepsA, stepsB },
      auxTitle: 'Pointer Tracks',
      auxItems: [
        `pA: Pass ${passA} (${passA === 1 ? 'A' : 'B'})`,
        `pB: Pass ${passB} (${passB === 1 ? 'B' : 'A'})`,
      ],
      yState: makeYState({
        pA,
        pB,
        pAPass: `Pass ${passA} (${passA === 1 ? 'A' : 'B'})`,
        pBPass: `Pass ${passB} (${passB === 1 ? 'B' : 'A'})`,
        stepsA,
        stepsB,
        jumpEvent: jumps.join(' · '),
        activeIds: [pA, pB].filter(Boolean),
      }),
    });
  }

  return {
    label: `Custom: ${prefixA.length}A / ${prefixB.length}B / ${shared.length} shared`,
    inputText: `A: ${listAStr} | B: ${listBStr}`,
    outputText: expectedOut,
    visualType: 'y-linkedlist',
    array: [],
    steps,
  };
}

export function traceTwoSum(nums = [2, 11, 7, 15], target = 9, approachIdx = 2) {
  const steps = [];
  if (approachIdx === 0) {
    let found = null;
    for (let i = 0; i < nums.length; i += 1) {
      for (let j = i + 1; j < nums.length; j += 1) {
        const sum = nums[i] + nums[j];
        if (sum === target) {
          found = [i, j];
          steps.push({
            line: { pseudocode: 4, cpp: 4, java: 4, python: 6, javascript: 4, go: 5 },
            actionTitle: `Match Found: [${i}, ${j}]!`,
            narration: `nums[${i}] (${nums[i]}) + nums[${j}] (${nums[j]}) = ${sum} === target (${target})! Return [${i}, ${j}].`,
            pointers: { i, j },
            states: { [i]: 'match', [j]: 'match' },
            vars: { i, j, sum, target, answer: `[${i}, ${j}]` },
            auxTitle: 'Match ✓',
            auxItems: [`${nums[i]} + ${nums[j]} = ${target}`],
          });
          break;
        }
        steps.push({
          line: { pseudocode: 3, cpp: 4, java: 4, python: 5, javascript: 4, go: 4 },
          actionTitle: `Check pair (${i}, ${j}): ${sum} ≠ ${target}`,
          narration: `Try nums[${i}] (${nums[i]}) + nums[${j}] (${nums[j]}) = ${sum}. Not equal to ${target}, so move j forward.`,
          pointers: { i, j },
          states: { [i]: 'active', [j]: 'active' },
          vars: { i, j, sum, target },
          auxTitle: 'Pair Check',
          auxItems: [`${nums[i]} + ${nums[j]} = ${sum} ≠ ${target}`],
        });
      }
      if (found) break;
    }
    if (!found) {
      steps.push({
        line: { pseudocode: 5, cpp: 7, java: 7, python: 7, javascript: 7, go: 9 },
        actionTitle: 'No pair sums to target',
        narration: `Checked every pair (i, j) — none added up to ${target}. Return [].`,
        pointers: {},
        states: Object.fromEntries(nums.map((_, i) => [i, 'discard'])),
        vars: { target, answer: '[]' },
        auxTitle: 'Result',
        auxItems: ['No valid pair'],
      });
    }
    return {
      label: `Custom: target ${target}`,
      inputText: `nums = [${nums.join(', ')}], target = ${target}`,
      outputText: found ? `[${found.join(', ')}]` : '[]',
      visualType: 'array',
      array: nums,
      steps,
    };
  }

  // Optimal HashMap (approachIdx 2 or 1 fallback)
  const seen = new Map();
  steps.push({
    line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
    actionTitle: 'Start with empty HashMap',
    narration: `Create an empty map "seen" to remember every number we pass and its index. Target = ${target}.`,
    pointers: {},
    states: {},
    vars: { target, i: '-', need: '-' },
    auxTitle: 'HashMap (seen)',
    auxItems: [],
  });

  let found = null;
  for (let i = 0; i < nums.length; i += 1) {
    const val = nums[i];
    const need = target - val;
    const prevStates = Object.fromEntries([...seen.values()].map((idx) => [idx, 'visited']));
    steps.push({
      line: { pseudocode: 3, cpp: 4, java: 4, python: 4, javascript: 4, go: 4 },
      actionTitle: `Index ${i}: need ${need}`,
      narration: `At i = ${i}, nums[${i}] = ${val}. What partner do we need? ${target} − ${val} = ${need}. Check if ${need} is already in seen.`,
      pointers: { i },
      states: { ...prevStates, [i]: 'active' },
      vars: { target, i, 'nums[i]': val, need },
      auxTitle: 'HashMap (seen)',
      auxItems: [...seen.entries()].map(([k, v]) => `${k} → idx ${v}`),
    });

    if (seen.has(need)) {
      const j = seen.get(need);
      found = [j, i];
      steps.push({
        line: { pseudocode: 5, cpp: 6, java: 6, python: 6, javascript: 6, go: 6 },
        actionTitle: `BOOM! Found ${need} at index ${j}`,
        narration: `${need} IS in seen at index ${j}! nums[${j}] + nums[${i}] = ${need} + ${val} = ${target}. Return [${j}, ${i}] immediately!`,
        pointers: { match: j, i },
        states: { ...prevStates, [j]: 'match', [i]: 'match' },
        vars: { target, i, need, answer: `[${j}, ${i}]` },
        auxTitle: 'HashMap (seen)',
        auxItems: [...seen.entries()].map(([k, v]) => (k === need ? `${k} → idx ${v} ✓` : `${k} → idx ${v}`)),
      });
      break;
    }

    seen.set(val, i);
    steps.push({
      line: { pseudocode: 6, cpp: 8, java: 8, python: 7, javascript: 8, go: 8 },
      actionTitle: `Store ${val} → idx ${i}`,
      narration: `${need} is NOT in seen yet. Save ${val} → idx ${i} so future elements can match with it in O(1) time.`,
      pointers: { i },
      states: { ...prevStates, [i]: 'visited' },
      vars: { target, i, need, found: 'No' },
      auxTitle: 'HashMap (seen)',
      auxItems: [...seen.entries()].map(([k, v]) => `${k} → idx ${v}`),
    });
  }

  if (!found) {
    steps.push({
      line: { pseudocode: 7, cpp: 10, java: 10, python: 8, javascript: 10, go: 10 },
      actionTitle: 'No pair found — Return []',
      narration: `Finished scanning all ${nums.length} numbers without finding a complement summing to ${target}.`,
      pointers: {},
      states: Object.fromEntries(nums.map((_, i) => [i, 'discard'])),
      vars: { target, answer: '[]' },
      auxTitle: 'HashMap (seen)',
      auxItems: [...seen.entries()].map(([k, v]) => `${k} → idx ${v}`),
    });
  }

  return {
    label: `Custom: target ${target}`,
    inputText: `nums = [${nums.join(', ')}], target = ${target}`,
    outputText: found ? `[${found.join(', ')}]` : '[]',
    visualType: 'array',
    array: nums,
    steps,
  };
}

export function traceKadane(nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4], approachIdx = 2) {
  const steps = [];
  if (approachIdx === 0) {
    let best = nums[0];
    let bestRange = [0, 0];
    for (let i = 0; i < nums.length; i += 1) {
      let sum = 0;
      for (let j = i; j < nums.length; j += 1) {
        sum += nums[j];
        const improved = sum > best;
        if (improved) {
          best = sum;
          bestRange = [i, j];
        }
        const states = {};
        for (let k = i; k <= j; k += 1) states[k] = improved ? 'match' : 'active';
        if (steps.length < 32) {
          steps.push({
            line: { pseudocode: improved ? 6 : 5, cpp: improved ? 7 : 6, java: improved ? 7 : 6, python: improved ? 7 : 6, javascript: improved ? 7 : 6, go: improved ? 7 : 6 },
            actionTitle: improved ? `New Best: ${best} [${i}..${j}]` : `Sum [${i}..${j}] = ${sum}`,
            narration: improved
              ? `Subarray [${nums.slice(i, j + 1).join(', ')}] sums to ${sum}, beating old best! Update best = ${best}.`
              : `Subarray [${nums.slice(i, j + 1).join(', ')}] sums to ${sum} (best stays ${best}).`,
            pointers: { i, j },
            states,
            vars: { i, j, sum, best },
            auxTitle: 'Best Range',
            auxItems: [`[${nums.slice(bestRange[0], bestRange[1] + 1).join(', ')}] = ${best}`],
          });
        }
      }
    }
    return {
      label: `Custom (${nums.length} nums)`,
      inputText: `nums = [${nums.join(', ')}]`,
      outputText: `${best}`,
      visualType: 'array',
      array: nums,
      steps,
    };
  }

  let curr = nums[0];
  let best = nums[0];
  let currStart = 0;
  let bestStart = 0;
  let bestEnd = 0;

  steps.push({
    line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
    actionTitle: `Init curr = ${curr}, best = ${best}`,
    narration: `Start at index 0: curr = ${curr} and best = ${best}. (Never initialize to 0 in case all numbers are negative!)`,
    pointers: { i: 0 },
    states: { 0: 'match' },
    vars: { i: 0, curr, best },
    auxTitle: 'Best Window',
    auxItems: [`[${nums[0]}] = ${best}`],
  });

  for (let i = 1; i < nums.length; i += 1) {
    const val = nums[i];
    const extended = curr + val;
    const restart = val > extended;
    curr = restart ? val : extended;
    if (restart) currStart = i;
    const improved = curr > best;
    if (improved) {
      best = curr;
      bestStart = currStart;
      bestEnd = i;
    }
    const states = {};
    for (let k = currStart; k <= i; k += 1) states[k] = improved ? 'match' : 'active';
    steps.push({
      line: { pseudocode: improved ? 4 : 3, cpp: improved ? 5 : 4, java: improved ? 5 : 4, python: improved ? 5 : 4, javascript: improved ? 5 : 4, go: improved ? 5 : 4 },
      actionTitle: restart ? `Restart fresh at ${val}` : `Extend streak → ${curr}`,
      narration: restart
        ? `At i = ${i} (${val}): starting fresh (${val}) beats extending (${extended}). curr = ${curr}. ${improved ? `New best = ${best}!` : `best stays ${best}.`}`
        : `At i = ${i} (${val}): extending (${extended}) beats restarting (${val}). curr = ${curr}. ${improved ? `New best = ${best}!` : `best stays ${best}.`}`,
      pointers: { i },
      states,
      vars: { i, 'nums[i]': val, curr, best, choice: restart ? 'restart' : 'extend' },
      auxTitle: 'Best Window',
      auxItems: [`[${nums.slice(bestStart, bestEnd + 1).join(', ')}] = ${best}`],
    });
  }

  return {
    label: `Custom (${nums.length} nums)`,
    inputText: `nums = [${nums.join(', ')}]`,
    outputText: `${best} ([${nums.slice(bestStart, bestEnd + 1).join(', ')}])`,
    visualType: 'array',
    array: nums,
    steps,
  };
}

export function traceBinarySearch(rawNums = [-5, 0, 3, 7, 12, 18, 25], target = 12) {
  const nums = [...rawNums].sort((a, b) => a - b);
  const steps = [];
  let lo = 0;
  let hi = nums.length - 1;

  steps.push({
    line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
    actionTitle: `Search range [${lo}..${hi}]`,
    narration: `Array is sorted ascending. Set lo = 0 and hi = ${hi}. Target = ${target}.`,
    pointers: { lo, hi },
    states: {},
    vars: { lo, hi, mid: '-', target },
    auxTitle: 'Remaining Size',
    auxItems: [`${hi - lo + 1} elements`],
  });

  let found = -1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const states = {};
    for (let k = 0; k < nums.length; k += 1) {
      if (k < lo || k > hi) states[k] = 'discard';
    }
    states[mid] = nums[mid] === target ? 'match' : 'active';

    if (nums[mid] === target) {
      found = mid;
      steps.push({
        line: { pseudocode: 4, cpp: 5, java: 5, python: 6, javascript: 5, go: 5 },
        actionTitle: `Found ${target} at index ${mid}!`,
        narration: `mid = ${mid}, nums[${mid}] = ${nums[mid]} === target (${target})! Return ${mid} immediately.`,
        pointers: { lo, mid, hi },
        states,
        vars: { lo, mid, hi, 'nums[mid]': nums[mid], answer: mid },
        auxTitle: 'Result ✓',
        auxItems: [`Found in ${steps.length} probe(s)`],
      });
      break;
    }

    if (nums[mid] < target) {
      steps.push({
        line: { pseudocode: 5, cpp: 6, java: 6, python: 8, javascript: 6, go: 6 },
        actionTitle: `${nums[mid]} < ${target} → discard LEFT half`,
        narration: `mid = ${mid} holds ${nums[mid]}, which is SMALLER than ${target}. Everything in [${lo}..${mid}] is too small, so move lo = ${mid + 1}!`,
        pointers: { lo, mid, hi },
        states,
        vars: { lo, mid, hi, 'nums[mid]': nums[mid], move: `lo → ${mid + 1}` },
        auxTitle: 'Pruned',
        auxItems: [`Discarded [${lo}..${mid}]`],
      });
      lo = mid + 1;
    } else {
      steps.push({
        line: { pseudocode: 6, cpp: 7, java: 7, python: 10, javascript: 7, go: 6 },
        actionTitle: `${nums[mid]} > ${target} → discard RIGHT half`,
        narration: `mid = ${mid} holds ${nums[mid]}, which is BIGGER than ${target}. Everything in [${mid}..${hi}] is too big, so move hi = ${mid - 1}!`,
        pointers: { lo, mid, hi },
        states,
        vars: { lo, mid, hi, 'nums[mid]': nums[mid], move: `hi → ${mid - 1}` },
        auxTitle: 'Pruned',
        auxItems: [`Discarded [${mid}..${hi}]`],
      });
      hi = mid - 1;
    }
  }

  if (found === -1) {
    steps.push({
      line: { pseudocode: 7, cpp: 9, java: 9, python: 11, javascript: 9, go: 8 },
      actionTitle: 'Not Found — Return -1',
      narration: `lo (${lo}) crossed hi (${hi}). Search space is empty, so ${target} is not in the array. Return -1.`,
      pointers: {},
      states: Object.fromEntries(nums.map((_, i) => [i, 'discard'])),
      vars: { lo, hi, answer: -1 },
      auxTitle: 'Result',
      auxItems: [`${target} not found`],
    });
  }

  return {
    label: `Custom: find ${target}`,
    inputText: `nums = [${nums.join(', ')}], target = ${target}`,
    outputText: `${found}`,
    visualType: 'array',
    array: nums,
    steps,
  };
}

export function traceValidParentheses(str = '{[()]}') {
  const clean = String(str || '').replace(/[^()[\]{}]/g, '').slice(0, 12) || '{[()]}';
  const chars = [...clean];
  const mp = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  const steps = [];

  steps.push({
    line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
    actionTitle: 'Initialize empty Stack',
    narration: `Create an empty stack. Every opener gets pushed; every closer must match the TOP of the stack!`,
    pointers: {},
    states: {},
    vars: { i: '-', ch: '-', stackSize: 0 },
    auxTitle: 'Stack (bottom → top)',
    auxItems: [],
  });

  let ok = true;
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const prevStates = Object.fromEntries(Array.from({ length: i }, (_, k) => [k, 'visited']));
    if (!(ch in mp)) {
      stack.push(ch);
      steps.push({
        line: { pseudocode: 3, cpp: 5, java: 5, python: 6, javascript: 5, go: 6 },
        actionTitle: `Push opener '${ch}'`,
        narration: `i = ${i}: '${ch}' is an opening bracket — push it onto the stack so we expect its partner later.`,
        pointers: { i },
        states: { ...prevStates, [i]: 'active' },
        vars: { i, ch, action: 'push', stackSize: stack.length },
        auxTitle: 'Stack (bottom → top)',
        auxItems: [...stack],
      });
    } else {
      const top = stack[stack.length - 1];
      if (!stack.length || top !== mp[ch]) {
        ok = false;
        steps.push({
          line: { pseudocode: 6, cpp: 7, java: 6, python: 8, javascript: 6, go: 8 },
          actionTitle: `Mismatch on '${ch}' → FALSE`,
          narration: !stack.length
            ? `i = ${i}: saw closer '${ch}', but the stack is EMPTY! No opener to match — return false.`
            : `i = ${i}: closer '${ch}' needs '${mp[ch]}', but stack top is '${top}'! Return false.`,
          pointers: { i },
          states: { ...prevStates, [i]: 'discard' },
          vars: { i, ch, expected: mp[ch], top: top || 'empty', answer: 'false' },
          auxTitle: 'Stack (Mismatch ✗)',
          auxItems: [...stack],
        });
        break;
      }
      stack.pop();
      steps.push({
        line: { pseudocode: 5, cpp: 8, java: 6, python: 7, javascript: 6, go: 9 },
        actionTitle: `Matched '${top}' + '${ch}' → Pop!`,
        narration: `i = ${i}: closer '${ch}' matches stack top '${top}'! Pop '${top}' off the stack.`,
        pointers: { i },
        states: { ...prevStates, [i]: 'match' },
        vars: { i, ch, popped: top, stackSize: stack.length },
        auxTitle: 'Stack (bottom → top)',
        auxItems: [...stack],
      });
    }
  }

  if (ok) {
    const finalOk = stack.length === 0;
    steps.push({
      line: { pseudocode: 7, cpp: 11, java: 8, python: 9, javascript: 8, go: 11 },
      actionTitle: finalOk ? 'Stack Empty → VALID (true)!' : `Unclosed brackets left → FALSE`,
      narration: finalOk
        ? `Every single bracket matched and the stack is empty! Return true.`
        : `Reached the end, but ${stack.length} unclosed opener(s) remain on the stack (${stack.join(' ')}). Return false!`,
      pointers: {},
      states: Object.fromEntries(chars.map((_, k) => [k, finalOk ? 'match' : 'discard'])),
      vars: { stackSize: stack.length, answer: String(finalOk) },
      auxTitle: 'Stack',
      auxItems: stack.length ? [...stack] : ['empty ✓'],
    });
    ok = finalOk;
  }

  return {
    label: `Custom: "${clean}"`,
    inputText: `s = "${clean}"`,
    outputText: String(ok),
    visualType: 'array',
    array: chars,
    steps,
  };
}

export function traceMoveZeroes(rawNums = [0, 1, 0, 3, 12]) {
  const nums = [...rawNums];
  const steps = [];
  let write = 0;

  steps.push({
    line: { pseudocode: 1, cpp: 2, java: 2, python: 2, javascript: 2, go: 2 },
    actionTitle: 'Init write = 0',
    narration: `write marks the next slot for a non-zero number. read scans left-to-right; whenever nums[read] ≠ 0 we swap it into write.`,
    pointers: { write: 0, read: 0 },
    array: [...nums],
    states: { 0: 'active' },
    vars: { write: 0, read: 0 },
    auxTitle: 'Clean Zone',
    auxItems: ['0 non-zeroes placed'],
  });

  for (let read = 0; read < nums.length; read += 1) {
    const val = nums[read];
    if (val === 0) {
      steps.push({
        line: { pseudocode: 3, cpp: 4, java: 4, python: 4, javascript: 4, go: 4 },
        actionTitle: `Skip zero at read = ${read}`,
        narration: `nums[${read}] is 0 — leave write at ${write} and advance read.`,
        pointers: { write, read },
        array: [...nums],
        states: { [read]: 'discard' },
        vars: { write, read, 'nums[read]': 0 },
        auxTitle: 'Action',
        auxItems: ['Zero → skip'],
      });
    } else {
      const oldWriteVal = nums[write];
      [nums[write], nums[read]] = [nums[read], nums[write]];
      const swappedNote = write === read ? `Keep ${val} at idx ${write}` : `Swap idx ${write} (${oldWriteVal}) ↔ idx ${read} (${val})`;
      const states = {};
      for (let k = 0; k <= write; k += 1) states[k] = 'match';
      if (write !== read) states[read] = 'discard';
      steps.push({
        line: { pseudocode: 4, cpp: 5, java: 6, python: 5, javascript: 5, go: 5 },
        actionTitle: swappedNote,
        narration: `nums[${read}] = ${val} is non-zero! ${swappedNote}, then advance write to ${write + 1}.`,
        pointers: { write: write + 1 <= nums.length - 1 ? write + 1 : write, read },
        array: [...nums],
        states,
        vars: { write: write + 1, read, swapped: swappedNote },
        auxTitle: 'Clean Zone',
        auxItems: [`[${nums.slice(0, write + 1).join(', ')}]`],
      });
      write += 1;
    }
  }

  return {
    label: `Custom (${nums.length} nums)`,
    inputText: `nums = [${rawNums.join(', ')}]`,
    outputText: `[${nums.join(', ')}]`,
    visualType: 'array',
    array: [...rawNums],
    steps,
  };
}

export function traceContainerWater(rawHeights = [1, 8, 6, 2, 5, 4, 8, 3, 7], approachIdx = 1) {
  const heights = rawHeights
    .map((h) => Math.max(0, Math.min(99, Math.trunc(Number(h) || 0))))
    .slice(0, 12);
  if (heights.length < 2) {
    return traceContainerWater([1, 8, 6, 2, 5, 4, 8, 3, 7], approachIdx);
  }

  const steps = [];

  // Approach 0: Brute Force (Every Pair i < j)
  if (approachIdx === 0) {
    let maxWater = 0;
    let bestL = 0;
    let bestR = 1;
    const totalPairs = (heights.length * (heights.length - 1)) / 2;

    for (let i = 0; i < heights.length; i += 1) {
      for (let j = i + 1; j < heights.length; j += 1) {
        const width = j - i;
        const minH = Math.min(heights[i], heights[j]);
        const area = width * minH;
        const improved = area > maxWater;
        if (improved) {
          maxWater = area;
          bestL = i;
          bestR = j;
        }
        if (steps.length < 40) {
          steps.push({
            line: improved
              ? { pseudocode: 6, cpp: 8, java: 8, python: 8, javascript: 8, go: 8 }
              : { pseudocode: 5, cpp: 7, java: 7, python: 7, javascript: 7, go: 7 },
            actionTitle: improved ? `New Best: Area = ${area} (${i}, ${j})` : `Check pair (${i}, ${j}) → Area ${area}`,
            narration: `Width = ${j} − ${i} = ${width}, limiting height = min(${heights[i]}, ${heights[j]}) = ${minH}. Area = ${width} × ${minH} = ${area}.${improved ? ` Beats old max — update maxWater = ${maxWater}!` : ` Max stays ${maxWater}.`}`,
            vars: {
              i,
              j,
              width,
              minH,
              area,
              maxWater,
            },
            auxTitle: 'Best Pair',
            auxItems: [`(${bestL}, ${bestR}) → ${maxWater}`],
            waterState: {
              heights,
              left: i,
              right: j,
              width,
              minH,
              area,
              maxWater,
              bestLeft: bestL,
              bestRight: bestR,
              improved,
              formulaText: `(${j} − ${i}) × min(${heights[i]}, ${heights[j]}) = ${width} × ${minH} = ${area}`,
              decision: improved
                ? `New maximum found! Saved (${i}, ${j}) with area ${maxWater}.`
                : `Area ${area} does not beat max ${maxWater}. Keep checking next pair.`,
            },
          });
        }
      }
    }

    return {
      label: `Custom (${heights.length} lines)`,
      inputText: `height = [${heights.join(', ')}]`,
      outputText: `${maxWater} (lines ${bestL} & ${bestR}, ${totalPairs} pairs checked)`,
      visualType: 'water',
      array: heights,
      steps,
    };
  }

  // Approach 1 (Optimal): Two Pointers
  let left = 0;
  let right = heights.length - 1;
  let maxWater = 0;
  let bestL = 0;
  let bestR = heights.length - 1;

  while (left < right) {
    const hL = heights[left];
    const hR = heights[right];
    const width = right - left;
    const minH = Math.min(hL, hR);
    const area = width * minH;
    const improved = area > maxWater;
    if (improved) {
      maxWater = area;
      bestL = left;
      bestR = right;
    }

    const moveLeft = hL < hR;
    const decision = moveLeft
      ? `Move LEFT pointer (${left} → ${left + 1}) because height[${left}] (${hL}) is smaller than height[${right}] (${hR}).`
      : `Move RIGHT pointer (${right} → ${right - 1}) because height[${right}] (${hR}) is smaller than or equal to height[${left}] (${hL}).`;

    steps.push({
      line: moveLeft
        ? { pseudocode: 7, cpp: 10, java: 10, python: 9, javascript: 10, go: 11 }
        : { pseudocode: 8, cpp: 12, java: 12, python: 11, javascript: 12, go: 13 },
      actionTitle: improved
        ? `New Max Area: ${maxWater}! (L=${left}, R=${right})`
        : `L=${left}, R=${right} → Area = ${area}`,
      narration: `Width = ${right} − ${left} = ${width}, limiting height = min(${hL}, ${hR}) = ${minH}. Area = ${width} × ${minH} = ${area}. ${decision}`,
      vars: {
        left,
        right,
        width,
        minH,
        area,
        maxWater,
      },
      auxTitle: 'Best Container',
      auxItems: [`L=${bestL}, R=${bestR} → ${maxWater}`],
      waterState: {
        heights,
        left,
        right,
        width,
        minH,
        area,
        maxWater,
        bestLeft: bestL,
        bestRight: bestR,
        improved,
        formulaText: `(${right} − ${left}) × min(${hL}, ${hR}) = ${width} × ${minH} = ${area}`,
        decision,
      },
    });

    if (moveLeft) left += 1;
    else right -= 1;
  }

  return {
    label: `Custom (${heights.length} lines)`,
    inputText: `height = [${heights.join(', ')}]`,
    outputText: `${maxWater} (lines ${bestL} & ${bestR})`,
    visualType: 'water',
    array: heights,
    steps,
  };
}

export function getCustomRunnerConfig(lessonId = '') {
  switch (lessonId) {
    case 'dsa-container-water':
      return {
        label: 'Run Your Own Heights Array',
        fields: [
          {
            key: 'heights',
            label: 'Heights (2–12 non-negative integers)',
            placeholder: '1, 8, 6, 2, 5, 4, 8, 3, 7',
            defaultVal: '1, 8, 6, 2, 5, 4, 8, 3, 7',
          },
        ],
        run: (vals, apIdx) =>
          traceContainerWater(parseIntList(vals.heights, [1, 8, 6, 2, 5, 4, 8, 3, 7], 12), apIdx),
      };
    case 'dsa-intersection-ll':
      return {
        label: 'Run Your Own Linked Lists',
        fields: [
          { key: 'prefixA', label: 'List A unique prefix', placeholder: '4, 1', defaultVal: '4, 1' },
          { key: 'prefixB', label: 'List B unique prefix', placeholder: '5, 6, 1', defaultVal: '5, 6, 1' },
          { key: 'shared', label: 'Shared tail (empty = no intersection)', placeholder: '8, 4, 5', defaultVal: '8, 4, 5' },
        ],
        run: (vals, apIdx) =>
          traceIntersectionLL(
            parseIntList(vals.prefixA, [], 4),
            parseIntList(vals.prefixB, [], 4),
            String(vals.shared || '').trim() === '' ? [] : parseIntList(vals.shared, [], 4),
            apIdx
          ),
      };
    case 'dsa-two-sum':
      return {
        label: 'Run Your Own Array & Target',
        fields: [
          { key: 'nums', label: 'Array nums', placeholder: '2, 11, 7, 15', defaultVal: '2, 11, 7, 15' },
          { key: 'target', label: 'Target', placeholder: '9', defaultVal: '9' },
        ],
        run: (vals, apIdx) => traceTwoSum(parseIntList(vals.nums, [2, 11, 7, 15], 8), Math.trunc(Number(vals.target) || 0), apIdx),
      };
    case 'dsa-kadane':
      return {
        label: 'Run Your Own Array',
        fields: [
          { key: 'nums', label: 'Array nums (negatives allowed)', placeholder: '-2, 1, -3, 4, -1, 2, 1', defaultVal: '-2, 1, -3, 4, -1, 2, 1' },
        ],
        run: (vals, apIdx) => traceKadane(parseIntList(vals.nums, [-2, 1, -3, 4, -1, 2, 1], 9), apIdx),
      };
    case 'dsa-binary-search':
      return {
        label: 'Run Your Own Sorted Array & Target',
        fields: [
          { key: 'nums', label: 'Sorted array nums', placeholder: '-5, 0, 3, 7, 12, 18, 25', defaultVal: '-5, 0, 3, 7, 12, 18, 25' },
          { key: 'target', label: 'Target', placeholder: '12', defaultVal: '12' },
        ],
        run: (vals) => traceBinarySearch(parseIntList(vals.nums, [-5, 0, 3, 7, 12, 18, 25], 10), Math.trunc(Number(vals.target) || 0)),
      };
    case 'dsa-valid-parentheses':
      return {
        label: 'Run Your Own Brackets String',
        fields: [
          { key: 's', label: 'Brackets string ()[]{}', placeholder: '{[()]}', defaultVal: '{[()]}' },
        ],
        run: (vals) => traceValidParentheses(vals.s),
      };
    case 'dsa-move-zeroes':
      return {
        label: 'Run Your Own Array',
        fields: [
          { key: 'nums', label: 'Array nums', placeholder: '0, 1, 0, 3, 12', defaultVal: '0, 1, 0, 3, 12' },
        ],
        run: (vals) => traceMoveZeroes(parseIntList(vals.nums, [0, 1, 0, 3, 12], 9)),
      };
    default:
      return null;
  }
}
