import { ArrowRight, History, Trash2 } from 'lucide-react';
import { verdictTone } from '../utils/api';

export function HistoryView({
  sessions,
  user,
  signingIn,
  onSignIn,
  onResume,
  onViewReport,
  onDelete,
  onStartNew,
}) {
  return (
    <main className="eval-shell">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span className="section-step">Saved Sessions</span>
          <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', marginTop: 4 }}>Interview History</h1>
          <p style={{ fontSize: 14, color: 'var(--ink-secondary)', marginTop: 4 }}>
            {user
              ? 'Synced across all your devices — resume any loop or revisit scorecards.'
              : 'Sign in with Google to save and sync your interview history across devices.'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!user && onSignIn && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onSignIn} disabled={signingIn}>
              {signingIn ? 'Signing in...' : 'Sign in to Sync'}
            </button>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={onStartNew}>
            Start New Loop
          </button>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="empty-state">
          <History size={28} color="var(--ink-tertiary)" />
          <h3>{user ? 'No mock interviews yet' : 'Sign in to see your saved history'}</h3>
          <p style={{ fontSize: 14, color: 'var(--ink-secondary)', maxWidth: 440 }}>
            {user
              ? 'Configure your target role, domain, and company interview track to complete your first multi-round loop.'
              : 'Practice loops run right away in this session. Sign in with Google to store drafts, answers, and scorecards across laptops and phones.'}
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            {!user && onSignIn && (
              <button type="button" className="btn btn-primary" onClick={onSignIn} disabled={signingIn}>
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
                <ArrowRight size={15} />
              </button>
            )}
            <button type="button" className={`btn ${user ? 'btn-primary' : 'btn-secondary'}`} onClick={onStartNew}>
              Configure First Loop
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      ) : (
        <div className="history-list">
          {sessions.map((s) => {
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
                    <strong style={{ fontSize: 15.5 }}>
                      {s.roleLabel} · {s.domainLabel}
                    </strong>
                    {hasReport ? (
                      <span className={`verdict-pill ${verdictTone(s.finalReport.verdict)}`}>
                        {s.finalReport.overallScore}/100 · {s.finalReport.verdict}
                      </span>
                    ) : (
                      <span className="tag">
                        In Progress ({completedCount}/{totalCount} rounds)
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                    {s.companyTrackLabel} · {s.yoe} YoE {dateLabel ? `· ${dateLabel}` : ''}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {hasReport ? (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onViewReport(s)}>
                      View Scorecard
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onResume(s)}>
                      Resume Loop
                      <ArrowRight size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onDelete(s.id)}
                    aria-label="Delete session"
                    title="Delete session"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
