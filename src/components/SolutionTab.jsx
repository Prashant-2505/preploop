import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { LANGUAGES } from '../data/catalog';
import { getSolutionForQuestion } from '../data/solutions';
import { api, formatFriendlyAiError } from '../utils/api';

export function SolutionTab({
  question,
  preferredLanguage,
  role,
  domain,
  llmConfig,
  onLoadIntoEditor,
}) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [aiSolution, setAiSolution] = useState(null);
  const [aiLang, setAiLang] = useState(preferredLanguage || 'javascript');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const baseSolution = useMemo(() => getSolutionForQuestion(question), [question]);

  const activeSolution = aiSolution || baseSolution;
  const availableLangs = useMemo(() => {
    const keys = Object.keys(activeSolution?.code || {});
    return keys;
  }, [activeSolution]);

  const [selectedLang, setSelectedLang] = useState(() => {
    if (baseSolution?.code?.[preferredLanguage]) return preferredLanguage;
    return Object.keys(baseSolution?.code || {})[0] || preferredLanguage || 'javascript';
  });

  const displayLang = availableLangs.includes(selectedLang)
    ? selectedLang
    : availableLangs[0] || selectedLang;

  const displayCode =
    typeof activeSolution?.code === 'string'
      ? activeSolution.code
      : activeSolution?.code?.[displayLang] || '';

  const langLabel =
    LANGUAGES.find((l) => l.id === displayLang)?.label ||
    (displayLang === 'pseudocode' ? 'Architecture / Blueprint' : displayLang.toUpperCase());

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const handleGenerateAiSolution = async () => {
    setGenerating(true);
    setError('');
    try {
      const res = await api.generateSolution({
        question,
        language: aiLang,
        role,
        domain,
        llmConfig,
      });
      if (res?.solution) {
        const formattedCode = { [aiLang]: res.solution.code || '' };
        setAiSolution({
          ...res.solution,
          code: formattedCode,
          engine: res.engine,
        });
        setSelectedLang(aiLang);
        setRevealed(true);
      }
    } catch (err) {
      console.warn('[generate-solution] failed:', err?.message);
      setError(
        formatFriendlyAiError(
          err,
          "Couldn't generate a custom-language solution right now. Please try again."
        )
      );
    } finally {
      setGenerating(false);
    }
  };

  if (!revealed) {
    return (
      <div className="solution-gate">
        <div className="solution-gate-icon">
          <BookOpen size={24} color="var(--accent)" />
        </div>
        <h3>Complete Reference Solution</h3>
        <p>
          Try drafting your own approach first for the strongest interview signal — or reveal the
          complete solution, complexity breakdown, working code, and follow-up answers anytime.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            id="reveal-solution-btn"
            type="button"
            className="btn btn-primary"
            onClick={() => setRevealed(true)}
          >
            <Eye size={15} />
            Reveal Complete Solution
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="solution-panel">
      {/* Header Row */}
      <div className="solution-top-row">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className="tag tag-accent">
            <BookOpen size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
            Complete Solution
          </span>
          {activeSolution?.engine && (
            <span className="tag">{activeSolution.engine}</span>
          )}
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setRevealed(false)}
        >
          <EyeOff size={13} />
          Hide
        </button>
      </div>

      {/* Complexity / Scale Badges */}
      {(activeSolution?.timeComplexity || activeSolution?.spaceComplexity) && (
        <div className="complexity-strip">
          {activeSolution?.timeComplexity && (
            <div className="complexity-pill">
              <span className="spec-label">Time / SLA</span>
              <strong>{activeSolution.timeComplexity}</strong>
            </div>
          )}
          {activeSolution?.spaceComplexity && (
            <div className="complexity-pill">
              <span className="spec-label">Space / Scale</span>
              <strong>{activeSolution.spaceComplexity}</strong>
            </div>
          )}
        </div>
      )}

      {/* Optimal Approach Summary */}
      {activeSolution?.summary && (
        <div className="solution-section">
          <div className="spec-label">Optimal Approach &amp; Intuition</div>
          <p className="solution-prose">{activeSolution.summary}</p>
        </div>
      )}

      {/* Full Approach Notes (step-by-step from referenceApproach) */}
      {question?.referenceApproach && (
        <div className="solution-section">
          <div className="spec-label">Step-by-Step Walkthrough</div>
          <div className="solution-steps">
            {question.referenceApproach.split('\n').filter(Boolean).map((line, i) => (
              <p key={i} className="solution-prose" style={{ fontSize: 13.5 }}>
                {line}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Complete Code Block */}
      {displayCode && (
        <div className="code-shell">
          <div className="code-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                Reference Solution
              </span>
              {availableLangs.length > 1 ? (
                <div className="sol-lang-tabs">
                  {availableLangs.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      className={`sol-lang-btn ${displayLang === lang ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedLang(lang);
                        setAiLang(lang);
                      }}
                    >
                      {LANGUAGES.find((l) => l.id === lang)?.label || lang}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="tag" style={{ background: '#1e293b', color: '#cbd5e1', borderColor: '#334155' }}>
                  {langLabel}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
              {onLoadIntoEditor && (
                <button
                  type="button"
                  className="code-action-btn"
                  onClick={() => onLoadIntoEditor(displayCode, displayLang)}
                  title="Copy this solution into your Code editor"
                >
                  <FileCode2 size={12} />
                  Load to Editor
                </button>
              )}
              <button type="button" className="code-action-btn" onClick={handleCopy}>
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
          <pre className="solution-code-pre">{displayCode}</pre>
        </div>
      )}

      {/* On-Demand Live AI Solution in Any Language */}
      <div className="solution-ai-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Sparkles size={14} color="var(--accent)" />
          <span style={{ fontSize: 12.5, fontWeight: 550 }}>Need this in another language?</span>
          <select
            className="form-select"
            style={{ width: 'auto', padding: '5px 10px', fontSize: 12.5 }}
            value={aiLang}
            onChange={(e) => {
              const next = e.target.value;
              setAiLang(next);
              if (availableLangs.includes(next)) {
                setSelectedLang(next);
              }
            }}
            aria-label="Target language for AI solution"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
        </div>
        <button
          id="generate-ai-solution-btn"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleGenerateAiSolution}
          disabled={generating}
        >
          {generating ? (
            <>
              <span className="spinner" style={{ borderColor: 'rgba(255,255,255,0.22)', borderTopColor: 'var(--ink-primary)' }} />
              Generating...
            </>
          ) : (
            <>
              <Sparkles size={13} color="var(--accent)" />
              Generate via AI
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="notice-banner" style={{ fontSize: 12.5 }}>
          <span>{error}</span>
        </div>
      )}

      {/* Edge Cases & Pitfalls */}
      {activeSolution?.edgeCases?.length > 0 && (
        <div className="solution-section">
          <div className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <AlertCircle size={12} color="var(--verdict-lean)" />
            Critical Edge Cases &amp; Gotchas
          </div>
          <ul className="spec-list" style={{ color: 'var(--ink-primary)' }}>
            {activeSolution.edgeCases.map((ec, i) => (
              <li key={i}>{ec}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Follow-Up Q&A Notes */}
      {activeSolution?.followUpAnswers?.length > 0 && (
        <div className="solution-section">
          <div className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <MessageSquare size={12} color="var(--accent)" />
            How to Answer Likely Follow-Ups
          </div>
          <ul className="spec-list" style={{ color: 'var(--ink-secondary)' }}>
            {activeSolution.followUpAnswers.map((ans, i) => (
              <li key={i}>{ans}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
