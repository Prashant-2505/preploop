import {
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Layers,
  ListChecks,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Rows2,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EXPLAIN_CODE_LANGS } from '../data/explainOfflineDsa';
import { getCustomRunnerConfig } from '../utils/dsaTraceEngines';
import { ContainerWaterStage } from './ContainerWaterStage';
import { LinkedListYStage } from './LinkedListYStage';

const SPEEDS = [
  { label: '0.5×', ms: 3200 },
  { label: '1×', ms: 1900 },
  { label: '1.5×', ms: 1200 },
  { label: '2×', ms: 750 },
];

function pointerColorClass(name = '') {
  const n = name.toLowerCase();
  if (n.includes('match') || n.includes('best')) return 'ptr-match';
  if (n.includes('mid') || n.includes('write') || n.includes('pb')) return 'ptr-mid';
  if (n.includes('hi') || n.includes('r') || n.includes('j')) return 'ptr-right';
  return 'ptr-default';
}

function tierLabel(tier = '', idx = 0, total = 1) {
  if (tier === 'brute') return 'Brute Force';
  if (tier === 'optimal') return 'Optimal';
  if (tier === 'better') return 'Better';
  if (idx === 0 && total >= 2) return 'Brute Force';
  if (idx === total - 1) return 'Optimal';
  return 'Better';
}

function renderSimpleInline(text = '') {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      const subParts = inner.split(/(`[^`]+`)/g);
      return (
        <strong key={idx}>
          {subParts.map((sp, si) =>
            sp.startsWith('`') && sp.endsWith('`') ? <code key={si}>{sp.slice(1, -1)}</code> : sp
          )}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) return <code key={idx}>{part.slice(1, -1)}</code>;
    return <span key={idx}>{part}</span>;
  });
}

function hasAnyCode(codeMap) {
  return Boolean(
    codeMap &&
      Object.values(codeMap).some((v) => typeof v === 'string' && v.trim().length > 0)
  );
}

export function DsaDryRunAnimator({
  lesson,
  selectedApproachIdx = 0,
  onSelectApproach,
  isLiveAi = false,
  onGenerateApproachDryRun,
  onGenerateExtraExample,
  approachLoading = false,
  extraExampleLoading = false,
}) {
  const approaches = useMemo(
    () => (Array.isArray(lesson?.approaches) ? lesson.approaches : []),
    [lesson]
  );

  const safeApIdx =
    approaches.length > 0
      ? Math.min(Math.max(0, selectedApproachIdx), approaches.length - 1)
      : 0;
  const activeApproach = approaches[safeApIdx] || null;
  const runnerConfig = useMemo(() => getCustomRunnerConfig(lesson?.id), [lesson?.id]);

  // Custom user examples generated locally via deterministic engines (keyed by approach index)
  const [customExamplesByAp, setCustomExamplesByAp] = useState({});
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customFields, setCustomFields] = useState(() => {
    const init = {};
    (runnerConfig?.fields || []).forEach((f) => {
      init[f.key] = f.defaultVal || '';
    });
    return init;
  });
  const [customAiInput, setCustomAiInput] = useState('');
  const [customError, setCustomError] = useState('');

  const isLastApproach = approaches.length === 0 || safeApIdx === approaches.length - 1;
  const approachCode = useMemo(() => {
    if (hasAnyCode(activeApproach?.code)) return activeApproach.code;
    if (isLastApproach && hasAnyCode(lesson?.code)) return lesson.code;
    return {};
  }, [activeApproach, isLastApproach, lesson]);

  const baseExamples = useMemo(() => {
    if (Array.isArray(activeApproach?.examples) && activeApproach.examples.length > 0) {
      return activeApproach.examples;
    }
    if (isLastApproach && Array.isArray(lesson?.examples) && lesson.examples.length > 0) {
      return lesson.examples;
    }
    return [];
  }, [activeApproach, isLastApproach, lesson]);

  const examples = useMemo(
    () => [...baseExamples, ...(customExamplesByAp[safeApIdx] || [])],
    [baseExamples, customExamplesByAp, safeApIdx]
  );

  const [exIdx, setExIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [lang, setLang] = useState('pseudocode');
  const [copied, setCopied] = useState(false);
  const [layout, setLayout] = useState(() =>
    ['dsa-intersection-ll', 'dsa-container-water'].includes(lesson?.id) ? 'stack' : 'split'
  ); // 'split' | 'stack'
  const [viewMode, setViewMode] = useState('visual'); // 'visual' | 'table'

  const codeScrollRef = useRef(null);

  const safeExIdx = Math.min(Math.max(0, exIdx), Math.max(0, examples.length - 1));
  const example = examples[safeExIdx] || null;
  const steps = useMemo(() => (Array.isArray(example?.steps) ? example.steps : []), [example]);
  const safeStepIdx = Math.min(Math.max(0, stepIdx), Math.max(0, steps.length - 1));
  const step = steps[safeStepIdx] || null;
  const prevStep = safeStepIdx > 0 ? steps[safeStepIdx - 1] : null;

  useEffect(() => {
    if (!playing || steps.length <= 1) return undefined;
    const id = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, SPEEDS[speedIdx].ms);
    return () => clearInterval(id);
  }, [playing, speedIdx, steps.length]);

  const codeString =
    approachCode?.[lang] ||
    approachCode?.pseudocode ||
    approachCode?.javascript ||
    approachCode?.cpp ||
    approachCode?.java ||
    approachCode?.python ||
    '';
  const codeLines = useMemo(() => (codeString ? String(codeString).split('\n') : []), [codeString]);

  const activeLineRaw =
    typeof step?.line === 'number'
      ? step.line
      : step?.line?.[lang] ?? step?.line?.pseudocode ?? 0;
  const activeLineNum = Math.min(Math.max(0, Number(activeLineRaw) || 0), codeLines.length);

  // Smoothly scroll ONLY the code panel to keep active highlighted line visible
  useEffect(() => {
    const container = codeScrollRef.current;
    if (!container || !activeLineNum) return;
    const lineEl = container.querySelector(`[data-line="${activeLineNum}"]`);
    if (!lineEl) return;
    const top = lineEl.offsetTop;
    const bottom = top + lineEl.offsetHeight;
    if (top < container.scrollTop + 24 || bottom > container.scrollTop + container.clientHeight - 24) {
      container.scrollTo({
        top: Math.max(0, top - container.clientHeight / 2 + 12),
        behavior: 'smooth',
      });
    }
  }, [activeLineNum, lang, safeApIdx, safeExIdx]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const switchApproach = (idx) => {
    setPlaying(false);
    setExIdx(0);
    setStepIdx(0);
    setCustomError('');
    onSelectApproach?.(idx);
  };

  const handleRunCustomExample = async (e) => {
    e?.preventDefault?.();
    setCustomError('');
    if (runnerConfig) {
      try {
        const generated = runnerConfig.run(customFields, safeApIdx);
        if (!generated || !generated.steps?.length) {
          setCustomError('Could not generate steps for those inputs. Check your numbers and try again.');
          return;
        }
        const tagged = { ...generated, isExactTrace: true };
        const nextIndex = baseExamples.length + (customExamplesByAp[safeApIdx]?.length || 0);
        setCustomExamplesByAp((prev) => ({
          ...prev,
          [safeApIdx]: [...(prev[safeApIdx] || []), tagged],
        }));
        setPlaying(false);
        setExIdx(nextIndex);
        setStepIdx(0);
        setViewMode('visual');
        setShowCustomForm(false);
      } catch (err) {
        setCustomError(err?.message || 'Invalid input format.');
      }
      return;
    }

    // Custom AI problem fallback
    const clean = customAiInput.trim();
    if (!clean) {
      setCustomError('Enter an input example first, e.g. nums = [3, 1, 4, 2], k = 5');
      return;
    }
    if (!isLiveAi || !onGenerateExtraExample) {
      setCustomError('Connect a free AI key in Settings to dry-run custom inputs on AI-generated problems.');
      return;
    }
    const ok = await onGenerateExtraExample(safeApIdx, clean);
    if (ok) {
      setCustomAiInput('');
      setShowCustomForm(false);
      setPlaying(false);
      setStepIdx(0);
    }
  };

  const handleKeyDown = (e) => {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') return;
    if (steps.length <= 1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPlaying(false);
      setStepIdx((i) => Math.min(steps.length - 1, i + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPlaying(false);
      setStepIdx((i) => Math.max(0, i - 1));
    } else if (e.key === ' ') {
      e.preventDefault();
      if (safeStepIdx >= steps.length - 1 && !playing) {
        setStepIdx(0);
        setPlaying(true);
      } else {
        setPlaying((p) => !p);
      }
    }
  };

  const isWaterStage = Boolean(step?.waterState || example?.visualType === 'water');
  const isYLinkedList = Boolean(step?.yState || example?.visualType === 'y-linkedlist');
  const isFlatLinkedList =
    !isYLinkedList &&
    !isWaterStage &&
    (example?.visualType === 'linkedlist' ||
      (Array.isArray(example?.array) &&
        example.array.some((x) => typeof x === 'string' && /->|→|^[A-Z]\d\(/i.test(x))));

  const isExactEngine = Boolean(
    example?.isExactTrace || step?.yState || step?.waterState || (runnerConfig && !lesson?.generatedByAi)
  );

  const displayArray = Array.isArray(step?.array)
    ? step.array
    : Array.isArray(example?.array)
      ? example.array
      : [];

  const pointersByIdx = {};
  const nullPointers = [];
  const otherPointers = [];
  if (!isYLinkedList) {
    Object.entries(step?.pointers || {}).forEach(([name, idx]) => {
      if (idx === 'null' || idx === null || idx === undefined || idx === -1) {
        nullPointers.push(name);
      } else if (typeof idx === 'number' && idx >= 0 && idx < displayArray.length) {
        if (!pointersByIdx[idx]) pointersByIdx[idx] = [];
        pointersByIdx[idx].push(name);
      } else if (typeof idx === 'string' && idx.trim()) {
        otherPointers.push(`${name}: ${idx}`);
      }
    });
  }

  const hasStepData = Boolean(example && step);
  const canShowNullSlot = isFlatLinkedList || nullPointers.length > 0;

  return (
    <section
      id="dsa-animator-shell"
      className="dsa-animator-card"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Interactive DSA Dry-Run Animator"
    >
      {/* 1. Approach Selector Bar */}
      {approaches.length > 0 && (
        <div className="dsa-approach-switcher">
          <div className="dsa-approach-switcher-head">
            <span className="spec-label" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Layers size={12} /> Select Approach to Inspect &amp; Animate
            </span>
            <span className="dsa-hint-inline">
              Switch anytime between Brute Force &amp; Optimal — updates theory, code &amp; dry run
            </span>
          </div>
          <div className="dsa-approach-tabs" role="tablist" aria-label="Select algorithm approach">
            {approaches.map((ap, idx) => {
              const active = idx === safeApIdx;
              const badge = tierLabel(ap.tier, idx, approaches.length);
              const apHasTrace =
                (Array.isArray(ap.examples) && ap.examples.length > 0) ||
                (idx === approaches.length - 1 && Array.isArray(lesson?.examples) && lesson.examples.length > 0);
              return (
                <button
                  key={`${ap.name}-${idx}`}
                  id={`dsa-approach-tab-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`dsa-approach-tab tier-${ap.tier || 'better'} ${active ? 'active' : ''}`}
                  onClick={() => switchApproach(idx)}
                >
                  <span className="dsa-ap-tab-top">
                    <span className="dsa-ap-tier-badge">{badge}</span>
                    {!apHasTrace && <span className="dsa-ap-gen-dot" title="Click to generate dry run">AI</span>}
                  </span>
                  <strong className="dsa-ap-tab-name">{ap.name}</strong>
                  <span className="dsa-ap-tab-comp">
                    T: {ap.time} · S: {ap.space}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Selected Approach Mini-Theory Strip */}
      {activeApproach && (
        <div className="dsa-ap-theory-box">
          <div className="dsa-ap-theory-head">
            <div>
              <strong>{activeApproach.name}</strong>
              <span className="dsa-ap-theory-comp">
                Time: <code>{activeApproach.time}</code> · Space: <code>{activeApproach.space}</code>
              </span>
            </div>
            {isLiveAi && onGenerateApproachDryRun && !runnerConfig && (
              <button
                id="dsa-regenerate-approach-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onGenerateApproachDryRun(safeApIdx)}
                disabled={approachLoading}
              >
                <Sparkles size={13} />
                {approachLoading ? 'Generating…' : hasStepData ? 'Refresh Deep Dry Run' : 'Generate Dry Run'}
              </button>
            )}
          </div>
          {activeApproach.intuition && (
            <p className="dsa-ap-theory-text">{renderSimpleInline(activeApproach.intuition)}</p>
          )}
          {(activeApproach.howItWorks?.length > 0 || activeApproach.whyItWorks || activeApproach.tradeoffs) && (
            <div className="dsa-ap-theory-grid">
              {activeApproach.howItWorks?.length > 0 && (
                <div className="dsa-ap-theory-col">
                  <span className="spec-label">How It Works</span>
                  <ol className="dsa-ap-list">
                    {activeApproach.howItWorks.map((line, i) => (
                      <li key={i}>{renderSimpleInline(line)}</li>
                    ))}
                  </ol>
                </div>
              )}
              {(activeApproach.whyItWorks || activeApproach.tradeoffs) && (
                <div className="dsa-ap-theory-col">
                  {activeApproach.whyItWorks && (
                    <div style={{ marginBottom: activeApproach.tradeoffs ? 8 : 0 }}>
                      <span className="spec-label">Why It Works (Invariant)</span>
                      <p className="dsa-ap-note">{renderSimpleInline(activeApproach.whyItWorks)}</p>
                    </div>
                  )}
                  {activeApproach.tradeoffs && (
                    <div>
                      <span className="spec-label">Trade-offs</span>
                      <p className="dsa-ap-note">{renderSimpleInline(activeApproach.tradeoffs)}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. Empty Approach CTA */}
      {!hasStepData && (
        <div className="dsa-empty-approach-box">
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-primary)' }}>
            <strong>No step-by-step dry run generated yet for &ldquo;{activeApproach?.name || 'this approach'}&rdquo;.</strong>
          </p>
          <p style={{ margin: '4px 0 12px', fontSize: 12.5, color: 'var(--ink-secondary)' }}>
            {isLiveAi
              ? 'Generate dedicated 6-language code + 2 animated dry-run examples for this exact approach in one click.'
              : 'Connect a free Gemini, Groq, or OpenRouter key in AI Settings to generate a live dry run for this approach — or switch to another tab to animate immediately.'}
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {isLiveAi && onGenerateApproachDryRun && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onGenerateApproachDryRun(safeApIdx)}
                disabled={approachLoading}
              >
                <Sparkles size={13} />
                {approachLoading ? 'Generating Dry Run…' : `Generate Dry Run for ${activeApproach?.name || 'Approach'}`}
              </button>
            )}
            {approaches.length > 1 && safeApIdx !== approaches.length - 1 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => switchApproach(approaches.length - 1)}
              >
                View Optimal Dry Run →
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4. Dry-Run Examples + Custom Input Runner + View/Layout Controls */}
      {hasStepData && (
        <>
          <div className="dsa-ex-bar">
            <div className="dsa-ex-left">
              <span className="spec-label" style={{ margin: 0, marginRight: 4 }}>Examples</span>
              {examples.map((ex, i) => (
                <button
                  key={`${ex.label || 'ex'}-${i}`}
                  id={`dsa-ex-btn-${i}`}
                  type="button"
                  className={`bank-cat-pill ${i === safeExIdx ? 'active' : ''}`}
                  onClick={() => { setPlaying(false); setExIdx(i); setStepIdx(0); }}
                >
                  {ex.label || `Example ${i + 1}`}
                </button>
              ))}
              <button
                id="dsa-custom-input-toggle-btn"
                type="button"
                className={`bank-cat-pill dsa-add-ex-pill ${showCustomForm ? 'active' : ''}`}
                onClick={() => { setShowCustomForm((s) => !s); setCustomError(''); }}
              >
                {showCustomForm ? <X size={12} /> : <Pencil size={12} />}
                {showCustomForm ? 'Close' : 'Try Your Own Example'}
              </button>
              {isLiveAi && onGenerateExtraExample && !runnerConfig && (
                <button
                  id="dsa-add-example-btn"
                  type="button"
                  className="bank-cat-pill dsa-add-ex-pill"
                  onClick={() => onGenerateExtraExample(safeApIdx)}
                  disabled={extraExampleLoading}
                >
                  <Plus size={12} />
                  {extraExampleLoading ? 'Adding…' : 'AI Edge Case'}
                </button>
              )}
            </div>

            <div className="dsa-toolbar-right">
              <div className="dsa-seg-group" role="group" aria-label="Dry-run view mode">
                <button
                  id="dsa-view-visual-btn"
                  type="button"
                  className={`dsa-seg-btn ${viewMode === 'visual' ? 'active' : ''}`}
                  onClick={() => setViewMode('visual')}
                >
                  <ListChecks size={13} /> Visual
                </button>
                <button
                  id="dsa-view-table-btn"
                  type="button"
                  className={`dsa-seg-btn ${viewMode === 'table' ? 'active' : ''}`}
                  onClick={() => setViewMode('table')}
                >
                  <Table2 size={13} /> Trace Table
                </button>
              </div>
              {viewMode === 'visual' && (
                <div className="dsa-seg-group dsa-layout-toggle" role="group" aria-label="Panel layout">
                  <button
                    id="dsa-layout-split-btn"
                    type="button"
                    className={`dsa-seg-btn ${layout === 'split' ? 'active' : ''}`}
                    onClick={() => setLayout('split')}
                    title="Side-by-side layout"
                  >
                    <Columns2 size={13} />
                  </button>
                  <button
                    id="dsa-layout-stack-btn"
                    type="button"
                    className={`dsa-seg-btn ${layout === 'stack' ? 'active' : ''}`}
                    onClick={() => setLayout('stack')}
                    title="Stacked full-width layout"
                  >
                    <Rows2 size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Inline Custom Example Runner Form */}
          {showCustomForm && (
            <form id="dsa-custom-example-form" className="dsa-custom-form" onSubmit={handleRunCustomExample}>
              <div className="dsa-custom-form-head">
                <strong>{runnerConfig ? runnerConfig.label : 'Dry-Run Your Own Input (Live AI)'}</strong>
                <span className="dsa-hint-inline">
                  {runnerConfig
                    ? 'Runs our exact JavaScript tracer — 100% accurate, zero API key needed.'
                    : 'Sends your exact input to your connected AI model to trace step-by-step.'}
                </span>
              </div>
              {runnerConfig ? (
                <div className="dsa-custom-fields-grid">
                  {runnerConfig.fields.map((f) => (
                    <label key={f.key} className="dsa-custom-field">
                      <span className="spec-label" style={{ margin: 0 }}>{f.label}</span>
                      <input
                        id={`dsa-custom-field-${f.key}`}
                        type="text"
                        className="form-input"
                        style={{ fontSize: 13, padding: '7px 10px', fontFamily: 'var(--font-mono)' }}
                        placeholder={f.placeholder}
                        value={customFields[f.key] ?? ''}
                        onChange={(e) => setCustomFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      />
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  id="dsa-custom-ai-input"
                  type="text"
                  className="form-input"
                  style={{ fontSize: 13, fontFamily: 'var(--font-mono)' }}
                  placeholder="e.g. nums = [3, 1, 4, 1, 5], k = 2"
                  value={customAiInput}
                  onChange={(e) => setCustomAiInput(e.target.value)}
                />
              )}
              {customError && <div className="dsa-custom-err">{customError}</div>}
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCustomForm(false)}>
                  Cancel
                </button>
                <button
                  id="dsa-run-custom-btn"
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={extraExampleLoading}
                >
                  <Play size={12} />
                  {extraExampleLoading ? 'Tracing…' : 'Run My Example'}
                </button>
              </div>
            </form>
          )}

          {/* I/O Summary Bar + Honest Engine Badge */}
          <div className="dsa-io-summary">
            <span className="dsa-io-item"><strong>In:</strong> <code>{example.inputText}</code></span>
            <span className="dsa-io-item"><strong>Out:</strong> <code>{example.outputText}</code></span>
            <span
              className={`dsa-engine-pill ${isExactEngine ? 'is-exact' : 'is-ai'}`}
              title={
                isExactEngine
                  ? 'Every step, pointer, variable, and line highlight was executed deterministically by PrepLoop’s JS tracer.'
                  : 'AI-generated frames: smaller/free models can occasionally misalign line numbers or pointers. Use a frontier model (Gemini Pro / GPT-4o / Claude) for higher accuracy.'
              }
            >
              {isExactEngine ? '✓ Exact Code Tracer' : 'AI-Generated Trace'}
            </span>
          </div>

          {/* 5A. TRACE TABLE VIEW */}
          {viewMode === 'table' && (
            <div id="dsa-trace-table-wrap" className="dsa-trace-table-wrap">
              <table className="dsa-trace-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Line</th>
                    <th>Step</th>
                    <th>Variables</th>
                    <th>{step.auxTitle || 'State'}</th>
                    <th>What Happened</th>
                  </tr>
                </thead>
                <tbody>
                  {steps.map((st, idx) => {
                    const active = idx === safeStepIdx;
                    const lineNo =
                      typeof st?.line === 'number'
                        ? st.line
                        : st?.line?.[lang] ?? st?.line?.pseudocode ?? '-';
                    const varText = Object.entries(st.vars || {})
                      .map(([k, v]) => `${k}=${String(v)}`)
                      .join(', ') || '—';
                    const auxText = Array.isArray(st.auxItems) && st.auxItems.length
                      ? st.auxItems.join(' · ')
                      : '—';
                    return (
                      <tr
                        key={idx}
                        className={active ? 'active' : ''}
                        onClick={() => { setPlaying(false); setStepIdx(idx); setViewMode('visual'); }}
                        title="Click to jump to this step in Visual mode"
                      >
                        <td className="mono">{idx + 1}</td>
                        <td className="mono">L{lineNo}</td>
                        <td><strong>{st.actionTitle || `Step ${idx + 1}`}</strong></td>
                        <td className="mono-wrap">{varText}</td>
                        <td className="mono-wrap">{auxText}</td>
                        <td>{renderSimpleInline(st.narration)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* 5B. ANIMATED VISUAL + CODE SPLIT */}
          {viewMode === 'visual' && (
            <div className={`dsa-animator-grid ${layout === 'stack' ? 'is-stacked' : ''}`}>
              {/* Left: Visual Stage + Clear Step Narration + Variables + Controls */}
              <div className="dsa-visual-pane">
                <div className="dsa-pane-head">
                  <span className="spec-label" style={{ margin: 0 }}>
                    {isWaterStage
                      ? 'Two-Pointer Water Container Visualizer'
                      : isYLinkedList
                        ? 'Y-Shaped Linked Lists'
                        : isFlatLinkedList
                          ? 'Linked List Dry Run'
                          : 'Visual Dry Run'}
                  </span>
                  <span className="dsa-step-counter">
                    Step {safeStepIdx + 1} / {steps.length} · ← / → / Space
                  </span>
                </div>

                {/* Step Jump Progress Bar */}
                <div className="dsa-step-dots" role="group" aria-label="Jump to dry-run step">
                  {steps.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`dsa-step-dot ${i === safeStepIdx ? 'active' : i < safeStepIdx ? 'past' : ''}`}
                      onClick={() => { setPlaying(false); setStepIdx(i); }}
                      title={`Jump to step ${i + 1}`}
                      aria-label={`Jump to step ${i + 1}`}
                    />
                  ))}
                </div>

                {/* Stage: Water Bars OR True Y-Shaped Linked List OR Array/Flat Cells */}
                {isWaterStage ? (
                  <ContainerWaterStage waterState={step.waterState} />
                ) : isYLinkedList ? (
                  <LinkedListYStage yState={step.yState} />
                ) : (
                  displayArray.length > 0 && (
                    <div className="dsa-array-scroll">
                      <div
                        className={`dsa-array-row ${isFlatLinkedList ? 'is-linkedlist' : ''}`}
                        role="list"
                        aria-label="Animated elements"
                      >
                        {displayArray.map((val, idx) => {
                          const cellState = step.states?.[idx] || step.states?.[String(idx)] || 'idle';
                          const ptrs = pointersByIdx[idx] || [];
                          return (
                            <div key={idx} className="dsa-node-segment" role="listitem">
                              <div className="dsa-cell-wrap">
                                <div className="dsa-ptr-slot">
                                  {ptrs.map((p) => (
                                    <span key={p} className={`dsa-ptr-badge ${pointerColorClass(p)}`}>
                                      {p} ↓
                                    </span>
                                  ))}
                                </div>
                                <div
                                  className={`dsa-cell state-${cellState} ${String(val).length > 4 ? 'is-wide' : ''}`}
                                  title={String(val)}
                                >
                                  {String(val)}
                                </div>
                                <span className="dsa-cell-idx">{isFlatLinkedList ? `node ${idx}` : idx}</span>
                              </div>
                              {isFlatLinkedList && idx < displayArray.length - 1 && (
                                <span className="dsa-ll-arrow" aria-hidden="true">→</span>
                              )}
                            </div>
                          );
                        })}

                        {canShowNullSlot && (
                          <div className="dsa-node-segment">
                            {isFlatLinkedList && displayArray.length > 0 && (
                              <span className="dsa-ll-arrow" aria-hidden="true">→</span>
                            )}
                            <div className="dsa-cell-wrap">
                              <div className="dsa-ptr-slot">
                                {nullPointers.map((p) => (
                                  <span key={p} className={`dsa-ptr-badge ${pointerColorClass(p)}`}>
                                    {p} ↓
                                  </span>
                                ))}
                              </div>
                              <div className={`dsa-cell dsa-cell-null ${nullPointers.length > 0 ? 'state-active' : ''}`}>
                                null
                              </div>
                              <span className="dsa-cell-idx">end</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                )}

                {otherPointers.length > 0 && (
                  <div className="dsa-other-ptrs">
                    {otherPointers.map((txt, i) => (
                      <span key={i} className="dsa-var-chip">{txt}</span>
                    ))}
                  </div>
                )}

                {/* Legend (water stage renders its own Green/Blue/Grey legend) */}
                {!isWaterStage && (
                  <div className="dsa-legend">
                    <span><i className="leg-dot active" /> Active</span>
                    <span><i className="leg-dot match" /> Match / Best</span>
                    <span><i className="leg-dot visited" /> Saved / Visited</span>
                    <span><i className="leg-dot discard" /> Skipped / Done</span>
                  </div>
                )}

                {/* Clear Headline + Plain-English Narration */}
                <div id="dsa-step-narration" className="dsa-narration-card">
                  <div className="dsa-narration-head">
                    <span className="dsa-step-pill">Step {safeStepIdx + 1}</span>
                    <strong>{step.actionTitle || `Executing Line ${activeLineNum || '—'}`}</strong>
                  </div>
                  <p className="dsa-narration-body">{renderSimpleInline(step.narration)}</p>
                </div>

                {/* Variables (with old -> new diff!) + Auxiliary Structure */}
                <div className="dsa-state-grid">
                  <div className="dsa-mini-box">
                    <span className="spec-label">Live Variables</span>
                    <div className="dsa-vars-list">
                      {Object.entries(step.vars || {}).length > 0 ? (
                        Object.entries(step.vars || {}).map(([k, v]) => {
                          const prevVal = prevStep?.vars?.[k];
                          const changed = prevStep && prevVal !== undefined && String(prevVal) !== String(v);
                          return (
                            <span key={k} className={`dsa-var-chip ${changed ? 'is-changed' : ''}`}>
                              <span className="dsa-var-k">{k}:</span>{' '}
                              {changed && (
                                <span className="dsa-var-old">{String(prevVal)} → </span>
                              )}
                              <strong>{String(v)}</strong>
                            </span>
                          );
                        })
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--ink-tertiary)' }}>—</span>
                      )}
                    </div>
                  </div>
                  <div className="dsa-mini-box">
                    <span className="spec-label">{step.auxTitle || 'State'}</span>
                    <div className="dsa-vars-list">
                      {Array.isArray(step.auxItems) && step.auxItems.length > 0 ? (
                        step.auxItems.map((item, i) => (
                          <span key={i} className="dsa-aux-chip">{item}</span>
                        ))
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--ink-tertiary)' }}>(empty)</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Playback Controls */}
                <div className="explain-controls-bar">
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      id="dsa-play-btn"
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        if (safeStepIdx >= steps.length - 1 && !playing) {
                          setStepIdx(0);
                          setPlaying(true);
                        } else {
                          setPlaying((p) => !p);
                        }
                      }}
                    >
                      {playing ? <Pause size={13} /> : <Play size={13} />}
                      {playing ? 'Pause' : safeStepIdx >= steps.length - 1 ? 'Replay' : 'Play'}
                    </button>
                    <button
                      id="dsa-prev-btn"
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => { setPlaying(false); setStepIdx((i) => Math.max(0, i - 1)); }}
                      disabled={safeStepIdx === 0}
                      aria-label="Previous dry-run step"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      id="dsa-next-btn"
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => { setPlaying(false); setStepIdx((i) => Math.min(steps.length - 1, i + 1)); }}
                      disabled={safeStepIdx >= steps.length - 1}
                      aria-label="Next dry-run step"
                    >
                      <ChevronRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => { setPlaying(false); setStepIdx(0); }}
                      title="Reset dry run"
                    >
                      <RotateCcw size={13} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, steps.length - 1)}
                      value={safeStepIdx}
                      onChange={(e) => { setPlaying(false); setStepIdx(Number(e.target.value)); }}
                      aria-label="Scrub dry-run step"
                      className="explain-scrubber"
                    />
                    <select
                      className="form-select bank-select"
                      style={{ width: 'auto', minWidth: 66, fontSize: 11.5, padding: '4px 6px' }}
                      value={speedIdx}
                      onChange={(e) => setSpeedIdx(Number(e.target.value))}
                      aria-label="Dry-run speed"
                    >
                      {SPEEDS.map((s, idx) => (
                        <option key={s.label} value={idx}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Right: Multi-Language Synchronized Line-Highlighting Code Panel */}
              <div className="dsa-code-pane">
                <div className="dsa-code-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <select
                      id="explain-dsa-lang-select"
                      className="code-lang-select"
                      value={lang}
                      onChange={(e) => setLang(e.target.value)}
                      aria-label="Select code language"
                    >
                      {EXPLAIN_CODE_LANGS.map((l) => (
                        <option key={l.id} value={l.id}>{l.label}</option>
                      ))}
                    </select>
                    {activeApproach && (
                      <span className="dsa-code-ap-pill">
                        {tierLabel(activeApproach.tier, safeApIdx, approaches.length)}
                      </span>
                    )}
                  </div>
                  <button type="button" className="code-action-btn" onClick={handleCopy} disabled={!codeString}>
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                {codeLines.length > 0 ? (
                  <div
                    ref={codeScrollRef}
                    id="dsa-highlighted-code"
                    className="dsa-code-lines"
                    role="region"
                    aria-label="Highlighted code execution"
                  >
                    <div className="dsa-code-lines-inner">
                      {codeLines.map((lineText, idx) => {
                        const lineNo = idx + 1;
                        const isActive = lineNo === activeLineNum;
                        return (
                          <div
                            key={lineNo}
                            className={`dsa-code-line ${isActive ? 'active' : ''}`}
                            data-line={lineNo}
                          >
                            <span className="dsa-line-arrow" aria-hidden="true">{isActive ? '▶' : ''}</span>
                            <span className="dsa-line-no">{lineNo}</span>
                            <span className="dsa-line-text">{lineText || ' '}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="dsa-code-empty">
                    Code for this approach isn&apos;t loaded yet. Click &ldquo;Generate Dry Run&rdquo; above to produce all 6 languages.
                  </div>
                )}

                <div className="dsa-code-foot">
                  Synced with Step {safeStepIdx + 1} · Line {activeLineNum || '—'} · Switch language or approach anytime
                </div>
              </div>
            </div>
          )}

          {/* Always-visible Complete Dry-Run Table for Water Container (click any row to jump!) */}
          {viewMode === 'visual' && isWaterStage && steps.length > 0 && (
            <div className="cws-table-section">
              <span className="spec-label" style={{ margin: 0 }}>
                Complete Dry-Run Table (click any row to jump the animation)
              </span>
              <div className="dsa-trace-table-wrap">
                <table className="dsa-trace-table">
                  <thead>
                    <tr>
                      <th>Step</th>
                      <th>Left</th>
                      <th>Right</th>
                      <th>Heights</th>
                      <th>Width</th>
                      <th>Area</th>
                      <th>Max</th>
                    </tr>
                  </thead>
                  <tbody>
                    {steps.map((st, idx) => {
                      const ws = st.waterState;
                      if (!ws) return null;
                      const active = idx === safeStepIdx;
                      return (
                        <tr
                          key={idx}
                          className={active ? 'active' : ''}
                          onClick={() => { setPlaying(false); setStepIdx(idx); }}
                        >
                          <td className="mono">{idx + 1}</td>
                          <td className="mono">{ws.left}</td>
                          <td className="mono">{ws.right}</td>
                          <td className="mono">{ws.heights[ws.left]}, {ws.heights[ws.right]}</td>
                          <td className="mono">{ws.width}</td>
                          <td className="mono"><strong>{ws.area}</strong></td>
                          <td className="mono"><strong>{ws.maxWater}</strong></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
