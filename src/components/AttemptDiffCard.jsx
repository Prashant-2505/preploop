import { ArrowRight, GitCompare } from 'lucide-react';
import { useMemo, useState } from 'react';

function computeLineDiff(beforeText = '', afterText = '') {
  const a = String(beforeText || '').split('\n');
  const b = String(afterText || '').split('\n');
  const n = a.length;
  const m = b.length;

  // Guard against very large blobs
  if (n * m > 40000) {
    return [
      ...a.slice(0, 40).map((line) => ({ type: 'same', line })),
      { type: 'add', line: '… (diff truncated for very large code) …' },
    ];
  }

  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: 'same', line: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', line: a[i] });
      i += 1;
    } else {
      out.push({ type: 'add', line: b[j] });
      j += 1;
    }
  }
  while (i < n) out.push({ type: 'del', line: a[i++] });
  while (j < m) out.push({ type: 'add', line: b[j++] });
  return out;
}

export function AttemptDiffCard({ previousAttempts = [], currentScore, currentCode = '', currentAnswer = '' }) {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState('code');

  const prev = previousAttempts?.[previousAttempts.length - 1];

  const diffLines = useMemo(() => {
    if (!prev) return [];
    const before = tab === 'code' ? prev.code || '' : prev.writtenAnswer || '';
    const after = tab === 'code' ? currentCode || '' : currentAnswer || '';
    return computeLineDiff(before, after);
  }, [prev, tab, currentCode, currentAnswer]);

  if (!prev) return null;

  const delta = Number((Number(currentScore || 0) - Number(prev.overallScore || 0)).toFixed(1));
  const deltaText = delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1);
  const addedCount = diffLines.filter((d) => d.type === 'add').length;
  const removedCount = diffLines.filter((d) => d.type === 'del').length;

  return (
    <section id="attempt-diff-card" className="eval-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <GitCompare size={16} color="var(--accent)" />
          <h3 style={{ margin: 0 }}>
            Attempt {previousAttempts.length} <ArrowRight size={13} style={{ verticalAlign: 'middle' }} /> Attempt {previousAttempts.length + 1} Comparison
          </h3>
          <span
            className="tag"
            style={{
              background: delta >= 0 ? 'var(--verdict-hire-bg)' : 'var(--verdict-no-bg)',
              color: delta >= 0 ? 'var(--verdict-hire)' : 'var(--verdict-no)',
              borderColor: delta >= 0 ? 'var(--verdict-hire-border)' : 'var(--verdict-no-border)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {Number(prev.overallScore || 0).toFixed(1)} → {Number(currentScore || 0).toFixed(1)} ({deltaText})
          </span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen((v) => !v)}>
          {open ? 'Hide Diff' : 'Show Diff'}
        </button>
      </div>

      {open && (
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div className="tab-group">
              <button
                type="button"
                className={`tab-btn ${tab === 'code' ? 'active' : ''}`}
                onClick={() => setTab('code')}
              >
                Code Diff
              </button>
              <button
                type="button"
                className={`tab-btn ${tab === 'approach' ? 'active' : ''}`}
                onClick={() => setTab('approach')}
              >
                Approach Diff
              </button>
            </div>
            <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--ink-tertiary)' }}>
              <span style={{ color: 'var(--verdict-hire)' }}>+{addedCount}</span> /{' '}
              <span style={{ color: 'var(--verdict-no)' }}>-{removedCount}</span> lines
            </span>
          </div>

          <div className="diff-viewer">
            {diffLines.length === 0 ? (
              <div style={{ padding: '12px', color: 'var(--ink-tertiary)', fontSize: 12.5 }}>
                No changes detected in this tab.
              </div>
            ) : (
              diffLines.slice(0, 140).map((d, idx) => (
                <div key={idx} className={`diff-line diff-${d.type}`}>
                  <span className="diff-sign">
                    {d.type === 'add' ? '+' : d.type === 'del' ? '-' : ' '}
                  </span>
                  <span className="diff-text">{d.line || ' '}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
