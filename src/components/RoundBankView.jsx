import { ArrowRight, Bookmark, ExternalLink, Search, Shuffle, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  getAllAskedCompanies,
  getAllSourcePlatforms,
  QUESTION_BANK,
  ROUND_BANK_CATEGORIES,
} from '../data/questionBank';
import { INTERVIEW_SOURCES } from '../data/sources';

export function RoundBankView({
  onPracticeQuestion,
  onOpenPractice,
  isLiveAi,
  onGenerateSingleAi,
  generatingAi,
  aiError,
  onDismissAiError,
  bookmarks = [],
  onToggleBookmark,
  studyItems = [],
}) {
  const [category, setCategory] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [search, setSearch] = useState('');

  const allCompanies = useMemo(() => getAllAskedCompanies(), []);
  const allSources = useMemo(() => getAllSourcePlatforms(), []);

  const countsByCat = useMemo(() => {
    const counts = { all: QUESTION_BANK.length };
    ROUND_BANK_CATEGORIES.forEach((cat) => {
      if (cat.id !== 'all') {
        counts[cat.id] = QUESTION_BANK.filter((q) => q.roundCategory === cat.id).length;
      }
    });
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return QUESTION_BANK.filter((q) => {
      if (bookmarkedOnly && !bookmarks.includes(q.id)) return false;
      if (category !== 'all' && q.roundCategory !== category) return false;
      if (companyFilter !== 'all' && !(q.askedInCompanies || []).includes(companyFilter)) return false;
      if (sourceFilter !== 'all' && q.sourcePlatform !== sourceFilter) return false;
      if (difficultyFilter !== 'all') {
        const d = (q.difficulty || '').toLowerCase();
        if (!d.includes(difficultyFilter.toLowerCase())) return false;
      }
      if (term) {
        const hay = `${q.title} ${q.prompt} ${(q.tags || []).join(' ')} ${(q.askedInCompanies || []).join(' ')} ${q.sourcePlatform || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [category, companyFilter, sourceFilter, difficultyFilter, bookmarkedOnly, bookmarks, search]);

  const catLabelMap = useMemo(
    () => Object.fromEntries(ROUND_BANK_CATEGORIES.map((c) => [c.id, c.label])),
    []
  );

  return (
    <main className="page-shell">
      <header className="hero-block" style={{ maxWidth: 860, marginBottom: 26 }}>
        <div className="hero-kicker">Dedicated Round Practice · Verified Community Reports</div>
        <h1 className="hero-title">
          Browse real questions by <em>round type</em>.
        </h1>
        <p className="hero-subtitle">
          Jump straight into <strong>DSA</strong>, <strong>Machine Coding</strong>,{' '}
          <strong>Low-Level Design (LLD)</strong>, <strong>High-Level Design (HLD)</strong>,{' '}
          <strong>Practical Coding</strong>, <strong>Domain Deep-Dives</strong>, or{' '}
          <strong>Behavioral / HM</strong> — curated from <strong>12 real-reported platforms</strong>{' '}
          (LeetCode Discuss, GFG, Code360, AmbitionBox, Striver/TUF, InterviewBit, WorkAt.Tech,
          Glassdoor, TeamBlind, Reddit, HelloInterview &amp; GreatFrontEnd).
        </p>
      </header>

      {onOpenPractice && (
        <div
          id="bank-to-practice-banner"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            padding: '12px 16px',
            marginBottom: 18,
            borderRadius: 'var(--radius-md)',
            background: 'rgba(15, 118, 110, 0.06)',
            border: '1px solid rgba(15, 118, 110, 0.22)',
          }}
        >
          <div style={{ fontSize: 13.5, color: 'var(--ink-primary)' }}>
            <strong>Looking for the 740 topic-wise questions?</strong>{' '}
            <span style={{ color: 'var(--ink-secondary)' }}>
              Practice 10 questions per sub-topic across DSA, HLD, LLD, Java, Spring Boot &amp; Backend (74 sub-topics · Beginner → Hard).
            </span>
          </div>
          <button
            id="bank-open-practice-btn"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenPractice}
          >
            Open Practice (740)
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Round Category Tabs */}
      <div className="bank-cat-row" role="tablist" aria-label="Round categories">
        {ROUND_BANK_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            id={`bank-cat-${cat.id}`}
            type="button"
            role="tab"
            aria-selected={category === cat.id}
            className={`bank-cat-pill ${category === cat.id ? 'active' : ''}`}
            onClick={() => setCategory(cat.id)}
          >
            <span>{cat.label}</span>
            <span className="bank-cat-count">{countsByCat[cat.id] || 0}</span>
          </button>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="bank-filters">
        <div className="bank-search-wrap">
          <Search size={15} color="var(--ink-tertiary)" />
          <input
            id="bank-search-input"
            type="text"
            className="bank-search-input"
            placeholder="Search by topic, question title, company, or tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          id="bank-company-filter"
          className="form-select bank-select"
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          aria-label="Filter by company"
        >
          <option value="all">All Companies</option>
          {allCompanies.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          id="bank-source-filter"
          className="form-select bank-select"
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          aria-label="Filter by source platform"
        >
          <option value="all">All Sources ({allSources.length})</option>
          {allSources.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          id="bank-diff-filter"
          className="form-select bank-select"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          aria-label="Filter by difficulty"
        >
          <option value="all">All Difficulties</option>
          <option value="easy">Easy / Easy-Med</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      {/* Live Source Explorer Strip */}
      <div
        id="live-sources-strip"
        style={{
          marginTop: 12,
          padding: '10px 12px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <span className="spec-label" style={{ margin: 0 }}>
            Browse Live Reports ({INTERVIEW_SOURCES.length} Sources)
            {companyFilter !== 'all' ? ` · Filtered for "${companyFilter}"` : search.trim() ? ` · Filtered for "${search.trim()}"` : ''}
          </span>
          <span style={{ fontSize: 11, color: 'var(--ink-tertiary)' }}>
            Select a company or search term above to pre-fill every platform link
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {INTERVIEW_SOURCES.map((src) => {
            const query = companyFilter !== 'all' ? companyFilter : search.trim();
            return (
              <a
                key={src.id}
                href={src.buildSearchUrl(query)}
                target="_blank"
                rel="noopener noreferrer"
                className="source-chip"
                title={`${src.platform} — ${src.bestFor} (${src.region})`}
                style={{ textDecoration: 'none' }}
              >
                {src.shortLabel}
                <ExternalLink size={10} />
              </a>
            );
          })}
        </div>
      </div>

      {/* Results Header + Live AI Fetch */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '18px 0 14px', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, color: 'var(--ink-secondary)', fontFamily: 'var(--font-mono)' }}>
            Showing {filtered.length} of {QUESTION_BANK.length} reported questions
          </span>
          <button
            id="bank-bookmark-filter-btn"
            type="button"
            className={`btn btn-sm ${bookmarkedOnly ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setBookmarkedOnly((v) => !v)}
          >
            <Bookmark size={13} fill={bookmarkedOnly ? 'currentColor' : 'none'} />
            Saved ({bookmarks.length})
          </button>
          <button
            id="bank-random-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={filtered.length === 0}
            onClick={() => {
              if (!filtered.length) return;
              const attemptedIds = new Set(studyItems.map((i) => i.questionId));
              const unsolved = filtered.filter((q) => !attemptedIds.has(q.id));
              const pool = unsolved.length ? unsolved : filtered;
              const pick = pool[Math.floor(Math.random() * pool.length)];
              if (pick) onPracticeQuestion(pick);
            }}
            title="Jump into a random unsolved question matching your current filters"
          >
            <Shuffle size={13} color="var(--accent)" />
            Pick Random
          </button>
        </div>
        <button
          id="bank-ai-generate-btn"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onGenerateSingleAi(category === 'all' ? 'dsa' : category, companyFilter === 'all' ? '' : companyFilter)}
          disabled={generatingAi}
        >
          {generatingAi ? (
            <>
              <span className="spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: 'var(--ink-primary)' }} />
              Pulling via AI...
            </>
          ) : (
            <>
              <Sparkles size={13} color="var(--accent)" />
              {isLiveAi ? 'Pull Another Real Question via AI' : 'Load Unseen Real Question'}
            </>
          )}
        </button>
      </div>

      {aiError && (
        <div className="notice-banner" style={{ marginBottom: 14 }}>
          <span>{aiError}</span>
          {onDismissAiError && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onDismissAiError}>
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Question Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No matching questions found</h3>
          <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
            Try clearing a filter or pull a fresh real-reported question via Live AI.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setCategory('all');
              setCompanyFilter('all');
              setSourceFilter('all');
              setDifficultyFilter('all');
              setBookmarkedOnly(false);
              setSearch('');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bank-grid">
          {filtered.map((q) => {
            const diffClass = (q.difficulty || '').toLowerCase().includes('hard')
              ? 'tag-diff-hard'
              : (q.difficulty || '').toLowerCase().includes('med')
              ? 'tag-diff-med'
              : '';
            const snippet = (q.prompt || '').replace(/[`#*]/g, '').split('\n')[0].slice(0, 150);
            const isSaved = bookmarks.includes(q.id);
            const studyEntry = studyItems.find((i) => i.questionId === q.id);

            return (
              <article key={q.id} className="bank-card">
                <div className="bank-card-top" style={{ justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className="tag tag-accent">{catLabelMap[q.roundCategory] || q.type}</span>
                    <span className={`tag ${diffClass}`}>{q.difficulty}</span>
                    {studyEntry && typeof studyEntry.lastScore === 'number' ? (
                      <span className={`tag ${studyEntry.lastScore >= 7 ? 'tag-accent' : 'tag-diff-med'}`}>
                        Last: {studyEntry.lastScore}/10
                      </span>
                    ) : (
                      <span className="tag">{q.recency || 'Reported'}</span>
                    )}
                  </div>
                  {onToggleBookmark && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 6px', color: isSaved ? 'var(--accent)' : 'var(--ink-tertiary)' }}
                      onClick={() => onToggleBookmark(q.id)}
                      aria-label={isSaved ? 'Remove bookmark' : 'Bookmark question'}
                      title={isSaved ? 'Remove bookmark' : 'Save for later review'}
                    >
                      <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  )}
                </div>

                <h2 className="bank-card-title">{q.title}</h2>
                <p className="bank-card-snippet">
                  {snippet}
                  {snippet.length >= 150 ? '…' : ''}
                </p>

                {/* Asked In Companies Tags */}
                <div className="bank-meta-line">
                  <span className="bank-meta-label">Asked in:</span>
                  <div className="bank-company-tags">
                    {(q.askedInCompanies || []).slice(0, 5).map((comp) => (
                      <span key={comp} className="mini-company-tag">{comp}</span>
                    ))}
                  </div>
                </div>

                {/* Source Platform + Practice Action */}
                <div className="bank-card-footer">
                  {q.sourceUrl ? (
                    <a
                      href={q.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="source-chip"
                      title={q.sourceNote || q.sourcePlatform}
                    >
                      {q.sourcePlatform}
                      <ExternalLink size={10} />
                    </a>
                  ) : (
                    <span className="source-chip">{q.sourcePlatform || 'Community Report'}</span>
                  )}

                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onPracticeQuestion(q)}
                  >
                    Practice
                    <ArrowRight size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
