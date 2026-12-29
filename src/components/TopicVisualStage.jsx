import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';

const SPEEDS = [
  { label: '0.5×', ms: 3400 },
  { label: '1×', ms: 2000 },
  { label: '1.5×', ms: 1300 },
  { label: '2×', ms: 850 },
];

export function TopicVisualStage({ steps = [] }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);

  const safeIdx = Math.min(Math.max(0, stepIdx), Math.max(0, steps.length - 1));
  const current = steps[safeIdx] || null;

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

  if (!current) return null;

  const nodes = Array.isArray(current.nodes) ? current.nodes : [];
  const activeEdge = Array.isArray(current.activeEdge) ? current.activeEdge : [];

  return (
    <section id="explain-topic-stage" className="explain-stage-card" aria-label="Animated concept visualizer">
      <div className="explain-stage-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="spec-label" style={{ margin: 0 }}>Interactive Step Animation</span>
          {current.badge && <span className="tag tag-accent">{current.badge}</span>}
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
          Step {safeIdx + 1} / {steps.length}
        </span>
      </div>

      <h3 style={{ fontSize: 17, margin: '4px 0 0' }}>{current.title}</h3>

      {/* Animated Node Pipeline */}
      <div className="explain-flow-canvas">
        {nodes.map((node, i) => {
          const isEdgeFrom = activeEdge[0] === node.id;
          const nextNode = nodes[i + 1];
          const edgeActive =
            nextNode &&
            ((activeEdge[0] === node.id && activeEdge[1] === nextNode.id) ||
              (activeEdge[0] === nextNode.id && activeEdge[1] === node.id));
          return (
            <div key={node.id || i} className="explain-flow-segment">
              <div className={`explain-node-box state-${node.state || 'idle'} ${isEdgeFrom ? 'pulse-origin' : ''}`}>
                <strong className="explain-node-label">{node.label}</strong>
                {node.sub && <span className="explain-node-sub">{node.sub}</span>}
              </div>
              {nextNode && (
                <div className={`explain-flow-arrow ${edgeActive ? 'active' : ''}`} aria-hidden="true">
                  <span className="explain-arrow-line" />
                  <span className="explain-arrow-dot" />
                  <span className="explain-arrow-tip">›</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="explain-stage-caption">{current.caption}</p>

      {/* Playback Controls */}
      <div className="explain-controls-bar">
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (safeIdx >= steps.length - 1 && !playing) {
                setStepIdx(0);
                setPlaying(true);
              } else {
                setPlaying((p) => !p);
              }
            }}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? 'Pause' : safeIdx >= steps.length - 1 ? 'Replay' : 'Play'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => { setPlaying(false); setStepIdx((i) => Math.max(0, i - 1)); }}
            disabled={safeIdx === 0}
            aria-label="Previous step"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => { setPlaying(false); setStepIdx((i) => Math.min(steps.length - 1, i + 1)); }}
            disabled={safeIdx >= steps.length - 1}
            aria-label="Next step"
          >
            <ChevronRight size={14} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => { setPlaying(false); setStepIdx(0); }}
            title="Reset animation"
          >
            <RotateCcw size={13} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="range"
            min={0}
            max={Math.max(0, steps.length - 1)}
            value={safeIdx}
            onChange={(e) => { setPlaying(false); setStepIdx(Number(e.target.value)); }}
            aria-label="Scrub animation step"
            className="explain-scrubber"
          />
          <select
            className="form-select bank-select"
            style={{ width: 'auto', minWidth: 68, fontSize: 11.5, padding: '4px 6px' }}
            value={speedIdx}
            onChange={(e) => setSpeedIdx(Number(e.target.value))}
            aria-label="Animation speed"
          >
            {SPEEDS.map((s, idx) => (
              <option key={s.label} value={idx}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
