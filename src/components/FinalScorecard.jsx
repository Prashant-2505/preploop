import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  RotateCcw,
  Sparkles,
  CalendarDays,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { barTone, verdictTone } from '../utils/api';

function buildMarkdownReport(session, finalReport) {
  const lines = [
    `# PrepLoop Mock Interview Debrief`,
    `**Role:** ${session.roleLabel} (${session.yoe} YoE)  `,
    `**Domain:** ${session.domainLabel}  `,
    `**Company Style Track:** ${session.companyTrackLabel}  `,
    `**Overall Score:** ${finalReport.overallScore}/100 (${finalReport.scoreOutOf10}/10)  `,
    `**Final Verdict:** ${finalReport.verdict}  `,
    `**Calibrated Level:** ${finalReport.calibratedLevel}`,
    ``,
    `## Executive Summary`,
    finalReport.executiveSummary,
    ``,
    `## Top Strengths`,
    ...(finalReport.topStrengths || []).map((s) => `- ${s}`),
    ``,
    `## Critical Gaps`,
    ...(finalReport.criticalGaps || []).map((g) => `- ${g}`),
    ``,
    `## Round-by-Round Breakdown`,
  ];

  (session.rounds || []).forEach((r) => {
    const ev = r.evaluation;
    if (!ev) return;
    lines.push(`### ${r.label} — ${ev.overallScore}/10 (${ev.verdict})`);
    lines.push(`**Question:** ${r.question?.title || ''}`);
    lines.push(ev.summary || '');
    lines.push(`**Code / Design Review:** ${ev.codeReview || ''}`);
    lines.push('');
  });

  if (finalReport.sevenDayPlan?.length) {
    lines.push(`## 7-Day Preparation Roadmap`);
    finalReport.sevenDayPlan.forEach((p) => {
      lines.push(`- **${p.day} · ${p.focus}:** ${p.action}`);
    });
  }

  return lines.join('\n');
}

export function FinalScorecard({ session, onStartNew, onRetryWeakest }) {
  const report = session.finalReport;
  const [openRoundIdx, setOpenRoundIdx] = useState(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [sharePreviewUrl, setSharePreviewUrl] = useState('');
  const [copiedImg, setCopiedImg] = useState(false);

  if (!report) return null;

  const overall10 = Number(report.scoreOutOf10 ?? (report.overallScore || 0) / 10);
  const radius = 50;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (Math.min(10, Math.max(0, overall10)) / 10) * circ;
  const ringColor =
    overall10 >= 7.0 ? 'var(--verdict-hire)' : overall10 >= 5.2 ? 'var(--verdict-lean)' : 'var(--verdict-no)';

  const evaluatedRounds = session.rounds.filter((r) => r.evaluation);
  const weakestIdx = session.rounds.reduce(
    (best, r, idx) =>
      r.evaluation &&
      (best === -1 || r.evaluation.overallScore < session.rounds[best].evaluation.overallScore)
        ? idx
        : best,
    -1
  );

  const handleExport = () => {
    const md = buildMarkdownReport(session, report);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `preploop-report-${session.roleId}-${session.domainId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const { exportScorecardPdf } = await import('../utils/scorecardExport');
      await exportScorecardPdf(session, report);
    } catch (err) {
      console.error('[exportPdf] failed:', err);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSharePng = async () => {
    try {
      const { renderScorecardPngDataUrl } = await import('../utils/scorecardExport');
      setSharePreviewUrl(renderScorecardPngDataUrl(session, report));
      setCopiedImg(false);
    } catch (err) {
      console.error('[exportPng] failed:', err);
    }
  };

  const handleDownloadSharePng = () => {
    if (!sharePreviewUrl) return;
    const link = document.createElement('a');
    const slug = String(session.roleId || 'sde').replace(/[^a-z0-9]/gi, '-').toLowerCase();
    link.download = `preploop-scorecard-${slug}.png`;
    link.href = sharePreviewUrl;
    link.click();
  };

  const handleCopyShareImg = async () => {
    if (!sharePreviewUrl || !navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return;
    try {
      const res = await fetch(sharePreviewUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopiedImg(true);
      setTimeout(() => setCopiedImg(false), 1800);
    } catch {
      // Fallback: user can click Download PNG
    }
  };

  return (
    <main className="eval-shell">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <span className="section-step">Final Hiring Committee Debrief</span>
          <h1 style={{ fontSize: 'clamp(26px, 3.2vw, 36px)', marginTop: 4 }}>
            {session.roleLabel} · {session.domainLabel}
          </h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: 14, marginTop: 4 }}>
            {session.companyTrackLabel} · {session.yoe} YoE · {evaluatedRounds.length} {evaluatedRounds.length === 1 ? 'round' : 'rounds'} completed
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button id="export-scorecard-pdf-btn" type="button" className="btn btn-secondary btn-sm" onClick={handleExportPdf} disabled={exportingPdf}>
            <Download size={14} />
            {exportingPdf ? 'Building PDF…' : 'Export PDF'}
          </button>
          <button id="share-scorecard-png-btn" type="button" className="btn btn-secondary btn-sm" onClick={handleSharePng}>
            <Download size={14} />
            Share Card (PNG)
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleExport}>
            Markdown
          </button>
          {weakestIdx >= 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onRetryWeakest(weakestIdx)}>
              <RotateCcw size={14} />
              Retry Weakest Round
            </button>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={onStartNew}>
            New Mock Loop
          </button>
        </div>
      </div>

      {/* Verdict Hero */}
      <section className="verdict-hero">
        <div className="score-ring-box" style={{ width: 124, height: 124 }}>
          <svg width="124" height="124" viewBox="0 0 124 124" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="62" cy="62" r={radius} fill="none" stroke="var(--bg-subtle)" strokeWidth="10" />
            <circle
              cx="62"
              cy="62"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="10"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              strokeLinecap="round"
            />
          </svg>
          <div className="score-ring-text">
            <span className="score-ring-num">{report.overallScore}</span>
            <span className="score-ring-sub">/ 100</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className={`verdict-pill ${verdictTone(report.verdict)}`}>{report.verdict}</span>
            <span className="tag">{report.calibratedLevel}</span>
            <span className="tag tag-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={11} />
              {report.engine}
            </span>
          </div>
          <p style={{ fontSize: 15, color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
            {report.executiveSummary}
          </p>
        </div>
      </section>

      {/* Round-by-Round Chart & Competencies */}
      <div className="eval-grid-2">
        <section className="eval-card">
          <h3>Round-by-Round Score Profile</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {evaluatedRounds.map((r) => (
              <div key={r.roundNumber} className="rubric-bar-row">
                <div className="rubric-bar-top">
                  <span>{r.label}</span>
                  <span className="rubric-bar-score">{Number(r.evaluation.overallScore).toFixed(1)} / 10</span>
                </div>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${barTone(r.evaluation.overallScore)}`}
                    style={{ width: `${Math.max(4, Math.min(100, r.evaluation.overallScore * 10))}%` }}
                  />
                </div>
                <span className="rubric-bar-note">{r.evaluation.verdict} · {r.question?.title}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="eval-card">
          <h3>Engineering Competency Matrix</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {(report.competencyScores || []).slice(0, 6).map((c) => (
              <div key={c.label} className="rubric-bar-row">
                <div className="rubric-bar-top">
                  <span>{c.label}</span>
                  <span className="rubric-bar-score">{Number(c.score).toFixed(1)}</span>
                </div>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${barTone(c.score)}`}
                    style={{ width: `${Math.max(4, Math.min(100, c.score * 10))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Strengths vs Gaps */}
      <div className="eval-grid-2">
        <section className="eval-card">
          <h3 style={{ color: 'var(--verdict-hire)' }}>
            <CheckCircle2 size={17} />
            Top Strengths
          </h3>
          <ul className="clean-list">
            {(report.topStrengths || []).map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>

        <section className="eval-card">
          <h3 style={{ color: 'var(--verdict-no)' }}>
            <AlertTriangle size={17} />
            Critical Gaps to Close
          </h3>
          <ul className="clean-list">
            {(report.criticalGaps || []).map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* 7-Day Prep Roadmap */}
      {report.sevenDayPlan?.length > 0 && (
        <section className="eval-card">
          <h3>
            <CalendarDays size={17} color="var(--accent)" />
            Personalized 7-Day Readiness Plan
          </h3>
          <div>
            {report.sevenDayPlan.map((step, i) => (
              <div key={i} className="plan-row">
                <span className="plan-day">{step.day}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{step.focus}</div>
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>{step.action}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Full Round Transcripts & Reviews */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 16 }}>Detailed Round Transcripts &amp; Judge Notes</h3>
        {evaluatedRounds.map((r, idx) => {
          const isOpen = openRoundIdx === idx;
          return (
            <div key={r.roundNumber} className="accordion-item">
              <button
                type="button"
                className="accordion-trigger"
                onClick={() => setOpenRoundIdx(isOpen ? null : idx)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600 }}>{r.label}</span>
                  <span className={`verdict-pill ${verdictTone(r.evaluation.verdict)}`}>
                    {r.evaluation.overallScore}/10 · {r.evaluation.verdict}
                  </span>
                </div>
                {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
              </button>
              {isOpen && (
                <div className="accordion-body">
                  <div>
                    <div className="spec-label">Problem</div>
                    <p style={{ fontWeight: 600, fontSize: 14, marginTop: 3 }}>{r.question?.title}</p>
                  </div>
                  {r.draft?.writtenAnswer && (
                    <div>
                      <div className="spec-label">Your Written Answer</div>
                      <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', whiteSpace: 'pre-wrap', marginTop: 4 }}>
                        {r.draft.writtenAnswer}
                      </p>
                    </div>
                  )}
                  {r.draft?.code && (
                    <div>
                      <div className="spec-label">Your Code ({r.draft.language})</div>
                      <pre className="prompt-pre" style={{ marginTop: 4 }}>{r.draft.code}</pre>
                    </div>
                  )}
                  <div>
                    <div className="spec-label">Judge&apos;s Review</div>
                    <p style={{ fontSize: 13.5, color: 'var(--ink-primary)', marginTop: 4 }}>
                      {r.evaluation.codeReview}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {sharePreviewUrl && (
        <div
          id="share-card-preview-modal"
          className="modal-backdrop"
          onClick={() => setSharePreviewUrl('')}
          role="dialog"
          aria-modal="true"
          aria-label="Shareable Scorecard Preview"
        >
          <div className="modal-card" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <h2 style={{ fontSize: 18 }}>Shareable Scorecard Snapshot</h2>
                <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                  Privacy-safe 1200×630 PNG — no email, resume text, or API keys included.
                </p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSharePreviewUrl('')} aria-label="Close preview">
                <X size={18} />
              </button>
            </div>
            <img
              src={sharePreviewUrl}
              alt="PrepLoop Scorecard Preview"
              style={{ width: '100%', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyShareImg}>
                {copiedImg ? 'Copied!' : 'Copy Image'}
              </button>
              <button id="download-share-png-btn" type="button" className="btn btn-primary btn-sm" onClick={handleDownloadSharePng}>
                <Download size={14} />
                Download PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
