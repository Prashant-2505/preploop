import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  KeyRound,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { api, barTone, formatFriendlyAiError, verdictTone } from '../utils/api';
import { extractResumeText } from '../utils/resumeParser';

function ResumeScoreRing({ score = 0 }) {
  const clamped = Math.max(0, Math.min(10, Number(score) || 0));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 10) * circumference;
  const strokeColor =
    clamped >= 7.0 ? 'var(--verdict-hire)' : clamped >= 5.6 ? 'var(--verdict-lean)' : 'var(--verdict-no)';

  return (
    <div className="resume-score-ring">
      <svg width="104" height="104" viewBox="0 0 104 104" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="52" cy="52" r={radius} fill="none" stroke="var(--bg-subtle)" strokeWidth="8" />
        <circle
          cx="52"
          cy="52"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="score-ring-text">
        <span className="score-ring-num" style={{ fontSize: 24 }}>{clamped.toFixed(1)}</span>
        <span className="score-ring-sub">/ 10</span>
      </div>
    </div>
  );
}

export function ResumeReviewCard({
  role,
  yoe,
  domain,
  companyTrack,
  companyName,
  llmConfig,
  isLiveAi,
  onOpenSettings,
}) {
  const fileInputRef = useRef(null);
  const [expanded, setExpanded] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [inputMode, setInputMode] = useState('upload'); // 'upload' | 'paste'
  const [parsing, setParsing] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState('');

  const [resumeText, setResumeText] = useState('');
  const [fileMeta, setFileMeta] = useState(null); // { fileName, pages, fileType }
  const [review, setReview] = useState(null);
  const [reviewedProfileKey, setReviewedProfileKey] = useState('');

  const currentTargetLabel = `${role.label} · ${domain.label} (${yoe} YoE)${companyName?.trim() ? ` · ${companyName.trim()}` : ` · ${companyTrack.shortLabel}`}`;
  const currentProfileKey = `${role.id}|${yoe}|${domain.id}|${companyTrack.id}|${(companyName || '').trim().toLowerCase()}`;
  const profileChanged = Boolean(review && reviewedProfileKey && reviewedProfileKey !== currentProfileKey);

  const handleFile = async (file) => {
    if (!file) return;
    setError('');
    setParsing(true);
    try {
      const parsed = await extractResumeText(file);
      setResumeText(parsed.text);
      setFileMeta({ fileName: parsed.fileName, pages: parsed.pages, fileType: parsed.fileType });
      setReview(null);
      setReviewedProfileKey('');
      setExpanded(true);
    } catch (err) {
      setError(err?.message || 'Could not read that resume file. Try pasting your resume text instead.');
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const handleReview = async () => {
    if (resumeText.trim().length < 40) {
      setError('Upload a resume file or paste at least a few lines of your resume first.');
      return;
    }
    setError('');
    setReviewing(true);
    try {
      const result = await api.reviewResume({
        resumeText,
        fileName: fileMeta?.fileName || 'Pasted Resume',
        pageCount: fileMeta?.pages || null,
        role,
        yoe,
        domain,
        companyTrack,
        companyName,
        llmConfig,
      });
      setReview(result);
      setReviewedProfileKey(currentProfileKey);
      setExpanded(true);
    } catch (err) {
      console.warn('[resume-review] failed:', err?.message);
      setError(
        formatFriendlyAiError(err, "Couldn't review your resume right now. Please try again.")
      );
    } finally {
      setReviewing(false);
    }
  };

  const handleClear = () => {
    setResumeText('');
    setFileMeta(null);
    setReview(null);
    setReviewedProfileKey('');
    setError('');
  };

  const wordCount = resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0;

  return (
    <section className="resume-card" aria-label="Senior developer resume review">
      <div className="resume-card-head">
        <div>
          <div className="section-step">Optional · Start with a Resume Screen</div>
          <h2 className="resume-card-title">Upload &amp; Rate Your Resume as a Senior Developer</h2>
          <p className="resume-card-sub">
            Scored against your exact selected profile below —{' '}
            <strong>{currentTargetLabel}</strong>. Change role/domain/company anytime to re-rate.
          </p>
        </div>
        <div className="resume-card-head-actions">
          <span className="tag tag-accent">
            <Sparkles size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
            {isLiveAi ? 'Live AI Senior Review' : 'Built-in Senior Rubric'}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {expanded ? 'Collapse' : 'Open'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="resume-card-body">
          {/* Upload / Paste Switcher */}
          <div className="resume-mode-bar">
            <div className="tab-group" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'upload'}
                className={`tab-btn ${inputMode === 'upload' ? 'active' : ''}`}
                onClick={() => setInputMode('upload')}
              >
                <Upload size={13} />
                Upload File
              </button>
              <button
                id="resume-paste-tab-btn"
                type="button"
                role="tab"
                aria-selected={inputMode === 'paste'}
                className={`tab-btn ${inputMode === 'paste' ? 'active' : ''}`}
                onClick={() => setInputMode('paste')}
              >
                <FileText size={13} />
                Paste Text
              </button>
            </div>
            <span className="resume-privacy-note">
              Parsed locally in your browser · PDF, DOCX, TXT, MD (max 8 MB)
            </span>
          </div>

          {inputMode === 'upload' ? (
            <div
              className={`resume-dropzone ${dragActive ? 'drag-active' : ''} ${fileMeta ? 'has-file' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
            >
              <input
                ref={fileInputRef}
                id="resume-file-input"
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              {parsing ? (
                <div className="resume-drop-content">
                  <span className="spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: 'var(--accent)' }} />
                  <strong>Extracting text from your resume...</strong>
                </div>
              ) : fileMeta ? (
                <div className="resume-file-pill-row" onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div className="resume-file-icon">
                      <FileText size={18} color="var(--accent)" />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="resume-file-name">{fileMeta.fileName}</div>
                      <div className="resume-file-meta">
                        {fileMeta.fileType}
                        {fileMeta.pages ? ` · ${fileMeta.pages} ${fileMeta.pages === 1 ? 'page' : 'pages'}` : ''}
                        {' · '}{wordCount} words extracted
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={handleClear}
                      aria-label="Remove resume"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="resume-drop-content">
                  <div className="resume-upload-icon">
                    <Upload size={20} color="var(--accent)" />
                  </div>
                  <div>
                    <strong>Drop your resume here, or click to browse</strong>
                    <p>Supports PDF, DOCX, TXT, or Markdown. We&apos;ll rate it strictly for {role.label} ({domain.shortLabel}).</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="field-card">
              <textarea
                id="resume-paste-textarea"
                className="written-textarea"
                style={{ minHeight: 150, fontSize: 13 }}
                value={resumeText}
                onChange={(e) => {
                  setResumeText(e.target.value);
                  if (!fileMeta) setFileMeta(null);
                }}
                placeholder="Paste your resume text here (header, GitHub/LinkedIn links, education, experience/internships, projects, skills)..."
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{wordCount} words</span>
                {resumeText && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={handleClear}>
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Action Row */}
          <div className="resume-action-row">
            <span className="resume-target-inline">
              Judging for: <strong>{role.label}</strong> · {yoe} YoE · <strong>{domain.shortLabel}</strong>
              {companyName?.trim() ? ` · ${companyName.trim()}` : ` · ${companyTrack.shortLabel}`}
            </span>
            <button
              id="review-resume-btn"
              type="button"
              className="btn btn-primary"
              onClick={handleReview}
              disabled={reviewing || parsing || resumeText.trim().length < 40}
            >
              {reviewing ? (
                <>
                  <span className="spinner" />
                  Reviewing like a Senior Dev...
                </>
              ) : (
                <>
                  <Sparkles size={15} />
                  {review ? 'Re-rate Resume' : 'Rate Resume as Senior Dev'}
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="notice-banner" style={{ fontSize: 12.5 }}>
              <span>{error}</span>
            </div>
          )}

          {/* Review Results */}
          {review && (
            <div id="resume-review-results" className="resume-results">
              {profileChanged && (
                <div className="notice-banner" style={{ fontSize: 12.5 }}>
                  <span>
                    Target profile changed to <strong>{currentTargetLabel}</strong>. Re-rate to see how your resume scores for this new role.
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleReview}
                    disabled={reviewing}
                  >
                    <RotateCcw size={13} />
                    Re-rate Now
                  </button>
                </div>
              )}

              {review.engine === 'rubric-fallback' && review.notice && (
                <div className="notice-banner" style={{ fontSize: 12.5 }}>
                  <span>{review.notice}</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
                    <KeyRound size={13} />
                    Add AI Key
                  </button>
                </div>
              )}

              {/* Hero Summary */}
              <div className="resume-hero">
                <ResumeScoreRing score={review.overallScore} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`verdict-pill ${verdictTone(review.verdict)}`}>
                      {review.verdict}
                    </span>
                    <span className="tag">{review.targetLabel || currentTargetLabel}</span>
                    {review.engine && <span className="tag tag-accent">{review.engine}</span>}
                  </div>
                  <p className="resume-takeaway">{review.seniorTakeaway}</p>
                </div>
              </div>

              {/* 6-Dimension Senior Dev Rubric */}
              <div className="resume-rubric-grid">
                {(review.rubricBreakdown || []).map((dim) => (
                  <div key={dim.key || dim.label} className="resume-rubric-item">
                    <div className="rubric-bar-top">
                      <span>
                        {dim.label}{' '}
                        <span style={{ color: 'var(--ink-tertiary)', fontWeight: 400 }}>({dim.weight}%)</span>
                      </span>
                      <span className="rubric-bar-score">{Number(dim.score).toFixed(1)}</span>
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

              {/* Strengths vs Red Flags */}
              <div className="eval-grid-2">
                <div className="resume-subcard">
                  <h3 style={{ color: 'var(--verdict-hire)' }}>
                    <CheckCircle2 size={16} />
                    What a Senior Dev Likes
                  </h3>
                  <ul className="clean-list">
                    {(review.strengths || []).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="resume-subcard">
                  <h3 style={{ color: 'var(--verdict-no)' }}>
                    <AlertTriangle size={16} />
                    Red Flags &amp; Gaps
                  </h3>
                  <ul className="clean-list">
                    {(review.redFlags || []).length > 0 ? (
                      review.redFlags.map((rf, i) => <li key={i}>{rf}</li>)
                    ) : (
                      <li>No major red flags found — focus on polishing the rewrite ideas below.</li>
                    )}
                  </ul>
                </div>
              </div>

              {/* Prioritized Improvements & Rewrites */}
              {review.improvements?.length > 0 && (
                <div className="resume-subcard">
                  <h3>Concrete Improvements &amp; Bullet Rewrites</h3>
                  <div className="resume-improvements-list">
                    {review.improvements.map((imp, i) => (
                      <div key={i} className="resume-imp-item">
                        <div className="resume-imp-head">
                          <span className={`tag ${imp.priority === 'High' ? 'tag-diff-hard' : 'tag-diff-med'}`}>
                            {imp.priority || 'Tip'}
                          </span>
                          <strong>{imp.title}</strong>
                        </div>
                        <p>{imp.detail}</p>
                        {(imp.exampleBefore || imp.exampleAfter) && (
                          <div className="resume-rewrite-box">
                            {imp.exampleBefore && (
                              <div className="rewrite-line before">
                                <span>Before:</span> {imp.exampleBefore}
                              </div>
                            )}
                            {imp.exampleAfter && (
                              <div className="rewrite-line after">
                                <span>Better:</span> {imp.exampleAfter}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Keyword Signals */}
              {(review.matchedKeywords?.length > 0 || review.missingKeywords?.length > 0) && (
                <div className="eval-grid-2">
                  {review.matchedKeywords?.length > 0 && (
                    <div className="resume-subcard">
                      <span className="spec-label">Detected {domain.shortLabel} Signals</span>
                      <div className="resume-chip-row">
                        {review.matchedKeywords.map((kw) => (
                          <span key={kw} className="tag tag-accent">{kw}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {review.missingKeywords?.length > 0 && (
                    <div className="resume-subcard">
                      <span className="spec-label">Worth Adding (If You&apos;ve Used Them)</span>
                      <div className="resume-chip-row">
                        {review.missingKeywords.map((kw) => (
                          <span key={kw} className="tag">{kw}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
