/**
 * Resilient normalizers for Live AI Explain & DSA Dry-Run responses.
 * Handles common LLM formatting quirks (wrapped objects, alternate key names,
 * stringified arrays, single-number line refs, null pointers, per-approach dry runs)
 * so switching Brute Force / Better / Optimal always renders cleanly.
 */

function unwrapPayload(raw, innerKeys = []) {
  if (!raw || typeof raw !== 'object') return {};
  for (const k of [...innerKeys, 'data', 'result', 'response', 'output']) {
    if (raw[k] && typeof raw[k] === 'object' && !Array.isArray(raw[k])) {
      return raw[k];
    }
  }
  return raw;
}

function asStringList(val, max = 10) {
  if (!Array.isArray(val)) {
    if (typeof val === 'string' && val.trim()) return [val.trim()];
    return [];
  }
  return val
    .map((item) => (typeof item === 'string' ? item : item?.text || item?.title || item?.point || ''))
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .slice(0, max);
}

function parseArrayLike(val, fallbackText = '') {
  if (Array.isArray(val)) return val.slice(0, 14);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.slice(0, 14);
      } catch {
        // fall through to regex extraction
      }
    }
  }
  if (fallbackText) {
    const m = String(fallbackText).match(/\[([^\]]{1,120})\]/);
    if (m) {
      try {
        const parsed = JSON.parse(`[${m[1]}]`);
        if (Array.isArray(parsed)) return parsed.slice(0, 14);
      } catch {
        return m[1]
          .split(',')
          .map((x) => x.trim().replace(/^['"]|['"]$/g, ''))
          .filter(Boolean)
          .slice(0, 14);
      }
    }
  }
  return [];
}

function normalizeCodeMap(rawCode) {
  const src = rawCode && typeof rawCode === 'object' ? rawCode : {};
  const pick = (...keys) => {
    for (const k of keys) {
      if (typeof src[k] === 'string' && src[k].trim()) return src[k].trim();
    }
    return '';
  };
  const out = {
    pseudocode: pick('pseudocode', 'pseudo', 'pseudoCode', 'algorithm'),
    cpp: pick('cpp', 'c++', 'CPP', 'cxx'),
    java: pick('java', 'Java'),
    python: pick('python', 'py', 'Python', 'python3'),
    javascript: pick('javascript', 'js', 'JavaScript', 'node'),
    go: pick('go', 'golang', 'Go'),
  };
  if (typeof rawCode === 'string' && rawCode.trim()) {
    out.pseudocode = rawCode.trim();
  }
  return out;
}

function hasAnyCode(codeMap) {
  return Boolean(
    codeMap &&
      Object.values(codeMap).some((v) => typeof v === 'string' && v.trim().length > 0)
  );
}

function normalizeState(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('match') || s.includes('found') || s.includes('best') || s.includes('ok') || s.includes('intersect')) return 'match';
  if (s.includes('discard') || s.includes('skip') || s.includes('prune') || s.includes('drop') || s.includes('bad')) return 'discard';
  if (s.includes('visit') || s.includes('seen') || s.includes('done')) return 'visited';
  if (s.includes('active') || s.includes('curr') || s.includes('check') || s.includes('inspect')) return 'active';
  return 'idle';
}

function normalizeLineMap(rawLine, fallbackLine = 1) {
  if (typeof rawLine === 'number' && Number.isFinite(rawLine) && rawLine >= 1) {
    const n = Math.floor(rawLine);
    return { pseudocode: n, cpp: n, java: n, python: n, javascript: n, go: n };
  }
  if (rawLine && typeof rawLine === 'object') {
    const num = (v) => (Number.isFinite(Number(v)) && Number(v) >= 1 ? Math.floor(Number(v)) : fallbackLine);
    const base = num(rawLine.pseudocode ?? rawLine.pseudo ?? rawLine.javascript ?? rawLine.python ?? fallbackLine);
    return {
      pseudocode: num(rawLine.pseudocode ?? rawLine.pseudo ?? base),
      cpp: num(rawLine.cpp ?? rawLine['c++'] ?? base),
      java: num(rawLine.java ?? base),
      python: num(rawLine.python ?? rawLine.py ?? base),
      javascript: num(rawLine.javascript ?? rawLine.js ?? base),
      go: num(rawLine.go ?? rawLine.golang ?? base),
    };
  }
  return {
    pseudocode: fallbackLine,
    cpp: fallbackLine,
    java: fallbackLine,
    python: fallbackLine,
    javascript: fallbackLine,
    go: fallbackLine,
  };
}

function inferVisualType(rawType, title = '', arr = []) {
  const t = String(rawType || '').toLowerCase();
  if (t.includes('link')) return 'linkedlist';
  if (t.includes('array')) return 'array';
  if (/linked\s*list|cycle|floyd|reverse\s*list|merge\s*two\s*sorted/i.test(title)) return 'linkedlist';
  if (arr.some((x) => typeof x === 'string' && /->|→|head|node|^[A-Z]\d\(/i.test(x))) return 'linkedlist';
  return 'array';
}

function normalizeStep(rawStep, idx, baseArray) {
  const s = rawStep && typeof rawStep === 'object' ? rawStep : { narration: String(rawStep || '') };
  const statesObj = {};
  if (s.states && typeof s.states === 'object' && !Array.isArray(s.states)) {
    Object.entries(s.states).forEach(([k, v]) => {
      statesObj[k] = normalizeState(v);
    });
  }
  const pointersObj = {};
  if (s.pointers && typeof s.pointers === 'object' && !Array.isArray(s.pointers)) {
    Object.entries(s.pointers).forEach(([k, v]) => {
      if (v === null || v === undefined || String(v).toLowerCase() === 'null' || String(v).toLowerCase() === 'none' || Number(v) === -1) {
        pointersObj[k] = 'null';
      } else {
        const n = Number(v);
        if (Number.isFinite(n)) pointersObj[k] = Math.floor(n);
        else if (typeof v === 'string' && v.trim()) pointersObj[k] = v.trim();
      }
    });
  }
  const auxRaw = s.auxItems ?? s.aux ?? s.stateItems ?? s.stack ?? s.map ?? [];
  let auxItems = [];
  if (Array.isArray(auxRaw)) {
    auxItems = auxRaw
      .map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item)))
      .slice(0, 12);
  } else if (auxRaw && typeof auxRaw === 'object') {
    auxItems = Object.entries(auxRaw)
      .slice(0, 12)
      .map(([k, v]) => `${k} → ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`);
  } else if (typeof auxRaw === 'string' && auxRaw.trim()) {
    auxItems = [auxRaw.trim()];
  }

  return {
    ...(s.actionTitle ? { actionTitle: String(s.actionTitle).trim() } : {}),
    line: normalizeLineMap(s.line ?? s.lineNumber ?? s.lines, idx + 1),
    narration: String(s.narration || s.description || s.explanation || s.message || s.text || s.action || `Step ${idx + 1}`).trim(),
    ...(Array.isArray(s.array) ? { array: s.array.slice(0, 14) } : baseArray.length ? {} : {}),
    pointers: pointersObj,
    states: statesObj,
    vars: s.vars && typeof s.vars === 'object' && !Array.isArray(s.vars) ? s.vars : {},
    auxTitle: String(s.auxTitle || s.stateTitle || 'State').trim(),
    auxItems,
  };
}

export function normalizeSingleExample(ex, idx = 0, problemTitle = '') {
  if (!ex || typeof ex !== 'object') return null;
  const inputText = String(ex.inputText || ex.input || ex.given || 'Sample input').trim();
  const outputText = String(ex.outputText || ex.output || ex.expected || 'Result').trim();
  const arr = parseArrayLike(ex.array ?? ex.nums ?? ex.elements ?? ex.nodes ?? ex.values, inputText);
  const visualType = inferVisualType(ex.visualType, problemTitle, arr);
  const rawSteps = ex.steps || ex.dryRunSteps || ex.dry_run || ex.trace || ex.frames || ex.animationSteps || ex.walkthrough || [];
  let steps = Array.isArray(rawSteps) ? rawSteps.map((st, i) => normalizeStep(st, i, arr)) : [];

  if (steps.length === 0) {
    steps = arr.length
      ? [
          normalizeStep({ line: 1, narration: `Initialize state for ${inputText}.`, pointers: { i: 0 }, states: { 0: 'active' }, vars: { step: 'init' }, auxTitle: 'Input', auxItems: [inputText] }, 0, arr),
          normalizeStep({ line: 2, narration: `Process elements toward output ${outputText}.`, pointers: { i: Math.min(1, arr.length - 1) }, states: { [Math.min(1, arr.length - 1)]: 'visited' }, vars: { step: 'process' }, auxTitle: 'Progress', auxItems: ['Scanning'] }, 1, arr),
          normalizeStep({ line: 3, narration: `Finish and return expected output: ${outputText}.`, pointers: {}, states: Object.fromEntries(arr.map((_, i) => [i, 'match'])), vars: { output: outputText }, auxTitle: 'Output', auxItems: [outputText] }, 2, arr),
        ]
      : [
          normalizeStep({ line: 1, narration: `Read input: ${inputText}.`, vars: { input: inputText }, auxTitle: 'Input', auxItems: [inputText] }, 0, []),
          normalizeStep({ line: 2, narration: `Compute and return: ${outputText}.`, vars: { output: outputText }, auxTitle: 'Output', auxItems: [outputText] }, 1, []),
        ];
  }

  return {
    label: String(ex.label || ex.name || ex.title || `Example ${idx + 1}`).trim(),
    inputText,
    outputText,
    visualType,
    array: arr,
    steps,
  };
}

function inferTier(rawTier, name = '', idx = 0, total = 1) {
  const t = String(rawTier || '').toLowerCase();
  if (t.includes('brute') || t.includes('naive')) return 'brute';
  if (t.includes('opt') || t.includes('best')) return 'optimal';
  if (t.includes('better') || t.includes('mid')) return 'better';
  const n = String(name || '').toLowerCase();
  if (n.includes('brute') || n.includes('naive') || n.includes('nested')) return 'brute';
  if (n.includes('optimal') || n.includes('best')) return 'optimal';
  if (idx === 0 && total >= 2) return 'brute';
  if (idx === total - 1) return 'optimal';
  return 'better';
}

export function normalizeSingleApproach(rawAp, idx = 0, total = 1, problemTitle = '') {
  const a = unwrapPayload(rawAp, ['approach']);
  const name = String(a.name || a.title || a.approach || `Approach ${idx + 1}`).trim();
  const code = normalizeCodeMap(a.code || a.solutions || a.implementations);
  const rawEx = a.examples || a.dryRuns || a.dry_runs || a.walkthroughs || [];
  const examples = Array.isArray(rawEx)
    ? rawEx.map((ex, i) => normalizeSingleExample(ex, i, problemTitle)).filter(Boolean)
    : [];

  return {
    name,
    tier: inferTier(a.tier, name, idx, total),
    time: String(a.time || a.timeComplexity || 'O(N)').trim(),
    space: String(a.space || a.spaceComplexity || 'O(1)').trim(),
    intuition: String(a.intuition || a.description || a.explanation || a.idea || '').trim(),
    howItWorks: asStringList(a.howItWorks || a.steps || a.walkthrough, 8),
    whyItWorks: String(a.whyItWorks || a.invariant || a.proof || '').trim(),
    tradeoffs: String(a.tradeoffs || a.prosCons || a.notes || '').trim(),
    code,
    examples,
    hasOwnDryRun: examples.length > 0 && examples.some((e) => (e.steps?.length || 0) >= 2),
  };
}

export function normalizeAiDsaLesson(raw, fallbackQuery = '') {
  const data = unwrapPayload(raw, ['lesson', 'dsaLesson', 'solution']);
  const title = String(data.title || data.name || data.problem || data.problemTitle || fallbackQuery || 'DSA Dry-Run Lesson').trim();
  const topCode = normalizeCodeMap(data.code || data.solutions || data.implementations);

  let rawTopExamples =
    data.examples ||
    data.dryRuns ||
    data.dry_runs ||
    data.walkthroughs ||
    data.testCases ||
    data.simulations;

  if (!Array.isArray(rawTopExamples) || rawTopExamples.length === 0) {
    const topSteps = data.steps || data.dryRunSteps || data.dry_run || data.trace || data.frames;
    if (Array.isArray(topSteps) && topSteps.length > 0) {
      rawTopExamples = [
        {
          label: 'Example 1: Dry Run',
          inputText: String(data.inputText || data.input || 'Sample input'),
          outputText: String(data.outputText || data.output || 'Expected output'),
          array: data.array,
          steps: topSteps,
        },
      ];
    } else if (data.dryRun && typeof data.dryRun === 'object' && Array.isArray(data.dryRun.steps)) {
      rawTopExamples = [data.dryRun];
    } else {
      rawTopExamples = [];
    }
  }

  let topExamples = rawTopExamples
    .map((ex, idx) => normalizeSingleExample(ex, idx, title))
    .filter(Boolean);

  const rawApproaches = Array.isArray(data.approaches)
    ? data.approaches.filter((a) => a && typeof a === 'object')
    : [];

  let approaches = rawApproaches.map((a, idx) =>
    normalizeSingleApproach(a, idx, rawApproaches.length, title)
  );

  // If no approaches were returned, synthesize one wrapping the top-level code/examples
  if (approaches.length === 0) {
    approaches = [
      {
        name: 'Optimal Approach',
        tier: 'optimal',
        time: String(data.timeComplexity || 'O(N)'),
        space: String(data.spaceComplexity || 'O(1)'),
        intuition: String(data.plainEnglish || data.summary || `Step-by-step solution for ${title}.`),
        howItWorks: asStringList(data.mentalModel, 6),
        whyItWorks: String(data.keyInsight || ''),
        tradeoffs: '',
        code: topCode,
        examples: topExamples,
        hasOwnDryRun: topExamples.length > 0,
      },
    ];
  }

  // Attach top-level code/examples to the optimal approach if it lacks its own
  const optIdx = approaches.length - 1;
  if (!hasAnyCode(approaches[optIdx].code) && hasAnyCode(topCode)) {
    approaches[optIdx].code = topCode;
  }
  if (approaches[optIdx].examples.length === 0 && topExamples.length > 0) {
    approaches[optIdx].examples = topExamples;
    approaches[optIdx].hasOwnDryRun = true;
  }

  // Final safety net: if optimal still has no examples, synthesize a 3-step walkthrough
  if (approaches[optIdx].examples.length === 0) {
    const sampleArr = parseArrayLike(data.array, fallbackQuery);
    const visualType = inferVisualType(data.visualType, title, sampleArr);
    topExamples = [
      {
        label: 'Walkthrough Overview',
        inputText: fallbackQuery.slice(0, 80) || 'Given problem input',
        outputText: 'Optimal result',
        visualType,
        array: sampleArr,
        steps: [
          normalizeStep({ line: 1, narration: data.plainEnglish || `Understand the goal of ${title}.`, pointers: sampleArr.length ? { i: 0 } : {}, states: sampleArr.length ? { 0: 'active' } : {}, auxTitle: 'Goal', auxItems: [title] }, 0, sampleArr),
          normalizeStep({ line: 2, narration: approaches[0]?.intuition || 'Start by picturing the brute-force baseline to guarantee correctness.', auxTitle: 'Brute Force', auxItems: [approaches[0]?.time || 'Baseline'] }, 1, sampleArr),
          normalizeStep({ line: 3, narration: approaches[optIdx]?.intuition || 'Apply the optimal invariant to remove redundant work.', states: Object.fromEntries(sampleArr.map((_, i) => [i, 'match'])), auxTitle: 'Optimal', auxItems: [approaches[optIdx]?.time || 'Optimized'] }, 2, sampleArr),
        ],
      },
    ];
    approaches[optIdx].examples = topExamples;
    approaches[optIdx].hasOwnDryRun = false;
  }

  return {
    id: data.id || `ai-dsa-${Date.now()}`,
    title,
    difficulty: String(data.difficulty || 'Medium').trim(),
    pattern: String(data.pattern || data.topic || '').trim(),
    plainEnglish: String(data.plainEnglish || data.summary || data.explanation || data.overview || `Step-by-step visual guide for ${title}.`).trim(),
    realWorldAnalogy: String(data.realWorldAnalogy || data.analogy?.story || data.analogy || '').trim(),
    keyInsight: String(data.keyInsight || data.ahaMoment || data.insight || '').trim(),
    mentalModel: asStringList(data.mentalModel || data.thoughtProcess, 8),
    constraints: asStringList(data.constraints, 8),
    edgeCases: asStringList(data.edgeCases || data.edge_cases, 8),
    complexityNotes: String(data.complexityNotes || data.complexityAnalysis || '').trim(),
    interviewTips: asStringList(data.interviewTips || data.tips, 8),
    followUps: asStringList(data.followUps || data.followups, 6),
    ...(data.formula ? { formula: String(data.formula).trim() } : {}),
    ...(data.exampleIO && typeof data.exampleIO === 'object' ? { exampleIO: data.exampleIO } : {}),
    ...(data.interviewScript ? { interviewScript: String(data.interviewScript).trim() } : {}),
    ...(data.quiz && Array.isArray(data.quiz.options) ? { quiz: data.quiz } : {}),
    approaches,
    // Keep top-level code/examples pointing to optimal for backwards compatibility
    code: hasAnyCode(topCode) ? topCode : approaches[optIdx].code,
    examples: topExamples.length > 0 ? topExamples : approaches[optIdx].examples,
    generatedByAi: true,
  };
}

export function normalizeAiTopicGuide(raw, fallbackQuery = '') {
  const data = unwrapPayload(raw, ['guide', 'topicGuide', 'lesson']);
  const title = String(data.title || data.name || data.topic || fallbackQuery || 'Concept Guide').trim();
  const analogyRaw = data.analogy;
  const analogy =
    typeof analogyRaw === 'string'
      ? { title: 'Everyday Analogy', story: analogyRaw }
      : {
          title: String(analogyRaw?.title || 'Everyday Analogy').trim(),
          story: String(analogyRaw?.story || analogyRaw?.description || analogyRaw?.text || '').trim(),
        };

  const visualSteps = Array.isArray(data.visualSteps || data.steps)
    ? (data.visualSteps || data.steps)
        .filter((s) => s && typeof s === 'object')
        .map((s, idx) => ({
          title: String(s.title || `Step ${idx + 1}`).trim(),
          caption: String(s.caption || s.description || s.explanation || s.narration || '').trim(),
          badge: String(s.badge || s.tag || `Step ${idx + 1}`).trim(),
          nodes: Array.isArray(s.nodes) && s.nodes.length
            ? s.nodes.map((n, ni) => ({
                id: String(n.id || `n${ni + 1}`),
                label: String(n.label || n.name || `Node ${ni + 1}`),
                sub: String(n.sub || n.detail || ''),
                state: ['active', 'ok', 'warn', 'idle'].includes(n.state) ? n.state : ni === 0 ? 'active' : 'idle',
              }))
            : [
                { id: 'n1', label: title, sub: s.badge || 'step', state: 'active' },
                { id: 'n2', label: 'Result', sub: 'processed', state: 'ok' },
              ],
          activeEdge: Array.isArray(s.activeEdge) ? s.activeEdge : [],
        }))
    : [];

  return {
    id: data.id || `ai-topic-${Date.now()}`,
    title,
    category: String(data.category || 'Engineering Concept').trim(),
    simpleSummary: String(data.simpleSummary || data.summary || data.tldr || data.explanation || '').trim(),
    analogy,
    corePrinciples: asStringList(data.corePrinciples, 6),
    mentalModel: asStringList(data.mentalModel, 8),
    visualSteps,
    deepDive: Array.isArray(data.deepDive) ? data.deepDive : [],
    realWorldUses: asStringList(data.realWorldUses, 6),
    traps: asStringList(data.traps, 8),
    followUps: asStringList(data.followUps, 6),
    whenToAvoid: String(data.whenToAvoid || '').trim(),
    code: normalizeCodeMap(data.code),
    generatedByAi: true,
  };
}
