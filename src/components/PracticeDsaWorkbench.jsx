import {
  ArrowRight,
  BookOpen,
  Code2,
  Layers,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { LANGUAGES } from '../data/catalog';
import { api, formatFriendlyAiError } from '../utils/api';
import { getBoilerplateForLanguage } from '../utils/boilerplate';
import { CodeEditor } from './CodeEditor';
import { VoiceDictationButton } from './VoiceDictationButton';

const CODE_DRAFT_KEY = 'preploop_practice_code_v1';
const SOL_LANGS = LANGUAGES.filter((l) => ['javascript', 'typescript', 'python', 'java', 'cpp', 'go'].includes(l.id));

function loadCodeDrafts() {
  try {
    const raw = localStorage.getItem(CODE_DRAFT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveCodeDrafts(map) {
  try {
    localStorage.setItem(CODE_DRAFT_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

function renderBoldAndCode(text = '') {
  const parts = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) return <code key={idx}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={idx}>{part.slice(2, -2)}</strong>;
    return <span key={idx}>{part}</span>;
  });
}

export function PracticeDsaWorkbench({
  question,
  spec,
  answerDraft,
  onAnswerChange,
  onCheck,
  checking,
  feedback,
  checkError,
  isLiveAi,
  llmConfig,
  onOpenSettings,
  onLaunchFullRoom,
}) {
  const [tab, setTab] = useState('code'); // code | hints | approaches | solution
  const [language, setLanguage] = useState('javascript');
  const [codeDrafts, setCodeDrafts] = useState(() => loadCodeDrafts());
  const [revealedHints, setRevealedHints] = useState(1);

  const [solLang, setSolLang] = useState('javascript');
  const [aiSolutions, setAiSolutions] = useState({});
  const [genSolLoading, setGenSolLoading] = useState(false);
  const [genSolError, setGenSolError] = useState('');

  const draftKey = `${question.id}::${language}`;
  const defaultBoilerplate = useMemo(
    () =>
      getBoilerplateForLanguage(
        { title: question.title, starterCode: spec.starterCode },
        language
      ),
    [question.title, spec.starterCode, language]
  );

  const codeValue = Object.prototype.hasOwnProperty.call(codeDrafts, draftKey)
    ? codeDrafts[draftKey]
    : defaultBoilerplate;

  const handleCodeChange = (nextVal) => {
    setCodeDrafts((prev) => {
      const updated = { ...prev, [draftKey]: nextVal };
      saveCodeDrafts(updated);
      return updated;
    });
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    setSolLang(SOL_LANGS.some((l) => l.id === nextLang) ? nextLang : 'javascript');
  };

  const solKey = `${question.id}::${solLang}`;
  const aiSol = aiSolutions[solKey] || null;
  const curatedSol = spec.solutions?.[solLang] || '';
  const shownSolutionCode = aiSol?.code || curatedSol || '';

  const handleGenerateAiSolution = async () => {
    setGenSolError('');
    if (!isLiveAi) {
      setGenSolError('Connect a free Gemini, Groq, OpenRouter, OpenAI, or Claude key in AI Settings to generate complete solutions in any language.');
      onOpenSettings?.();
      return;
    }
    setGenSolLoading(true);
    try {
      const res = await api.generateSolution({
        question: {
          title: question.title,
          prompt: question.prompt,
          constraints: spec.constraints || [],
          followUps: question.followUp ? [question.followUp] : [],
        },
        language: solLang,
        role: { label: 'Software Engineer' },
        domain: { label: `DSA · ${question.subTopic}` },
        llmConfig,
      });
      if (!res?.solution?.code) throw new Error('Empty solution returned.');
      setAiSolutions((prev) => ({ ...prev, [solKey]: res.solution }));
    } catch (err) {
      setGenSolError(
        formatFriendlyAiError(err, 'Could not generate a solution right now. Please try again.')
      );
    } finally {
      setGenSolLoading(false);
    }
  };

  const handleSubmit = () => {
    onCheck?.({
      code: codeValue,
      language,
      writtenAnswer: answerDraft,
    });
  };

  const hasSubmittable = Boolean(answerDraft.trim() || (codeValue || '').trim() !== defaultBoilerplate.trim());

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Examples (Input / Output / Explanation) */}
      {spec.examples?.length > 0 && (
        <section id="practice-dsa-examples" className="practice-spec-section">
          <span className="spec-label">Examples (Input / Output)</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {spec.examples.map((ex, i) => (
              <div key={i} className="practice-example-card">
                <div className="practice-example-line">
                  <span className="practice-ex-key">Input:</span>
                  <code>{ex.input}</code>
                </div>
                <div className="practice-example-line">
                  <span className="practice-ex-key">Output:</span>
                  <code>{ex.output}</code>
                </div>
                {ex.explanation && (
                  <div className="practice-example-exp">
                    <strong>Explanation:</strong> {ex.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Constraints */}
      {spec.constraints?.length > 0 && (
        <section id="practice-dsa-constraints" className="practice-spec-section">
          <span className="spec-label">Constraints</span>
          <ul className="practice-constraints-list">
            {spec.constraints.map((c, i) => (
              <li key={i}><code>{c}</code></li>
            ))}
          </ul>
        </section>
      )}

      {/* Workspace Tabs */}
      <div className="practice-dsa-tabs" role="tablist" aria-label="DSA practice workspace tabs">
        <button
          id="practice-tab-code"
          type="button"
          role="tab"
          aria-selected={tab === 'code'}
          className={`practice-dsa-tab ${tab === 'code' ? 'active' : ''}`}
          onClick={() => setTab('code')}
        >
          <Code2 size={13} />
          Code &amp; Approach
        </button>
        <button
          id="practice-tab-hints"
          type="button"
          role="tab"
          aria-selected={tab === 'hints'}
          className={`practice-dsa-tab ${tab === 'hints' ? 'active' : ''}`}
          onClick={() => setTab('hints')}
        >
          <Lightbulb size={13} />
          Hints ({spec.hints?.length || 0})
        </button>
        <button
          id="practice-tab-approaches"
          type="button"
          role="tab"
          aria-selected={tab === 'approaches'}
          className={`practice-dsa-tab ${tab === 'approaches' ? 'active' : ''}`}
          onClick={() => setTab('approaches')}
        >
          <Layers size={13} />
          Approaches ({spec.approaches?.length || 0})
        </button>
        <button
          id="practice-tab-solution"
          type="button"
          role="tab"
          aria-selected={tab === 'solution'}
          className={`practice-dsa-tab ${tab === 'solution' ? 'active' : ''}`}
          onClick={() => setTab('solution')}
        >
          <BookOpen size={13} />
          Solution
        </button>
      </div>

      {/* TAB: CODE & APPROACH */}
      {tab === 'code' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <CodeEditor
            value={codeValue}
            onChange={handleCodeChange}
            language={language}
            onLanguageChange={handleLanguageChange}
            starterCodeMap={spec.starterCode}
            question={{ title: question.title, starterCode: spec.starterCode }}
            label="Practice Editor"
          />

          <div className="field-card">
            <div className="field-head">
              <label htmlFor="practice-answer-box">Explain Your Approach, Complexity &amp; Edge Cases</label>
              <VoiceDictationButton
                onTranscript={(t) => onAnswerChange(`${answerDraft}${answerDraft ? ' ' : ''}${t}`)}
                label="Dictate"
              />
            </div>
            <textarea
              id="practice-answer-box"
              className="written-textarea"
              style={{ minHeight: 110, fontSize: 13.5 }}
              value={answerDraft}
              onChange={(e) => onAnswerChange(e.target.value)}
              placeholder="Briefly explain your approach, data structures, time/space complexity, and one edge case..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                id="practice-check-btn"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSubmit}
                disabled={checking || !hasSubmittable}
              >
                <Sparkles size={13} />
                {checking ? 'Checking...' : isLiveAi ? 'Check Code & Approach (AI)' : 'Check Answer'}
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('approaches')}>
                <Layers size={13} />
                All Approaches
              </button>
              <button id="practice-model-btn" type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('solution')}>
                <BookOpen size={13} />
                Solution
              </button>
            </div>

            {onLaunchFullRoom && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onLaunchFullRoom}>
                Full Mock Room
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          {checkError && (
            <div className="notice-banner" style={{ fontSize: 12.5 }}>
              <span>{checkError}</span>
            </div>
          )}

          {feedback && (
            <div
              id="practice-feedback-card"
              className={`practice-callout ${feedback.verdict === 'solid' ? 'ok' : feedback.verdict === 'partial' ? 'warn' : 'bad'}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong>{feedback.label}</strong>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {typeof feedback.score === 'number' && (
                    <span className="tag" style={{ fontFamily: 'var(--font-mono)' }}>{feedback.score}/10</span>
                  )}
                  <span className="tag">{feedback.engine || 'rubric'}</span>
                </div>
              </div>
              <p style={{ fontSize: 13, marginTop: 4 }}>{feedback.summary}</p>
              {(feedback.goodPoints?.length > 0 || feedback.missingPoints?.length > 0) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                  {(feedback.goodPoints || []).slice(0, 4).map((g, i) => (
                    <span key={`g-${i}`} className="tag tag-accent" style={{ fontSize: 11 }}>{g}</span>
                  ))}
                  {(feedback.missingPoints || []).slice(0, 4).map((m, i) => (
                    <span key={`m-${i}`} className="tag tag-diff-med" style={{ fontSize: 11 }}>{m}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB: HINTS */}
      {tab === 'hints' && (
        <div id="practice-hints-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(spec.hints || []).slice(0, revealedHints).map((h, idx) => (
            <div key={idx} className="practice-callout hint">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Lightbulb size={13} /> Hint {idx + 1}:
              </strong>{' '}
              {renderBoldAndCode(h)}
            </div>
          ))}
          {revealedHints < (spec.hints?.length || 0) && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => setRevealedHints((n) => n + 1)}
            >
              Reveal Hint {revealedHints + 1}
            </button>
          )}
          {question.followUp && (
            <div className="practice-example-card">
              <span className="spec-label">Likely Interviewer Follow-Up</span>
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
                {renderBoldAndCode(question.followUp)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: ALL APPROACHES */}
      {tab === 'approaches' && (
        <div id="practice-approaches-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(spec.approaches || []).map((ap, idx) => {
            const isOptimal = idx === spec.approaches.length - 1;
            return (
              <div
                key={idx}
                className="practice-approach-card"
                style={{
                  borderColor: isOptimal ? 'rgba(15, 118, 110, 0.35)' : undefined,
                  background: isOptimal ? 'rgba(15, 118, 110, 0.04)' : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 14 }}>
                    Approach {idx + 1}: {ap.name}
                  </strong>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="tag" style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                      Time: {ap.time}
                    </span>
                    <span className="tag" style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                      Space: {ap.space}
                    </span>
                  </div>
                </div>
                <p style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--ink-secondary)', marginTop: 6 }}>
                  {renderBoldAndCode(ap.intuition)}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: SOLUTION */}
      {tab === 'solution' && (
        <div id="practice-model-panel" className="practice-model-box" style={{ gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="spec-label" style={{ margin: 0 }}>Optimal Explanation &amp; Multi-Language Solution</span>
            <select
              id="practice-sol-lang-select"
              className="form-select bank-select"
              style={{ width: 'auto', minWidth: 130, fontSize: 12, padding: '4px 8px' }}
              value={solLang}
              onChange={(e) => setSolLang(e.target.value)}
              aria-label="Solution language"
            >
              {SOL_LANGS.map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </select>
          </div>

          <p style={{ fontSize: 13.5, lineHeight: 1.65, color: 'var(--ink-primary)' }}>
            {renderBoldAndCode(aiSol?.summary || question.modelAnswer)}
          </p>

          {aiSol && (aiSol.timeComplexity || aiSol.spaceComplexity) && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {aiSol.timeComplexity && <span className="tag tag-accent">Time: {aiSol.timeComplexity}</span>}
              {aiSol.spaceComplexity && <span className="tag tag-accent">Space: {aiSol.spaceComplexity}</span>}
            </div>
          )}

          {shownSolutionCode ? (
            <pre className="prompt-pre" style={{ margin: 0, fontSize: 12 }}>
              {shownSolutionCode}
            </pre>
          ) : (
            <div className="practice-example-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                No pre-built <strong>{SOL_LANGS.find((l) => l.id === solLang)?.label}</strong> code stored yet — generate the complete optimal solution with Live AI or switch back to JavaScript.
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleGenerateAiSolution}
                disabled={genSolLoading}
              >
                <Sparkles size={13} />
                {genSolLoading ? 'Generating...' : `Generate ${SOL_LANGS.find((l) => l.id === solLang)?.label} Code`}
              </button>
            </div>
          )}

          {shownSolutionCode && !aiSol && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleGenerateAiSolution}
                disabled={genSolLoading}
              >
                <Sparkles size={12} color="var(--accent)" />
                {genSolLoading ? 'Generating...' : `Generate Detailed ${SOL_LANGS.find((l) => l.id === solLang)?.label} Walkthrough (AI)`}
              </button>
            </div>
          )}

          {genSolError && (
            <div className="notice-banner" style={{ fontSize: 12 }}>
              <span>{genSolError}</span>
            </div>
          )}

          {question.followUp && (
            <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-subtle)', fontSize: 12.5, color: 'var(--ink-secondary)' }}>
              <strong>Likely Follow-Up:</strong> {renderBoldAndCode(question.followUp)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
