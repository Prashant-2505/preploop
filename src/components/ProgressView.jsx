import {
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  Layers,
  Lock,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ROUND_TYPES } from '../data/catalog';
import { QUESTION_BANK } from '../data/questionBank';
import { getStandaloneUrl, isEmbeddedPreview } from '../firebase';
import { verdictTone } from '../utils/api';
import { computeStreakStats } from '../utils/studyQueue';

function getScoreBarClass(score) {
  if (score >= 7.5) return 'good';
  if (score >= 5.5) return 'mid';
  return 'low';
}

function getRoundTypeLabel(round) {
  if (round?.question?.roundCategory === 'machine_coding') return 'Machine Coding';
  return ROUND_TYPES[round?.type]?.shortLabel || round?.type || 'Round';
}

function ScoreTrendChart({ completedSessions }) {
  const points = useMemo(() => {
    const ordered = [...completedSessions]
      .sort((a, b) => new Date(a.updatedAt || a.createdAt || 0) - new Date(b.updatedAt || b.createdAt || 0))
      .slice(-12);
    return ordered.map((s, idx) => ({
      id: s.id,
      score: Math.max(0, Math.min(100, Number(s.finalReport?.overallScore ?? s.overallScore ?? 0))),
      label: s.companyName || s.roleLabel || `Loop ${idx + 1}`,
      date: s.updatedAt || s.createdAt
        ? new Date(s.updatedAt || s.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        : '',
    }));
  }, [completedSessions]);

  if (points.length === 0) {
    return (
      <p style={{ fontSize: 13.5, color: 'var(--ink-tertiary)', padding: '18px 0' }}>
        Complete your first full interview loop to see your score trend here.
      </p>
    );
  }

  const W = 560;
  const H = 180;
  const padL = 34;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
    const y = padT + innerH - (p.score / 100) * innerH;
    return { ...p, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  return (
    <div className="trend-chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="trend-chart" role="img" aria-label="Mock interview score trend">
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padT + innerH - (tick / 100) * innerH;
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#e7e4dc" strokeDasharray={tick === 0 ? '' : '3 3'} />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#78746c" fontFamily="JetBrains Mono, monospace">
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="rgba(15, 118, 110, 0.1)" />}
        {coords.length > 1 && (
          <path d={linePath} fill="none" stroke="#0f766e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {coords.map((c) => (
          <g key={c.id}>
            <circle cx={c.x} cy={c.y} r="4.5" fill="#0f766e" stroke="#ffffff" strokeWidth="2" />
            <text x={c.x} y={c.y - 10} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#161614" fontFamily="JetBrains Mono, monospace">
              {Math.round(c.score)}
            </text>
            <text x={c.x} y={H - 12} textAnchor="middle" fontSize="9.5" fill="#78746c">
              {c.date || c.label.slice(0, 8)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function ProgressView({
  user,
  signingIn,
  authError,
  fallbackUrl,
  sessions,
  syncStatus,
  onSignIn,
  onResume,
  onViewReport,
  onStartNew,
  studyState = { bookmarks: [], items: [] },
  targetRole = { id: 'sde2', label: 'SDE-2' },
  onPracticeQuestionById,
  onMarkReviewed,
  onRemoveStudyItem,
}) {
  const [nowMs] = useState(() => Date.now());
  const analytics = useMemo(() => {
    const completedSessions = sessions.filter((s) => Boolean(s.finalReport));
    const inProgressSessions = sessions.filter((s) => !s.finalReport);

    let roundsJudged = 0;
    const roundBuckets = new Map();
    const domainBuckets = new Map();
    const gapCounts = new Map();

    for (const s of sessions) {
      for (const r of s.rounds || []) {
        if (!r?.evaluation) continue;
        const score = Number(r.evaluation.overallScore ?? 0);
        if (!Number.isFinite(score)) continue;
        roundsJudged += 1;

        const rLabel = getRoundTypeLabel(r);
        const rCur = roundBuckets.get(rLabel) || { sum: 0, count: 0 };
        rCur.sum += score;
        rCur.count += 1;
        roundBuckets.set(rLabel, rCur);

        const dLabel = s.domainLabel || 'General';
        const dCur = domainBuckets.get(dLabel) || { sum: 0, count: 0 };
        dCur.sum += score;
        dCur.count += 1;
        domainBuckets.set(dLabel, dCur);

        for (const g of r.evaluation.gaps || []) {
          const clean = String(g || '').trim();
          if (clean.length >= 6 && clean.length <= 140) {
            gapCounts.set(clean, (gapCounts.get(clean) || 0) + 1);
          }
        }
      }
    }

    const avgLoopScore =
      completedSessions.length > 0
        ? Math.round(
            completedSessions.reduce(
              (acc, s) => acc + Number(s.finalReport?.overallScore ?? s.overallScore ?? 0),
              0
            ) / completedSessions.length
          )
        : null;

    const roundBreakdown = Array.from(roundBuckets.entries())
      .map(([label, v]) => ({ label, avg: Number((v.sum / v.count).toFixed(1)), count: v.count }))
      .sort((a, b) => b.avg - a.avg);

    const domainBreakdown = Array.from(domainBuckets.entries())
      .map(([label, v]) => ({ label, avg: Number((v.sum / v.count).toFixed(1)), count: v.count }))
      .sort((a, b) => b.avg - a.avg);

    const weakRounds = [...roundBreakdown].sort((a, b) => a.avg - b.avg).slice(0, 3);
    const recurringGaps = Array.from(gapCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([text, count]) => ({ text, count }));

    return {
      completedSessions,
      inProgressSessions,
      roundsJudged,
      avgLoopScore,
      roundBreakdown,
      domainBreakdown,
      weakRounds,
      recurringGaps,
    };
  }, [sessions]);

  const streak = useMemo(
    () => computeStreakStats(studyState?.practiceDays || [], nowMs),
    [studyState?.practiceDays, nowMs]
  );

  const savedQuestions = useMemo(
    () => (studyState?.bookmarks || []).map((id) => QUESTION_BANK.find((q) => q.id === id)).filter(Boolean),
    [studyState?.bookmarks]
  );

  const renderStreakCard = () => (
    <section id="practice-streak-card" className="eval-card">
      <div className="eval-card-head">
        <div>
          <h3>Daily Practice Streak</h3>
          <p className="eval-card-sub">
            {streak.current > 0
              ? `${streak.current}-day streak active · Best: ${streak.best} days`
              : `Complete a round or review a due question to start your streak`}
          </p>
        </div>
        <span className="tag tag-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)' }}>
          <Flame size={13} />
          {streak.current}d
        </span>
      </div>
      <div className="streak-strip">
        {streak.last7.map((day) => (
          <div
            key={day.key}
            className={`streak-day ${day.active ? 'active' : ''} ${day.isToday ? 'today' : ''}`}
            title={day.key}
          >
            <span className="streak-dot">{day.active ? '✓' : ''}</span>
            <span className="streak-label">{day.label}</span>
          </div>
        ))}
      </div>
    </section>
  );

  const renderReadinessAndQueue = () => (
    <div className="eval-grid-2">
      <section id="role-readiness-card" className="eval-card">
        <div className="eval-card-head">
          <div>
            <h3>{targetRole?.label || 'SDE-2'} Readiness Checklist</h3>
            <p className="eval-card-sub">
              Bar: {['sde3', 'staff'].includes(targetRole?.id) ? '7.5' : ['intern', 'entry'].includes(targetRole?.id) ? '6.5' : '7.0'}/10 average per round type.
            </p>
          </div>
          <CheckCircle2 size={16} color="var(--accent)" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { label: 'DSA', required: true },
            { label: 'HLD', required: !['intern', 'entry'].includes(targetRole?.id) },
            { label: 'LLD', required: !['intern', 'entry'].includes(targetRole?.id) },
            { label: 'Machine Coding', required: ['sde1', 'sde2', 'sde3', 'staff'].includes(targetRole?.id) },
            { label: 'Behavioral', required: true },
          ].map((item) => {
            const bar = ['sde3', 'staff'].includes(targetRole?.id) ? 7.5 : ['intern', 'entry'].includes(targetRole?.id) ? 6.5 : 7.0;
            const match = analytics.roundBreakdown.find((b) =>
              b.label.toLowerCase().includes(item.label.toLowerCase()) ||
              (item.label === 'HLD' && b.label.toLowerCase().includes('system'))
            );
            const avg = match?.avg ?? null;
            const status = avg === null ? 'Not Tested' : avg >= bar ? 'Ready' : avg >= bar - 1.2 ? 'Close' : 'Needs Focus';
            const tone = status === 'Ready' ? 'verdict-hire' : status === 'Close' ? 'verdict-lean' : status === 'Needs Focus' ? 'verdict-no' : '';
            return (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)' }}>
                <div>
                  <strong style={{ fontSize: 13 }}>{item.label}</strong>
                  <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)', marginLeft: 8 }}>
                    {avg !== null ? `${avg}/10 (${match.count}x)` : item.required ? 'Required' : 'Optional'}
                  </span>
                </div>
                <span className={tone ? `verdict-pill ${tone}` : 'tag'} style={{ fontSize: 11, padding: '2px 8px' }}>
                  {status}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section id="study-queue-card" className="eval-card">
        <div className="eval-card-head">
          <div>
            <h3>Due for Review Queue</h3>
            <p className="eval-card-sub">
              Spaced repetition (1 → 3 → 7 → 14d) for skipped or weak questions · {studyState?.bookmarks?.length || 0} saved
            </p>
          </div>
          <Clock size={16} color="var(--accent)" />
        </div>
        {(() => {
          const items = [...(studyState?.items || [])].sort(
            (a, b) => new Date(a.nextReviewAt || 0) - new Date(b.nextReviewAt || 0)
          );
          const dueCount = items.filter((i) => !i.nextReviewAt || new Date(i.nextReviewAt).getTime() <= nowMs).length;
          if (items.length === 0) {
            return (
              <p style={{ fontSize: 13.5, color: 'var(--ink-tertiary)' }}>
                Questions you skip or score below 6.5/10 are scheduled here automatically so you can drill weak spots at the right interval.
              </p>
            );
          }
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {dueCount > 0 && (
                <span className="tag tag-diff-med" style={{ alignSelf: 'flex-start' }}>
                  {dueCount} due now
                </span>
              )}
              {items.slice(0, 6).map((item) => {
                const isDue = !item.nextReviewAt || new Date(item.nextReviewAt).getTime() <= nowMs;
                return (
                  <div key={item.questionId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{item.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                        {item.reason} · {isDue ? 'Due today' : `Next in ${item.intervalDays}d`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {onPracticeQuestionById && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => onPracticeQuestionById(item.questionId)}>
                          Practice
                        </button>
                      )}
                      {onMarkReviewed && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onMarkReviewed(item.questionId)}>
                          Done
                        </button>
                      )}
                      {onRemoveStudyItem && (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onRemoveStudyItem(item.questionId)}>
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </section>
    </div>
  );

  const renderSavedBookmarksCard = () =>
    savedQuestions.length > 0 ? (
      <section id="saved-bookmarks-card" className="eval-card">
        <div className="eval-card-head">
          <div>
            <h3>Saved Questions</h3>
            <p className="eval-card-sub">Bookmarked from Rounds Bank for quick warm-up drills.</p>
          </div>
          <Bookmark size={15} color="var(--accent)" fill="var(--accent)" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {savedQuestions.slice(0, 6).map((q) => (
            <div key={q.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{q.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                  {q.difficulty} · {q.sourcePlatform || 'Community Report'}
                </div>
              </div>
              {onPracticeQuestionById && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onPracticeQuestionById(q.id)}>
                  Practice
                  <ArrowRight size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    ) : null;

  if (!user) {
    const standalone = fallbackUrl || (isEmbeddedPreview() ? getStandaloneUrl() : '');
    return (
      <main className="eval-shell">
        <div className="progress-signin-card" style={{ padding: '28px 24px' }}>
          <div className="progress-signin-icon">
            <TrendingUp size={24} color="var(--accent)" />
          </div>
          <span className="section-step">Cross-Device Progress</span>
          <h1 style={{ fontSize: 'clamp(22px, 2.8vw, 30px)', marginTop: 4 }}>
            Track every round across all your devices
          </h1>
          <p style={{ fontSize: 14, color: 'var(--ink-secondary)', maxWidth: 520, lineHeight: 1.6 }}>
            Your local streak, readiness checklist, bookmarks, and spaced-repetition queue work right away below.
            Sign in with Google to sync loops, scorecards, and drafts across laptop &amp; phone.
          </p>

          <div className="progress-privacy-note">
            <Lock size={14} color="var(--accent)" />
            <span>Your AI API key is never synced or shared — it stays strictly inside your own browser tab.</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onSignIn}
              disabled={signingIn}
            >
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
              <ArrowRight size={15} />
            </button>
            <button type="button" className="btn btn-secondary" onClick={onStartNew}>
              Continue Practicing
            </button>
          </div>

          {authError && (
            <p style={{ fontSize: 13, color: 'var(--verdict-no)', marginTop: 6 }}>{authError}</p>
          )}
          {standalone && (
            <a
              href={standalone}
              target="_blank"
              rel="noopener noreferrer"
              className="auth-fallback-link"
              style={{ marginTop: 4 }}
            >
              Open in Browser to Sign In
              <ExternalLink size={12} />
            </a>
          )}
        </div>

        {renderStreakCard()}
        {renderReadinessAndQueue()}
        {renderSavedBookmarksCard()}
      </main>
    );
  }

  return (
    <main className="eval-shell">
      <div className="progress-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="section-step">Personal Analytics</span>
            <span className="sync-pill">
              <CheckCircle2 size={11} />
              {syncStatus === 'syncing' ? 'Syncing...' : 'Synced across devices'}
            </span>
          </div>
          <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', marginTop: 4 }}>
            {user.displayName ? `${user.displayName.split(' ')[0]}'s Progress` : 'Your Progress'}
          </h1>
          <p style={{ fontSize: 14, color: 'var(--ink-secondary)', marginTop: 4 }}>
            Calibrated scores, round-by-round strengths, and areas to drill across every saved interview.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onStartNew}>
          Start New Loop
        </button>
      </div>

      {renderStreakCard()}

      {/* KPI Strip */}
      <section className="kpi-grid" aria-label="Progress summary">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Completed Loops</span>
            <Award size={15} color="var(--accent)" />
          </div>
          <strong className="kpi-value">{analytics.completedSessions.length}</strong>
          <span className="kpi-sub">of {sessions.length} total saved</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Rounds Judged</span>
            <Layers size={15} color="var(--accent)" />
          </div>
          <strong className="kpi-value">{analytics.roundsJudged}</strong>
          <span className="kpi-sub">evaluated rounds</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Average Score</span>
            <BarChart3 size={15} color="var(--accent)" />
          </div>
          <strong className="kpi-value">
            {analytics.avgLoopScore !== null ? `${analytics.avgLoopScore}` : '—'}
            {analytics.avgLoopScore !== null && <span className="kpi-unit">/100</span>}
          </strong>
          <span className="kpi-sub">across completed loops</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>In Progress</span>
            <Clock size={15} color="var(--accent)" />
          </div>
          <strong className="kpi-value">{analytics.inProgressSessions.length}</strong>
          <span className="kpi-sub">ready to resume</span>
        </div>
      </section>

      {/* Score Trend */}
      <section className="eval-card">
        <div className="eval-card-head">
          <div>
            <h3>Score Trend</h3>
            <p className="eval-card-sub">Overall hiring-committee scores across your most recent completed loops.</p>
          </div>
          <TrendingUp size={16} color="var(--accent)" />
        </div>
        <ScoreTrendChart completedSessions={analytics.completedSessions} />
      </section>

      {/* Breakdowns */}
      <div className="eval-grid-2">
        <section className="eval-card">
          <div className="eval-card-head">
            <h3>Average by Round Type</h3>
            <Target size={15} color="var(--accent)" />
          </div>
          {analytics.roundBreakdown.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--ink-tertiary)' }}>
              Submit any round to unlock round-type averages (DSA, Machine Coding, LLD, HLD, Behavioral).
            </p>
          ) : (
            <div className="breakdown-list">
              {analytics.roundBreakdown.map((item) => (
                <div key={item.label} className="breakdown-row">
                  <div className="breakdown-meta">
                    <span className="breakdown-label">{item.label}</span>
                    <span className="breakdown-score">
                      {item.avg}/10 · {item.count} {item.count === 1 ? 'round' : 'rounds'}
                    </span>
                  </div>
                  <div className="breakdown-track">
                    <div
                      className={`breakdown-fill ${getScoreBarClass(item.avg)}`}
                      style={{ width: `${Math.min(100, item.avg * 10)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="eval-card">
          <div className="eval-card-head">
            <h3>What to Drill Next</h3>
            <Sparkles size={15} color="var(--accent)" />
          </div>
          {analytics.weakRounds.length === 0 && analytics.recurringGaps.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--ink-tertiary)' }}>
              Once rounds are evaluated, your weakest round types and recurring gaps appear here automatically.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {analytics.weakRounds.length > 0 && (
                <div className="drill-chips">
                  {analytics.weakRounds.map((r) => (
                    <span key={r.label} className="drill-chip">
                      {r.label}: {r.avg}/10
                    </span>
                  ))}
                </div>
              )}

              {analytics.domainBreakdown.length > 0 && (
                <div className="breakdown-list" style={{ marginTop: 2 }}>
                  {analytics.domainBreakdown.map((d) => (
                    <div key={d.label} className="breakdown-row">
                      <div className="breakdown-meta">
                        <span className="breakdown-label">{d.label}</span>
                        <span className="breakdown-score">{d.avg}/10</span>
                      </div>
                      <div className="breakdown-track">
                        <div
                          className={`breakdown-fill ${getScoreBarClass(d.avg)}`}
                          style={{ width: `${Math.min(100, d.avg * 10)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {analytics.recurringGaps.length > 0 && (
                <ul className="gap-list">
                  {analytics.recurringGaps.map((g) => (
                    <li key={g.text}>
                      <span>{g.text}</span>
                      {g.count > 1 && <span className="gap-count">×{g.count}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      {renderReadinessAndQueue()}
      {renderSavedBookmarksCard()}

      {/* Recent Activity */}
      <section className="eval-card">
        <div className="eval-card-head">
          <h3>Recent Synced Activity</h3>
        </div>
        {sessions.length === 0 ? (
          <p style={{ fontSize: 13.5, color: 'var(--ink-tertiary)' }}>
            No saved loops yet. Start a mock interview and it will sync here automatically.
          </p>
        ) : (
          <div className="history-list" style={{ marginTop: 0 }}>
            {sessions.slice(0, 6).map((s) => {
              const completedCount = (s.rounds || []).filter((r) => r.evaluation).length;
              const totalCount = (s.rounds || []).length;
              const hasReport = Boolean(s.finalReport);
              const dateLabel = s.updatedAt
                ? new Date(s.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                : '';

              return (
                <div key={s.id} className="history-row">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14.5 }}>
                        {s.roleLabel} · {s.domainLabel}
                      </strong>
                      {hasReport ? (
                        <span className={`verdict-pill ${verdictTone(s.finalReport.verdict)}`}>
                          {s.finalReport.overallScore}/100 · {s.finalReport.verdict}
                        </span>
                      ) : (
                        <span className="tag">
                          In Progress ({completedCount}/{totalCount})
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      {s.companyTrackLabel} · {s.yoe} YoE {dateLabel ? `· ${dateLabel}` : ''}
                    </span>
                  </div>

                  {hasReport ? (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onViewReport(s)}>
                      View Scorecard
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onResume(s)}>
                      Resume
                      <ArrowRight size={13} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
