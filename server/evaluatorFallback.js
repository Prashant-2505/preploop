/**
 * Deterministic rubric-based fallback evaluator used ONLY when no live LLM API key is configured.
 * Produces the exact same structured schema as the live AI judge so the full interview loop
 * stays responsive and transparent (always labeled engine: "rubric-fallback").
 */

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function verdictFromScore(score) {
  if (score >= 8.6) return 'Strong Hire';
  if (score >= 7.2) return 'Hire';
  if (score >= 5.8) return 'Lean Hire';
  if (score >= 4.2) return 'Lean No Hire';
  return 'No Hire';
}

export function fallbackFollowUp({ question, writtenAnswer, code, followUpHistory = [] }) {
  const idx = followUpHistory.length;
  const presets = question?.followUps || [];
  if (idx < presets.length) {
    return {
      question: presets[idx],
      focusArea: idx === 0 ? 'Edge Cases & Scale' : 'Trade-offs & Production Readiness',
      rationale: 'Standard follow-up probe based on your submission (connect an LLM API key for fully tailored follow-ups).',
      engine: 'rubric-fallback',
    };
  }
  const hasCode = (code || '').trim().length > 40;
  const hasBigO = /o\s*\([^)]+\)/i.test(`${writtenAnswer} ${code}`);
  if (!hasBigO && question?.type === 'dsa') {
    return {
      question: 'Can you state the exact worst-case time and space complexity of your approach, and walk through one boundary test case (empty input, duplicates, or maximum scale)?',
      focusArea: 'Complexity & Verification',
      rationale: 'Complexity analysis was not explicitly stated in the initial submission.',
      engine: 'rubric-fallback',
    };
  }
  if (!hasCode && (question?.type === 'dsa' || question?.type === 'practical_coding')) {
    return {
      question: 'Could you write out the core function/pseudocode for the trickiest branch so we can review correctness and edge-case handling?',
      focusArea: 'Implementation Precision',
      rationale: 'Implementation details were sparse in the initial response.',
      engine: 'rubric-fallback',
    };
  }
  return {
    question: 'If traffic or data volume grew 50× overnight, which single assumption in your current design breaks first, and how would you mitigate it?',
    focusArea: 'Scale & Bottlenecks',
    rationale: 'Probing bottleneck awareness under high load.',
    engine: 'rubric-fallback',
  };
}

export function fallbackCheckApproach({ question, roundType, approach = '' }) {
  const text = (approach || '').trim();
  const lower = text.toLowerCase();
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;

  if (words < 8) {
    return {
      verdict: 'needs_work',
      label: 'Needs More Detail',
      summary: 'Write at least 2–3 sentences describing your core data structure/algorithm or architecture before checking.',
      goodPoints: [],
      missingPoints: [
        'Explain the core idea or data structure you plan to use.',
        'Mention time/space complexity (or scale/latency targets for design rounds).',
      ],
      hint: question?.hints?.[0] || 'Start by clarifying inputs, constraints, and the simplest working approach.',
      engine: 'rubric-fallback',
    };
  }

  const expected = question?.expectedKeywords || [];
  const matched = expected.filter((kw) => lower.includes(kw.toLowerCase()));
  const missed = expected.filter((kw) => !lower.includes(kw.toLowerCase()));
  const ratio = expected.length ? matched.length / expected.length : 0.4;

  const isCodeRound = ['dsa', 'practical_coding', 'lld'].includes(roundType || question?.type);
  const hasComplexity = /o\s*\(\s*(1|n|log|v|e|k|m)/i.test(lower);
  const hasEdgeCases = /(edge|empty|null|overflow|duplicate|invalid|timeout|retry|zero|concurrent|race|cycle|rollback|negative|expired)/i.test(lower);
  const hasTradeoffs = /(trade-?off|vs\.?|versus|instead|alternative|because|latency|throughput|consistency|availability|memory)/i.test(lower);

  const goodPoints = [];
  if (matched.length > 0) goodPoints.push(`Covers key concepts: ${matched.slice(0, 4).join(', ')}.`);
  if (isCodeRound && hasComplexity) goodPoints.push('Explicitly includes time/space complexity analysis.');
  if (!isCodeRound && hasTradeoffs) goodPoints.push('Calls out trade-offs or design rationale clearly.');
  if (hasEdgeCases) goodPoints.push('Mentions edge cases, failure modes, or boundary checks.');
  if (words >= 35 && goodPoints.length === 0) goodPoints.push('Clear initial structure — now sharpen with specific technical terms.');

  const missingPoints = [];
  if (missed.length > 0) missingPoints.push(`Consider addressing: ${missed.slice(0, 4).join(', ')}.`);
  if (isCodeRound && !hasComplexity) missingPoints.push('Add worst-case time & space complexity (e.g., O(N), O(1)).');
  if (!hasEdgeCases) missingPoints.push('Mention 1–2 edge cases (empty input, duplicates, limits, or failures).');
  if (!isCodeRound && !hasTradeoffs) missingPoints.push('Explain key trade-offs (e.g., latency vs consistency, push vs pull).');

  let verdict = 'needs_work';
  let label = 'Needs More Detail';
  let summary = 'Your approach is heading in a reasonable direction, but needs sharper core ideas before submitting.';
  if (ratio >= 0.42 && (hasComplexity || hasTradeoffs || hasEdgeCases) && words >= 20) {
    verdict = 'solid';
    label = 'Solid Approach — Enough to Pass';
    summary = 'Your approach covers the majority of key ideas, trade-offs, and constraints — that is enough on its own, so coding is optional.';
  } else if (ratio >= 0.2 || matched.length >= 2 || words >= 25) {
    verdict = 'partial';
    label = 'Getting Close';
    summary = 'Good start — tighten the missing details below and your approach alone will meet the hiring bar (full code is optional).';
  }

  return {
    verdict,
    label,
    summary,
    goodPoints: goodPoints.slice(0, 3),
    missingPoints: missingPoints.slice(0, 3),
    hint: verdict === 'solid'
      ? 'Ready to click Finish Round & Judge — or optionally add code/tests for extra bonus verification.'
      : question?.hints?.[0] || 'State the core invariant and verify it on a small edge-case input.',
    engine: 'rubric-fallback',
  };
}

export function fallbackEvaluateRound({
  question,
  roundType,
  role,
  rubricWeights = [],
  writtenAnswer = '',
  code = '',
  followUpHistory = [],
  hintsUsed = 0,
  testResults = null,
}) {
  const answerText = (writtenAnswer || '').trim();
  const rawCodeText = (code || '').trim();
  const isStarterOnly = rawCodeText
    ? Object.values(question?.starterCode || {}).some(
        (tpl) => String(tpl || '').replace(/\r\n/g, '\n').trim() === rawCodeText.replace(/\r\n/g, '\n')
      )
    : false;
  const codeText = isStarterOnly ? '' : rawCodeText;
  const followUpText = followUpHistory.map((f) => `${f.answer || ''}`).join(' ').trim();
  const approachOnly = `${answerText}\n${followUpText}`.trim();
  const combined = `${answerText}\n${codeText}\n${followUpText}`.toLowerCase();

  const words = combined.split(/\s+/).filter(Boolean).length;
  const approachWords = approachOnly ? approachOnly.split(/\s+/).filter(Boolean).length : 0;
  const codeLines = codeText ? codeText.split('\n').filter((l) => l.trim()).length : 0;

  // Keyword hits from curated rubric expectations
  const expected = question?.expectedKeywords || [];
  const matchedKeywords = expected.filter((kw) => combined.includes(kw.toLowerCase()));
  const missedKeywords = expected.filter((kw) => !combined.includes(kw.toLowerCase()));
  const keywordRatio = expected.length ? matchedKeywords.length / expected.length : 0.45;

  const hasComplexity = /o\s*\(\s*(1|n|log|v|e|k|m)/i.test(combined);
  const hasEdgeCases = /(edge|empty|null|overflow|duplicate|invalid|timeout|retry|zero|concurrent|race|cycle|rollback|expired|negative)/i.test(combined);
  const hasTradeoffs = /(trade-?off|vs\.?|versus|instead|alternative|because|latency|throughput|consistency|availability|memory)/i.test(combined);
  const hasStructure = words >= 45 || codeLines >= 10;
  const hasStar = /(situation|task|action|result|metric|%|latency|improved|reduced|led|owned|benchmark)/i.test(combined);
  const isCodeRound = ['dsa', 'practical_coding', 'lld'].includes(roundType);

  const hasStrongApproach =
    approachWords >= 20 &&
    keywordRatio >= 0.42 &&
    (hasComplexity || hasEdgeCases || hasTradeoffs);

  // Approach-first base scoring: strong reasoning alone can hit Hire / Strong Hire (7.2–9.0+)
  let base = 2.8;
  if (words > 18) base += 1.0;
  if (approachWords >= 30) base += 0.9;
  if (approachWords >= 70) base += 0.6;
  if (words > 150) base += 0.4;
  // Code is optional bonus signal rather than a gatekeeper
  if (isCodeRound && codeLines >= 8) base += 0.5;
  if (isCodeRound && codeLines >= 20) base += 0.3;
  if (followUpHistory.some((f) => (f.answer || '').trim().length > 20)) base += 0.55;
  base += keywordRatio * 3.3;
  if (hasEdgeCases) base += 0.5;
  if (hasComplexity && isCodeRound) base += 0.55;
  if (hasTradeoffs) base += 0.35;
  if (roundType === 'behavioral' && hasStar) base += 0.65;
  const hasTests = testResults && Number(testResults.total) > 0;
  if (hasTests) {
    const passRate = testResults.passed / testResults.total;
    base += passRate * 1.1 - (hasStrongApproach ? 0.25 : 0.6) * (1 - passRate);
  }
  base -= Math.min(hintsUsed, 2) * 0.35;

  const overallScore = Number(clamp(base, 1.5, 9.6).toFixed(1));

  // Build individual rubric scores around overallScore with realistic variance
  const rubricBreakdown = rubricWeights.map((dim) => {
    let delta = 0;
    if (dim.key === 'complexity') delta = hasComplexity ? 0.5 : -0.9;
    if (dim.key === 'edge_cases' || dim.key === 'reliability') delta = hasEdgeCases ? 0.4 : -0.7;
    if (dim.key === 'code_quality') {
      delta = codeLines >= 12 ? 0.4 : hasStrongApproach ? 0.0 : -0.6;
    }
    if (dim.key === 'communication' || dim.key === 'structure') delta = hasStructure ? 0.4 : -0.6;
    if (dim.key === 'impact') delta = hasStar ? 0.5 : -0.9;
    if (dim.key === 'depth' || dim.key === 'design') delta = keywordRatio >= 0.4 ? 0.4 : -0.6;
    const score = Number(clamp(overallScore + delta, 1.0, 9.8).toFixed(1));
    return {
      key: dim.key,
      label: dim.label,
      weight: dim.weight,
      score,
      note:
        dim.key === 'code_quality' && hasStrongApproach && codeLines < 8
          ? 'Skipped full code — no penalty since your approach covered the core logic.'
          : score >= 7.5
          ? 'Solid coverage of expected engineering concepts.'
          : score >= 5.5
          ? 'Partial signal; sharpen precision and concrete trade-offs.'
          : 'Missing key expected details for this role bar.',
    };
  });

  const strengths = [];
  if (hasStrongApproach && codeLines < 8) {
    strengths.push('Approach alone covered the majority of core concepts, complexity, and edge cases — coding kept optional.');
  }
  if (hasTests && testResults.passed === testResults.total) {
    strengths.push(`All ${testResults.passed}/${testResults.total} sandboxed JavaScript test cases passed.`);
  } else if (hasTests && testResults.passed > 0) {
    strengths.push(`Passed ${testResults.passed}/${testResults.total} sandboxed JavaScript test cases.`);
  }
  if (matchedKeywords.length >= 3) {
    strengths.push(`Addressed core technical concepts including: ${matchedKeywords.slice(0, 5).join(', ')}.`);
  }
  if (isCodeRound && codeLines >= 12) {
    strengths.push(`Added concrete implementation code (${codeLines} non-empty lines) as extra verification.`);
  }
  if (hasComplexity && isCodeRound) {
    strengths.push('Explicitly discussed algorithmic time/space complexity.');
  }
  if (hasEdgeCases) {
    strengths.push('Demonstrated awareness of edge cases, failure modes, or boundary conditions.');
  }
  if (followUpHistory.length > 0) {
    strengths.push(`Engaged with ${followUpHistory.length} interviewer follow-up probe${followUpHistory.length > 1 ? 's' : ''}.`);
  }
  if (strengths.length === 0) {
    strengths.push('Submitted an initial response covering the basic direction of the problem.');
  }

  const gaps = [];
  if (hasTests && testResults.passed < testResults.total) {
    gaps.push(`Failed ${testResults.total - testResults.passed} of ${testResults.total} unit tests — check boundary inputs and return format.`);
  }
  if (isCodeRound && !hasStrongApproach && codeLines < 8) {
    gaps.push('Deepen your step-by-step approach (data structures, complexity, edge cases) — full code is optional once your approach is clear.');
  }
  if (isCodeRound && !hasComplexity) {
    gaps.push('Missing explicit worst-case time and space complexity analysis.');
  }
  if (missedKeywords.length > 0) {
    gaps.push(`Important concepts not clearly covered: ${missedKeywords.slice(0, 5).join(', ')}.`);
  }
  if (!hasEdgeCases) {
    gaps.push('Walk through failure modes, boundary inputs, concurrency, or degraded states explicitly.');
  }
  if (roundType === 'behavioral' && !hasStar) {
    gaps.push('Anchor stories with explicit STAR framing and quantified before/after metrics.');
  }
  if (hintsUsed > 0) {
    gaps.push(`Unlocked ${hintsUsed} progressive hint${hintsUsed > 1 ? 's' : ''}; aim to derive these invariants independently.`);
  }

  const improvements = [
    'Open with clarifying questions, assumptions, and concrete constraints before diving into the solution.',
    isCodeRound
      ? 'Walk through one normal case and one edge case with your approach (writing full code is optional).'
      : 'State explicit trade-offs (alternatives rejected + why) to signal stronger engineering judgment.',
    'Connect a free Gemini, Groq, or OpenRouter key (or OpenAI/Claude) in AI Settings for deeper custom approach & code reviews.',
  ];

  const codeReview = isCodeRound
    ? codeLines > 0
      ? `Rubric scan detected ${codeLines} lines of code (bonus verification). Enable Live AI Judging in Settings for line-by-line bug detection and refactor suggestions.`
      : hasStrongApproach
      ? 'Approach-first pass: full code was skipped, which is fine because your explanation already covered the majority of core concepts and trade-offs.'
      : 'No implementation code was submitted. You can pass with a clear, detailed approach alone — or optionally add code/pseudocode.'
    : 'Architecture/design scratchpad evaluated qualitatively for structural clarity and completeness.';

  const verdict = verdictFromScore(overallScore);

  return {
    overallScore,
    verdict,
    summary: `Scored ${overallScore}/10 (${verdict}) on the ${role?.label || 'Software Engineer'} rubric using local rubric analysis. Matched ${matchedKeywords.length}/${expected.length || 1} core rubric signals.`,
    rubricBreakdown,
    strengths: strengths.slice(0, 4),
    gaps: gaps.slice(0, 4),
    improvements,
    codeReview,
    followUpPerformance:
      followUpHistory.length > 0
        ? `Answered ${followUpHistory.length} follow-up question${followUpHistory.length > 1 ? 's' : ''}. Add sharper concrete numbers and failure handling in follow-ups.`
        : 'Skipped interactive follow-ups. Responding to follow-ups strongly boosts your hire calibration signal.',
    referenceApproach: question?.referenceApproach || '',
    engine: 'rubric-fallback',
    notice: 'Evaluated using built-in rubric engine (no API key configured). Add a free Gemini, Groq, or OpenRouter key (or OpenAI/Claude) in Settings for live AI code & answer judging.',
  };
}

export function fallbackEvaluateFinal({ session, roundEvaluations = [] }) {
  const scores = roundEvaluations.map((r) => Number(r.overallScore) || 0);
  const avg10 = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const overallScore100 = Math.round(avg10 * 10);
  const avgRounded = Number(avg10.toFixed(1));
  const verdict = verdictFromScore(avgRounded);

  const calibratedLevel =
    avgRounded >= 8.2
      ? `Strong ${session.roleLabel} — Ready to stretch one level higher`
      : avgRounded >= 6.8
      ? `Meets ${session.roleLabel} Hiring Bar`
      : avgRounded >= 5.4
      ? `Borderline ${session.roleLabel} — Targeted prep needed`
      : `Below ${session.roleLabel} Bar — Strengthen fundamentals first`;

  const weakest = [...roundEvaluations].sort((a, b) => a.overallScore - b.overallScore)[0];
  const strongest = [...roundEvaluations].sort((a, b) => b.overallScore - a.overallScore)[0];

  const allGaps = roundEvaluations.flatMap((r) => r.gaps || []);
  const allStrengths = roundEvaluations.flatMap((r) => r.strengths || []);

  const dimensionTotals = new Map();
  roundEvaluations.forEach((ev) => {
    (ev.rubricBreakdown || []).forEach((item) => {
      const prev = dimensionTotals.get(item.label) || { sum: 0, count: 0 };
      dimensionTotals.set(item.label, { sum: prev.sum + item.score, count: prev.count + 1 });
    });
  });

  const competencyScores = [...dimensionTotals.entries()].map(([label, v]) => ({
    label,
    score: Number((v.sum / v.count).toFixed(1)),
  }));

  return {
    overallScore: overallScore100,
    scoreOutOf10: avgRounded,
    verdict,
    calibratedLevel,
    executiveSummary:
      roundEvaluations.length === 1
        ? `In your single-round ${session.companyTrackLabel} ${session.roleLabel} (${session.domainLabel}) practice (${strongest?.roundLabel || 'Round 1'}), you scored ${avgRounded}/10 (${verdict}). Review the gaps below or run the full multi-round loop for a complete hiring calibration.`
        : `Across ${roundEvaluations.length} rounds in the ${session.companyTrackLabel} ${session.roleLabel} (${session.domainLabel}) loop, you averaged ${avgRounded}/10 (${verdict}). Strongest signal came from ${strongest?.roundLabel || 'your best round'} (${strongest?.overallScore ?? avgRounded}/10), while ${weakest?.roundLabel || 'the lowest round'} (${weakest?.overallScore ?? avgRounded}/10) offers the biggest leverage before your real interview.`,
    topStrengths: allStrengths.slice(0, 4),
    criticalGaps: allGaps.slice(0, 4),
    competencyScores,
    sevenDayPlan: [
      { day: 'Day 1–2', focus: weakest ? `Deep drill: ${weakest.roundLabel}` : 'Core Weak Area Review', action: 'Re-solve this prompt from scratch without hints, writing clean executable code + full complexity proof.' },
      { day: 'Day 3–4', focus: `${session.domainLabel} Internals & Patterns`, action: 'Practice 2 timed domain-specific problems mimicking your target company loop constraints.' },
      { day: 'Day 5', focus: 'Edge Cases & Written Clarity', action: 'Write explicit constraint checks, failure modes, and dry-run traces before coding.' },
      { day: 'Day 6', focus: 'Behavioral STAR Quantification', action: 'Draft 4 crisp STAR stories with concrete before/after metrics and systemic guardrails.' },
      { day: 'Day 7', focus: 'Full Timed Retake Loop', action: 'Connect a Live AI key and run a fresh full loop end-to-end under realistic round timers.' },
    ],
    engine: 'rubric-fallback',
  };
}
