/**
 * Resilient normalizers for Live AI Explain & DSA Dry-Run responses.
 * Handles common LLM formatting quirks (wrapped objects, alternate key names,
 * stringified arrays, single-number line refs, missing step arrays) so users
 * never hit a dead-end "Could not generate dry-run animation steps" error.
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

function parseArrayLike(val, fallbackText = '') {
  if (Array.isArray(val)) return val.slice(0, 12);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.slice(0, 12);
      } catch {
        // fall through to regex extraction
      }
    }
  }
  if (fallbackText) {
    const m = String(fallbackText).match(/\[([^\]]{1,80})\]/);
    if (m) {
      try {
        const parsed = JSON.parse(`[${m[1]}]`);
        if (Array.isArray(parsed)) return parsed.slice(0, 12);
      } catch {
        return m[1]
          .split(',')
          .map((x) => x.trim().replace(/^['"]|['"]$/g, ''))
          .filter(Boolean)
          .slice(0, 12);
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

function normalizeState(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('match') || s.includes('found') || s.includes('best') || s.includes('ok') || s.includes('done')) return 'match';
  if (s.includes('discard') || s.includes('skip') || s.includes('prune') || s.includes('drop') || s.includes('bad')) return 'discard';
  if (s.includes('visit') || s.includes('seen') || s.includes('done')) return 'visited';
  if (s.includes('active') || s.includes('curr') || s.includes('check') || s.includes('inspect')) return 'active';
  return 'idle';
}

function normalizeLineMap(rawLine, fallbackLine = 1) {
  if (typeof rawLine === 'number' && Number.isFinite(rawLine) && rawLine >= 1) {
    return {
      pseudocode: rawLine,
      cpp: rawLine,
      java: rawLine,
      python: rawLine,
      javascript: rawLine,
      go: rawLine,
    };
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
      const n = Number(v);
      if (Number.isFinite(n)) pointersObj[k] = Math.floor(n);
    });
  }
  const auxRaw = s.auxItems ?? s.aux ?? s.stateItems ?? s.stack ?? s.map ?? [];
  let auxItems = [];
  if (Array.isArray(auxRaw)) {
    auxItems = auxRaw.map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item))).slice(0, 10);
  } else if (auxRaw && typeof auxRaw === 'object') {
    auxItems = Object.entries(auxRaw)
      .slice(0, 10)
      .map(([k, v]) => `${k} → ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`);
  } else if (typeof auxRaw === 'string' && auxRaw.trim()) {
    auxItems = [auxRaw.trim()];
  }

  return {
    line: normalizeLineMap(s.line ?? s.lineNumber ?? s.lines, idx + 1),
    narration: String(s.narration || s.description || s.explanation || s.message || s.text || s.action || `Step ${idx + 1}`).trim(),
    ...(Array.isArray(s.array) ? { array: s.array.slice(0, 12) } : baseArray.length ? {} : {}),
    pointers: pointersObj,
    states: statesObj,
    vars: s.vars && typeof s.vars === 'object' && !Array.isArray(s.vars) ? s.vars : {},
    auxTitle: String(s.auxTitle || s.stateTitle || 'State').trim(),
    auxItems,
  };
}

export function normalizeAiDsaLesson(raw, fallbackQuery = '') {
  const data = unwrapPayload(raw, ['lesson', 'dsaLesson', 'solution']);
  const title = String(data.title || data.name || data.problem || data.problemTitle || fallbackQuery || 'DSA Dry-Run Lesson').trim();
  const code = normalizeCodeMap(data.code || data.solutions || data.implementations);

  const approaches = Array.isArray(data.approaches)
    ? data.approaches
        .filter((a) => a && typeof a === 'object')
        .map((a) => ({
          name: String(a.name || a.title || a.approach || 'Approach').trim(),
          time: String(a.time || a.timeComplexity || 'O(N)').trim(),
          space: String(a.space || a.spaceComplexity || 'O(1)').trim(),
          intuition: String(a.intuition || a.description || a.explanation || a.idea || '').trim(),
        }))
    : [];

  let rawExamples =
    data.examples ||
    data.dryRuns ||
    data.dry_runs ||
    data.walkthroughs ||
    data.testCases ||
    data.simulations;

  if (!Array.isArray(rawExamples) || rawExamples.length === 0) {
    const topSteps = data.steps || data.dryRunSteps || data.dry_run || data.trace || data.frames;
    if (Array.isArray(topSteps) && topSteps.length > 0) {
      rawExamples = [
        {
          label: 'Example 1: Dry Run',
          inputText: String(data.inputText || data.input || 'Sample input'),
          outputText: String(data.outputText || data.output || 'Expected output'),
          array: data.array,
          steps: topSteps,
        },
      ];
    } else if (data.dryRun && typeof data.dryRun === 'object' && Array.isArray(data.dryRun.steps)) {
      rawExamples = [data.dryRun];
    } else {
      rawExamples = [];
    }
  }

  let examples = rawExamples
    .filter((ex) => ex && typeof ex === 'object')
    .map((ex, idx) => {
      const inputText = String(ex.inputText || ex.input || ex.given || 'Sample input').trim();
      const outputText = String(ex.outputText || ex.output || ex.expected || 'Result').trim();
      const arr = parseArrayLike(ex.array ?? ex.nums ?? ex.elements ?? ex.values, inputText);
      const rawSteps = ex.steps || ex.dryRunSteps || ex.dry_run || ex.trace || ex.frames || ex.animationSteps || ex.walkthrough || [];
      let steps = Array.isArray(rawSteps) ? rawSteps.map((st, i) => normalizeStep(st, i, arr)) : [];

      if (steps.length === 0) {
        steps = arr.length
          ? [
              normalizeStep({ line: 1, narration: `Initialize state for ${inputText}.`, pointers: { i: 0 }, states: { 0: 'active' }, vars: { step: 'init' }, auxTitle: 'Input', auxItems: [inputText] }, 0, arr),
              normalizeStep({ line: 2, narration: approaches[approaches.length - 1]?.intuition || data.plainEnglish || 'Process elements according to the optimal algorithm.', pointers: { i: Math.min(1, arr.length - 1) }, states: { [Math.min(1, arr.length - 1)]: 'visited' }, vars: { step: 'process' }, auxTitle: 'Approach', auxItems: [approaches[approaches.length - 1]?.name || 'Optimal'] }, 1, arr),
              normalizeStep({ line: 3, narration: `Finish and return expected output: ${outputText}.`, pointers: {}, states: Object.fromEntries(arr.map((_, i) => [i, 'match'])), vars: { output: outputText }, auxTitle: 'Output', auxItems: [outputText] }, 2, arr),
            ]
          : [
              normalizeStep({ line: 1, narration: `Read input: ${inputText}.`, vars: { input: inputText }, auxTitle: 'Input', auxItems: [inputText] }, 0, []),
              normalizeStep({ line: 2, narration: approaches[approaches.length - 1]?.intuition || data.plainEnglish || 'Apply the optimal strategy step by step.', vars: { output: outputText }, auxTitle: 'Output', auxItems: [outputText] }, 1, []),
            ];
      }

      return {
        label: String(ex.label || ex.name || ex.title || `Example ${idx + 1}`).trim(),
        inputText,
        outputText,
        array: arr,
        steps,
      };
    });

  // Final safety net: if LLM gave approaches/code/plainEnglish without examples array, synthesize a 3-step walkthrough
  if (examples.length === 0 && (approaches.length > 0 || code.pseudocode || code.javascript || data.plainEnglish)) {
    const sampleArr = parseArrayLike(data.array, fallbackQuery);
    examples = [
      {
        label: 'Walkthrough Overview',
        inputText: fallbackQuery.slice(0, 80) || 'Given problem input',
        outputText: 'Optimal result',
        array: sampleArr,
        steps: [
          normalizeStep({ line: 1, narration: data.plainEnglish || `Understand the goal of ${title}.`, pointers: sampleArr.length ? { i: 0 } : {}, states: sampleArr.length ? { 0: 'active' } : {}, auxTitle: 'Goal', auxItems: [title] }, 0, sampleArr),
          normalizeStep({ line: 2, narration: approaches[0]?.intuition || 'Start by picturing the brute-force approach to guarantee correctness.', auxTitle: 'Brute Force', auxItems: [approaches[0]?.time || 'Baseline'] }, 1, sampleArr),
          normalizeStep({ line: 3, narration: approaches[approaches.length - 1]?.intuition || 'Apply the optimal invariant to cut down repeated work.', states: Object.fromEntries(sampleArr.map((_, i) => [i, 'match'])), auxTitle: 'Optimal', auxItems: [approaches[approaches.length - 1]?.time || 'Optimized'] }, 2, sampleArr),
        ],
      },
    ];
  }

  return {
    id: data.id || `ai-dsa-${Date.now()}`,
    title,
    difficulty: String(data.difficulty || 'Medium').trim(),
    plainEnglish: String(data.plainEnglish || data.summary || data.explanation || data.overview || `Step-by-step visual guide for ${title}.`).trim(),
    realWorldAnalogy: String(data.realWorldAnalogy || data.analogy?.story || data.analogy || '').trim(),
    approaches,
    code,
    examples,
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
    visualSteps,
    deepDive: Array.isArray(data.deepDive) ? data.deepDive : [],
    traps: Array.isArray(data.traps) ? data.traps : [],
    whenToAvoid: String(data.whenToAvoid || '').trim(),
    code: normalizeCodeMap(data.code),
    generatedByAi: true,
  };
}
