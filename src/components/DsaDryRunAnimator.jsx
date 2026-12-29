import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EXPLAIN_CODE_LANGS } from '../data/explainOfflineDsa';

const SPEEDS = [
  { label: '0.5×', ms: 3200 },
  { label: '1×', ms: 1800 },
  { label: '1.5×', ms: 1150 },
  { label: '2×', ms: 750 },
];

function pointerColorClass(name = '') {
  const n = name.toLowerCase();
  if (n.includes('match') || n.includes('best')) return 'ptr-match';
  if (n.includes('mid') || n.includes('write')) return 'ptr-mid';
  if (n.includes('hi') || n.includes('r')) return 'ptr-right';
  return 'ptr-default';
}

function renderSimpleInline(text = '') {
  const parts = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) return <code key={idx}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={idx}>{part.slice(2, -2)}</strong>;
    return <span key={idx}>{part}</span>;
  });
}

export function DsaDryRunAnimator({ lesson }) {
  const examples = useMemo(() => (Array.isArray(lesson?.examples) ? lesson.examples : []), [lesson]);
  const [exIdx, setExIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [lang, setLang] = useState('pseudocode');
  const [copied, setCopied] = useState(false);

  const safeExIdx = Math.min(Math.max(0, exIdx), Math.max(0, examples.length - 1));
  const example = examples[safeExIdx] || null;
  const steps = useMemo(() => (Array.isArray(example?.steps) ? example.steps : []), [example]);
  const safeStepIdx = Math.min(Math.max(0, stepIdx), Math.max(0, steps.length - 1));
  const step = steps[safeStepIdx] || null;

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

  const codeString = lesson?.code?.[lang] || lesson?.code?.pseudocode || lesson?.code?.javascript || '';
  const codeLines = useMemo(() => String(codeString).split('\n'), [codeString]);
  const activeLineRaw =
    typeof step?.line === 'number'
      ? step.line
      : step?.line?.[lang] ?? step?.line?.pseudocode ?? 0;
  const activeLineNum = Math.min(Math.max(0, Number(activeLineRaw) || 0), codeLines.length);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  if (!example || !step) return null;

  const displayArray = Array.isArray(step.array) ? step.array : Array.isArray(example.array) ? example.array : [];
  const pointersByIdx = {};
  Object.entries(step.pointers || {}).forEach(([name, idx]) => {
    if (typeof idx === 'number' && idx >= 0 && idx < displayArray.length) {
      if (!pointersByIdx[idx]) pointersByIdx[idx] = [];
      pointersByIdx[idx].push(name);
    }
  });

  return (
    <section id="dsa-animator-shell" className="dsa-animator-card">
      {/* Example Switcher */}
      <div className="dsa-ex-bar">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="spec-label" style={{ margin: 0, marginRight: 4 }}>Dry-Run Examples</span>
          {examples.map((ex, i) => (
            <button
              key={ex.label || i}
              id={`dsa-ex-btn-${i}`}
              type="button"
              className={`bank-cat-pill ${i === safeExIdx ? 'active' : ''}`}
              onClick={() => { setPlaying(false); setExIdx(i); setStepIdx(0); }}
            >
              {ex.label || `Example ${i + 1}`}
            </button>
          ))}
        </div>
        <div className="dsa-io-summary">
          <span><strong>In:</strong> <code>{example.inputText}</code></span>
          <span><strong>Out:</strong> <code>{example.outputText}</code></span>
        </div>
      </div>

      {/* Main Split: Animated Stage + Synchronized Highlighted Code */}
      <div className="dsa-animator-grid">
        {/* Left: Visual Array + Pointers + Variables + Aux Structure */}
        <div className="dsa-visual-pane">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span className="spec-label" style={{ margin: 0 }}>Visual Dry Run</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
              Step {safeStepIdx + 1} / {steps.length}
            </span>
          </div>

          {/* Animated Array Cells */}
          {displayArray.length > 0 && (
            <div className="dsa-array-row" role="list" aria-label="Animated array elements">
              {displayArray.map((val, idx) => {
                const cellState = step.states?.[idx] || step.states?.[String(idx)] || 'idle';
                const ptrs = pointersByIdx[idx] || [];
                return (
                  <div key={idx} className="dsa-cell-wrap" role="listitem">
                    <div className="dsa-ptr-slot">
                      {ptrs.map((p) => (
                        <span key={p} className={`dsa-ptr-badge ${pointerColorClass(p)}`}>
                          {p} ↓
                        </span>
                      ))}
                    </div>
                    <div className={`dsa-cell state-${cellState}`}>
                      {String(val)}
                    </div>
                    <span className="dsa-cell-idx">{idx}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="dsa-legend">
            <span><i className="leg-dot active" /> Inspecting</span>
            <span><i className="leg-dot match" /> Match / Best</span>
            <span><i className="leg-dot visited" /> Visited</span>
            <span><i className="leg-dot discard" /> Skipped</span>
          </div>

          {/* Narration Callout */}
          <div id="dsa-step-narration" className="explain-stage-caption" style={{ margin: 0 }}>
            {renderSimpleInline(step.narration)}
          </div>

          {/* Variables + Auxiliary Data Structure */}
          <div className="dsa-state-grid">
            <div className="dsa-mini-box">
              <span className="spec-label">Live Variables</span>
              <div className="dsa-vars-list">
                {Object.entries(step.vars || {}).map(([k, v]) => (
                  <span key={k} className="dsa-var-chip">
                    <span className="dsa-var-k">{k}:</span> <strong>{String(v)}</strong>
                  </span>
                ))}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
            <button type="button" className="code-action-btn" onClick={handleCopy}>
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div id="dsa-highlighted-code" className="dsa-code-lines" role="region" aria-label="Highlighted code execution">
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
          <div className="dsa-code-foot">
            Active line syncs live with Step {safeStepIdx + 1} · Switch between Pseudocode, C++, Java, Python, JS &amp; Go anytime
          </div>
        </div>
      </div>
    </section>
  );
}
