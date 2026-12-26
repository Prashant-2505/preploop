import { Check, Copy, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LANGUAGES } from '../data/catalog';

export function CodeEditor({ value, onChange, language, onLanguageChange, starterCodeMap, label = 'Solution Code' }) {
  const [copied, setCopied] = useState(false);

  const lineNumbers = useMemo(() => {
    const count = Math.max(12, (value || '').split('\n').length);
    return Array.from({ length: count }, (_, i) => i + 1).join('\n');
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const next = `${value.substring(0, start)}  ${value.substring(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        e.target.selectionStart = start + 2;
        e.target.selectionEnd = start + 2;
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const handleReset = () => {
    const template = starterCodeMap?.[language] || starterCodeMap?.javascript || starterCodeMap?.python || '';
    if (template) onChange(template);
  };

  return (
    <div className="code-shell">
      <div className="code-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: '#94a3b8', fontWeight: 500, whiteSpace: 'nowrap' }}>
            {label}
          </span>
          <select
            className="code-lang-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            aria-label="Programming language"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {starterCodeMap && Object.keys(starterCodeMap).length > 0 && (
            <button type="button" className="code-action-btn" onClick={handleReset} title="Insert starter template">
              <RotateCcw size={12} />
              Starter
            </button>
          )}
          <button type="button" className="code-action-btn" onClick={handleCopy} title="Copy code">
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" className="code-action-btn" onClick={() => onChange('')} title="Clear editor">
            <Trash2 size={12} />
            Clear
          </button>
        </div>
      </div>
      <div className="code-editor-body">
        <div className="code-gutter" aria-hidden="true">
          {lineNumbers}
        </div>
        <textarea
          id="interview-code-editor"
          className="code-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder="// Write or paste your solution, class design, SQL query, or architecture pseudocode here..."
          aria-label="Code editor"
        />
      </div>
    </div>
  );
}
