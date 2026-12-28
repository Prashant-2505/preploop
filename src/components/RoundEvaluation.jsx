import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  KeyRound,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { barTone, verdictTone } from '../utils/api';
import { AttemptDiffCard } from './AttemptDiffCard';

function ScoreRing({ scoreOutOf10 = 0, label = '/ 10' }) {
  const clamped = Math.max(0, Math.min(10, Number(scoreOutOf10) || 0));
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 10) * circumference;
  const strokeColor =
    clamped >= 7.0 ? 'var(--verdict-hire)' : clamped >= 5.2 ? 'var(--verdict-lean)' : 'var(--verdict-no)';

  return (
    <div className="score-ring-box">
      <svg width="118" height="118" viewBox="0 0 118 118" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="59" cy="59" r={radius} fill="none" stroke="var(--bg-subtle)" strokeWidth="9" />
        <circle
          cx="59"
          cy="59"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="9"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="score-ring-text">
        <span className="score-ring-num">{clamped.toFixed(1)}</span>
        <span className="score-ring-sub">{label}</span>
      </div>
    </div>
  );
}

export function RoundEvaluation({
  evaluation,
  roundNumber,
  totalRounds,
  isLastRound,
  onNext,
  onEditAndRerun,
  generatingFinal,
  onOpenSettings,
  previousAttempts = [],
  currentCode = '',
  currentAnswer = '',
}) {
  const [showRef, setShowRef] = useState(false);
  const isFallback = evaluation?.engine === 'rubric-fallback';

  return (
    <main className="eval-shell">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <span className="section-step">
            Round {roundNumber} of {totalRounds} Evaluation
          </span>
          <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', marginTop: 4 }}>{evaluation.roundLabel}</h1>
        </div>
        <span className="tag tag-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Sparkles size={12} />
          Engine: {evaluation.engine || 'rubric'}
        </span>
      </div>

      {isFallback && evaluation.notice && (
        <div className="notice-banner">
          <span>{evaluation.notice}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
            <KeyRound size={13} />
            Connect Live AI Key
          </button>
        </div>
      )}

      {/* Verdict Hero */}
      <section className="verdict-hero">
        <ScoreRing scoreOutOf10={evaluation.overallScore} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className={`verdict-pill ${verdictTone(evaluation.verdict)}`}>
              {evaluation.verdict}
            </span>
          </div>
          <p style={{ fontSize: 15, color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
            {evaluation.summary}
          </p>
        </div>
      </section>

      {previousAttempts.length > 0 && (
        <AttemptDiffCard
          previousAttempts={previousAttempts}
          currentScore={evaluation.overallScore}
          currentCode={currentCode}
          currentAnswer={currentAnswer}
        />
      )}

      {/* Weighted Rubric Breakdown */}
      <section className="eval-card">
        <h3>Weighted Rubric Breakdown</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {(evaluation.rubricBreakdown || []).map((dim) => (
            <div key={dim.key || dim.label} className="rubric-bar-row">
              <div className="rubric-bar-top">
                <span>
                  {dim.label}{' '}
                  <span style={{ color: 'var(--ink-tertiary)', fontWeight: 400 }}>({dim.weight}%)</span>
                </span>
                <span className="rubric-bar-score">{Number(dim.score).toFixed(1)} / 10</span>
              </div>
              <div className="bar-track">
                <div
                  className={`bar-fill ${barTone(dim.score)}`}
                  style={{ width: `${Math.max(4, Math.min(100, dim.score * 10))}%` }}
                />
              </div>
              {dim.note && <span className="rubric-bar-note">{dim.note}</span>}
            </div>
          ))}
        </div>
      </section>

      {/* Strengths & Gaps */}
      <div className="eval-grid-2">
        <section className="eval-card">
          <h3 style={{ color: 'var(--verdict-hire)' }}>
            <CheckCircle2 size={17} />
            Strengths Demonstrated
          </h3>
          <ul className="clean-list">
            {(evaluation.strengths || []).map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>

        <section className="eval-card">
          <h3 style={{ color: 'var(--verdict-no)' }}>
            <AlertTriangle size={17} />
            Gaps &amp; Missing Signals
          </h3>
          <ul className="clean-list">
            {(evaluation.gaps || []).map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Code / Design Review & Follow-ups */}
      <div className="eval-grid-2">
        <section className="eval-card">
          <h3>
            <Code2 size={17} color="var(--accent)" />
            Code &amp; Design Review
          </h3>
          <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {evaluation.codeReview}
          </p>
        </section>

        <section className="eval-card">
          <h3>Follow-Up Performance &amp; Next Steps</h3>
          <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
            {evaluation.followUpPerformance}
          </p>
          <ul className="clean-list" style={{ marginTop: 4 }}>
            {(evaluation.improvements || []).map((imp, i) => (
              <li key={i}>{imp}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Reference Blueprint Accordion */}
      {evaluation.referenceApproach && (
        <div className="accordion-item">
          <button
            type="button"
            className="accordion-trigger"
            onClick={() => setShowRef((v) => !v)}
          >
            <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={16} color="var(--accent)" />
              View Optimal Approach &amp; Reference Blueprint
            </span>
            {showRef ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </button>
          {showRef && (
            <div className="accordion-body">
              <pre className="prompt-pre" style={{ background: 'var(--bg-canvas)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}>
                {evaluation.referenceApproach}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Next Action */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 8 }}>
        {onEditAndRerun ? (
          <button
            id="edit-rerun-round-btn"
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={onEditAndRerun}
            disabled={generatingFinal}
          >
            <RotateCcw size={16} />
            Edit Code &amp; Rerun Tests
          </button>
        ) : <span />}
        <button
          id="proceed-next-round-btn"
          type="button"
          className="btn btn-primary btn-lg"
          onClick={onNext}
          disabled={generatingFinal}
        >
          {generatingFinal ? (
            <>
              <span className="spinner" />
              Convening Hiring Committee...
            </>
          ) : isLastRound ? (
            <>
              Generate Final Scorecard
              <ArrowRight size={17} />
            </>
          ) : (
            <>
              Proceed to Round {roundNumber + 1}
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </div>
    </main>
  );
}
