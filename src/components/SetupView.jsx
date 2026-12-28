import { ArrowRight, Check, Clock, ExternalLink, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import {
  buildInterviewLoop,
  COMPANY_TRACKS,
  DOMAINS,
  getDomainById,
  getRoleById,
  getTrackById,
  isHldMandatoryRole,
  ROLES,
  ROUND_TYPES,
} from '../data/catalog';
import { FEATURED_COMPANIES, findCompanyBlueprint } from '../data/companyBlueprints';
import { ResumeReviewCard } from './ResumeReviewCard';

export function SetupView({
  config,
  onChange,
  onStart,
  starting,
  isLiveAi,
  llmConfig,
  onOpenSettings,
  generateFreshQuestions,
  onToggleFresh,
  aiBlueprint,
  onFetchCompanyLoop,
  fetchingLoop,
  loopError,
  onResumeContextChange,
}) {
  const role = getRoleById(config.roleId);
  const domain = getDomainById(config.domainId);
  const track = getTrackById(config.companyTrackId);
  const hldIncludedByDefault = isHldMandatoryRole(config.roleId);

  const curatedBlueprint = useMemo(
    () => findCompanyBlueprint(config.companyName || ''),
    [config.companyName]
  );

  // Priority: Live AI-fetched blueprint for this exact company > Curated real-reported blueprint > Track template
  const activeBlueprint =
    aiBlueprint &&
    config.companyName?.trim() &&
    aiBlueprint.company?.toLowerCase() === config.companyName.trim().toLowerCase()
      ? aiBlueprint
      : curatedBlueprint;

  const generatedRounds = useMemo(() => {
    let base;
    if (activeBlueprint?.rounds?.length) {
      base = activeBlueprint.rounds.map((r, i) => ({
        ...r,
        roundNumber: r.roundNumber || i + 1,
        type: ROUND_TYPES[r.type] ? r.type : 'dsa',
        durationMin: Number(r.durationMin) || ROUND_TYPES[r.type]?.durationMin || 45,
      }));
    } else {
      base = buildInterviewLoop({
        roleId: config.roleId,
        domainId: config.domainId,
        companyTrackId: config.companyTrackId,
      });
    }

    // Ensure HLD round is present in every SDE-1, SDE-2, and SDE-3 interview blueprint
    if (hldIncludedByDefault && !base.some((r) => r.type === 'system_design')) {
      const insertAt = Math.max(0, base.findIndex((r) => r.type === 'behavioral'));
      const hldRound = {
        roundNumber: 0,
        type: 'system_design',
        label: 'High-Level Design (HLD)',
        durationMin: 50,
        note: 'Standard HLD round for SDE-1 to SDE-3: requirements, scale math, architecture & trade-offs.',
      };
      base = insertAt > 0
        ? [...base.slice(0, insertAt), hldRound, ...base.slice(insertAt)]
        : [...base, hldRound];
      base = base.map((r, idx) => ({
        ...r,
        roundNumber: idx + 1,
        label: r.roundNumber === 0 ? `Round ${idx + 1} · High-Level Design (HLD)` : r.label,
      }));
    }

    return base;
  }, [activeBlueprint, config.roleId, config.domainId, config.companyTrackId, hldIncludedByDefault]);

  const activeRoundNums = useMemo(() => {
    return config.selectedRoundNumbers?.length
      ? config.selectedRoundNumbers
      : generatedRounds.map((r) => r.roundNumber);
  }, [config.selectedRoundNumbers, generatedRounds]);

  const activeRounds = generatedRounds.filter((r) => activeRoundNums.includes(r.roundNumber));
  const totalMinutes = activeRounds.reduce((sum, r) => sum + r.durationMin, 0);

  const toggleRound = (roundNum) => {
    const current = new Set(activeRoundNums);
    if (current.has(roundNum)) {
      if (current.size === 1) return;
      current.delete(roundNum);
    } else {
      current.add(roundNum);
    }
    onChange({
      ...config,
      selectedRoundNumbers: [...current].sort((a, b) => a - b),
    });
  };

  const selectRole = (roleId) => {
    const nextRole = getRoleById(roleId);
    onChange({
      ...config,
      roleId,
      yoe: nextRole.defaultYoe,
      selectedRoundNumbers: [],
    });
  };

  const handleSelectCompany = (company) => {
    const isSame = (config.companyName || '').toLowerCase() === company.toLowerCase();
    const nextCompany = isSame ? '' : company;
    const bp = findCompanyBlueprint(nextCompany);
    onChange({
      ...config,
      companyName: nextCompany,
      companyTrackId: bp?.trackId || config.companyTrackId,
      selectedRoundNumbers: [],
    });
  };

  return (
    <main className="page-shell">
      <header className="hero-block">
        <div className="hero-kicker">Software Engineering Only · Real-World Reported Loops</div>
        <h1 className="hero-title">
          Practice the <em>exact</em> loop before the real interview.
        </h1>
        <p className="hero-subtitle">
          Target a specific company or hiring style using real interview patterns reported across
          <strong> LeetCode Discuss</strong>, <strong>GeeksforGeeks</strong>,{' '}
          <strong>AmbitionBox</strong>, <strong>TeamBlind</strong>,{' '}
          <strong>Reddit</strong>, <strong>WorkAt.Tech</strong> &amp; more — answer via text,
          code, or voice dictation with live AI judging.
        </p>
      </header>

      <ResumeReviewCard
        role={role}
        yoe={config.yoe}
        domain={domain}
        companyTrack={track}
        companyName={config.companyName || ''}
        llmConfig={llmConfig}
        isLiveAi={isLiveAi}
        onOpenSettings={onOpenSettings}
        onResumeContextChange={onResumeContextChange}
      />

      <div className="setup-grid">
        {/* Left: Configurator */}
        <section className="config-surface" aria-label="Interview loop configuration">
          {/* Step 1: Role */}
          <div className="config-section">
            <div className="section-header">
              <div>
                <div className="section-step">Step 01</div>
                <h2 className="section-title">Target Engineering Role</h2>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink-tertiary)' }}>
                {role.levelTag}
              </span>
            </div>
            <div className="role-grid">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  id={`role-btn-${r.id}`}
                  type="button"
                  className={`option-tile ${config.roleId === r.id ? 'selected' : ''}`}
                  onClick={() => selectRole(r.id)}
                >
                  <span className="option-tile-title">{r.label}</span>
                  <span className="option-tile-meta">
                    {r.yoeRange[0] === r.yoeRange[1]
                      ? `${r.yoeRange[0]} yrs exp`
                      : `${r.yoeRange[0]}–${r.yoeRange[1]} yrs exp`}
                  </span>
                </button>
              ))}
            </div>
            <div className="yoe-row">
              <label htmlFor="yoe-slider" style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap' }}>
                Years of Experience
              </label>
              <input
                id="yoe-slider"
                type="range"
                min={0}
                max={15}
                step={1}
                value={config.yoe}
                className="yoe-slider"
                onChange={(e) => onChange({ ...config, yoe: Number(e.target.value) })}
              />
              <span className="yoe-value">
                {config.yoe === 15 ? '15+ yrs' : `${config.yoe} ${config.yoe === 1 ? 'yr' : 'yrs'}`}
              </span>
            </div>
          </div>

          {/* Step 2: Domain */}
          <div className="config-section">
            <div className="section-header">
              <div>
                <div className="section-step">Step 02</div>
                <h2 className="section-title">Domain Specialization</h2>
              </div>
            </div>
            <div className="domain-grid">
              {DOMAINS.map((d) => (
                <button
                  key={d.id}
                  id={`domain-btn-${d.id}`}
                  type="button"
                  className={`option-tile ${config.domainId === d.id ? 'selected' : ''}`}
                  onClick={() => onChange({ ...config, domainId: d.id, selectedRoundNumbers: [] })}
                >
                  <span className="option-tile-title">{d.label}</span>
                  <span className="option-tile-desc">{d.tagline}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Company Style Track */}
          <div className="config-section">
            <div className="section-header">
              <div>
                <div className="section-step">Step 03</div>
                <h2 className="section-title">Company Hiring Pattern</h2>
              </div>
            </div>
            <div className="track-stack">
              {COMPANY_TRACKS.map((t) => (
                <button
                  key={t.id}
                  id={`track-btn-${t.id}`}
                  type="button"
                  className={`track-row ${config.companyTrackId === t.id ? 'selected' : ''}`}
                  onClick={() =>
                    onChange({
                      ...config,
                      companyTrackId: t.id,
                      companyName: config.companyTrackId === t.id ? config.companyName : '',
                      selectedRoundNumbers: [],
                    })
                  }
                >
                  <div className="track-row-top">
                    <span className="track-name">{t.label}</span>
                    <span className="track-pattern">{t.patternBadge}</span>
                  </div>
                  <div className="track-examples">{t.examples}</div>
                  <div className="track-summary">{t.styleSummary}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Step 4: Target Company (Optional — Real Reported Loops from LeetCode, GFG, Code360) */}
          <div className="config-section">
            <div className="section-header">
              <div>
                <div className="section-step">Step 04 · Optional</div>
                <h2 className="section-title">Target Company (Real Reported Rounds &amp; Questions)</h2>
              </div>
              {config.companyName?.trim() && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onChange({ ...config, companyName: '', selectedRoundNumbers: [] })}
                >
                  Clear
                </button>
              )}
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
              Pick a company with pre-loaded 2025–2026 community reports or type any company name to
              have Live AI search <strong>LeetCode Discuss</strong>, <strong>GeeksforGeeks</strong>,{' '}
              <strong>AmbitionBox</strong>, <strong>TeamBlind</strong>, <strong>Reddit</strong> &amp; more for its reported rounds.
            </p>
            <div className="company-input-row">
              <input
                id="target-company-input"
                type="text"
                className="form-input"
                placeholder="e.g., Amazon, Flipkart, Stripe, CRED, Datadog, Nvidia..."
                value={config.companyName || ''}
                onChange={(e) => onChange({ ...config, companyName: e.target.value, selectedRoundNumbers: [] })}
              />
              <button
                id="fetch-company-loop-btn"
                type="button"
                className="btn btn-secondary"
                onClick={onFetchCompanyLoop}
                disabled={fetchingLoop || !config.companyName?.trim()}
                title={isLiveAi ? 'Search web & build this company loop with AI' : 'Connect an AI key to research any custom company live'}
              >
                {fetchingLoop ? (
                  <>
                    <span className="spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: 'var(--ink-primary)' }} />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search size={14} />
                    AI Research Loop
                  </>
                )}
              </button>
            </div>
            <div className="company-chips">
              {FEATURED_COMPANIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`company-chip ${(config.companyName || '').toLowerCase() === c.toLowerCase() ? 'selected' : ''}`}
                  onClick={() => handleSelectCompany(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            {loopError && (
              <p style={{ fontSize: 12, color: 'var(--verdict-lean)' }}>{loopError}</p>
            )}
          </div>
        </section>

        {/* Right: Dynamic Loop Blueprint */}
        <aside className="blueprint-panel" aria-label="Interview loop blueprint">
          <div className="blueprint-header">
            <span className="blueprint-eyebrow">
              {activeBlueprint ? `${activeBlueprint.reportedWindow || 'Reported Loop'} · ${activeBlueprint.generatedByAi ? 'Live AI Researched' : 'Verified Reports'}` : 'Interview Loop Blueprint'}
            </span>
            <h2 className="blueprint-title">
              {activeBlueprint
                ? `${activeBlueprint.company} · `
                : config.companyName?.trim()
                ? `${config.companyName.trim()} · `
                : `${track.shortLabel} · `}
              {role.shortLabel} · {domain.shortLabel}
            </h2>
            <p className="blueprint-meta">
              {track.label} · {config.yoe} YoE · {activeRounds.length} {activeRounds.length === 1 ? 'round' : 'rounds'} · ~{totalMinutes} min
            </p>
            {activeBlueprint?.summary && (
              <p style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 6, lineHeight: 1.45 }}>
                {activeBlueprint.summary}
              </p>
            )}
            {activeBlueprint?.sources?.length > 0 && (
              <div className="source-strip" style={{ marginTop: 8 }}>
                {activeBlueprint.sources.map((src, i) => (
                  <a
                    key={i}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="source-chip"
                    title={src.label}
                  >
                    {src.platform}
                    <ExternalLink size={10} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="spec-label">Click rounds to include / skip</span>
              <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={11} /> Target time
              </span>
            </div>
            <div className="round-timeline">
              {generatedRounds.map((r) => {
                const included = activeRoundNums.includes(r.roundNumber);
                const meta = ROUND_TYPES[r.type];
                return (
                  <div
                    key={r.roundNumber}
                    className={`round-preview-item ${included ? '' : 'excluded'}`}
                    onClick={() => toggleRound(r.roundNumber)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleRound(r.roundNumber);
                      }
                    }}
                  >
                    <div className="round-num-badge">
                      {included ? <Check size={12} strokeWidth={2.5} /> : r.roundNumber}
                    </div>
                    <div className="round-preview-body">
                      <div className="round-preview-name">
                        <span>{r.label}</span>
                        <span className="round-preview-dur">{r.durationMin}m</span>
                      </div>
                      <div className="round-preview-desc">{r.note || meta?.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ai-toggle-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={14} color="var(--accent)" />
                {isLiveAi ? 'Live AI Judging Active' : 'Rubric Fallback Ready'}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                {isLiveAi
                  ? generateFreshQuestions
                    ? 'AI pulls real reported questions (+ web search on Gemini)'
                    : 'Curated real reports + live AI judging'
                  : 'Connect an API key for live AI search & judging'}
              </div>
            </div>
            {isLiveAi ? (
              <button
                type="button"
                className={`switch ${generateFreshQuestions ? 'on' : ''}`}
                onClick={onToggleFresh}
                title="Toggle AI-sourced live questions from LeetCode, GFG & Code360"
              >
                <span className="switch-thumb" />
              </button>
            ) : (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
                <SlidersHorizontal size={13} />
                API Key
              </button>
            )}
          </div>

          <div className="blueprint-footer">
            <button
              id="start-mock-loop-btn"
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onStart(activeRounds, activeBlueprint)}
              disabled={starting}
              style={{ width: '100%' }}
            >
              {starting ? (
                <>
                  <span className="spinner" />
                  Preparing Round 1...
                </>
              ) : (
                <>
                  Start {activeRounds.length === generatedRounds.length ? 'Full Loop' : `${activeRounds.length}-Round Practice`}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
            <p className="blueprint-note">
              Written answers, pasteable code editor &amp; voice dictation included.
            </p>
          </div>
        </aside>
      </div>

      <section className="capability-strip" aria-label="Platform modes">
        <div className="capability-item">
          <strong>Real Community-Reported Loops</strong>
          <span>Grounded in 2025–2026 experiences across 13 platforms (LeetCode Discuss, GFG, AmbitionBox, Code360, Striver, TeamBlind, Reddit, WorkAt.Tech &amp; more).</span>
        </div>
        <div className="capability-item">
          <strong>Dynamic Follow-Up Probes</strong>
          <span>After each submission, the AI interviewer probes your exact code, edge cases, complexity, or scaling bottlenecks.</span>
        </div>
        <div className="capability-item">
          <strong>Hiring Committee Scorecard</strong>
          <span>Calibrated per-round rubric grades, level estimation, strengths/gaps, code review, and a 7-day prep roadmap.</span>
        </div>
      </section>
    </main>
  );
}
