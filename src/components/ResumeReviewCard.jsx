import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  KeyRound,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, barTone, formatFriendlyAiError, verdictTone } from '../utils/api';
import { analyzeJobDescriptionMatch, extractResumeHighlights } from '../utils/jdAndResume';
import { extractPlainUrls, extractResumeText } from '../utils/resumeParser';
import {
  buildResumePdfFilename,
  downloadResumePdf,
  parsePlainTextToStructuredResume,
  structuredResumeToText,
} from '../utils/resumePdf';

function toPreviewHref(raw = '') {
  const s = String(raw || '').trim();
  if (!s || s.startsWith('[')) return '';
  if (/^mailto:/i.test(s)) return s;
  if (/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(s)) return `mailto:${s}`;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^(?:www\.)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\/\S*$/i.test(s) || /^(?:github|linkedin|leetcode|codeforces|gitlab)\.com/i.test(s)) {
    return `https://${s.replace(/^www\./i, '')}`;
  }
  return '';
}

function renderWithPlaceholders(text = '') {
  const parts = String(text || '').split(/(\[[^\]]+\])/g);
  return parts.map((part, idx) =>
    part.startsWith('[') && part.endsWith(']') ? (
      <span key={idx} className="ats-placeholder-inline">{part}</span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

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
  onResumeContextChange,
}) {
  const fileInputRef = useRef(null);
  const [expanded, setExpanded] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [inputMode, setInputMode] = useState('upload'); // 'upload' | 'paste'
  const [parsing, setParsing] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState('');

  const [resumeText, setResumeText] = useState('');
  const [extractedLinks, setExtractedLinks] = useState([]);
  const [fileMeta, setFileMeta] = useState(null); // { fileName, pages, fileType }
  const [review, setReview] = useState(null);
  const [reviewedProfileKey, setReviewedProfileKey] = useState('');
  const [showJd, setShowJd] = useState(false);
  const [jdText, setJdText] = useState('');

  const [improving, setImproving] = useState(false);
  const [improved, setImproved] = useState(null);
  const [improvedDraftText, setImprovedDraftText] = useState('');
  const [improvedEditMode, setImprovedEditMode] = useState(false);
  const [improvedDirty, setImprovedDirty] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedImproved, setCopiedImproved] = useState(false);

  const jdMatch = useMemo(() => analyzeJobDescriptionMatch(jdText, resumeText), [jdText, resumeText]);
  const resumeHighlights = useMemo(() => extractResumeHighlights(resumeText), [resumeText]);

  useEffect(() => {
    if (!onResumeContextChange) return;
    onResumeContextChange({
      resumeText,
      highlights: resumeHighlights,
      jdMatch,
      jdText,
    });
  }, [resumeText, resumeHighlights, jdMatch, jdText, onResumeContextChange]);

  const liveStructured = useMemo(() => {
    if (!improved) return null;
    if (improvedDirty && improvedDraftText.trim()) {
      return parsePlainTextToStructuredResume(improvedDraftText, improved.structured);
    }
    return improved.structured;
  }, [improved, improvedDirty, improvedDraftText]);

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
      setExtractedLinks(parsed.links || []);
      setFileMeta({ fileName: parsed.fileName, pages: parsed.pages, fileType: parsed.fileType });
      setReview(null);
      setReviewedProfileKey('');
      setImproved(null);
      setImprovedDraftText('');
      setImprovedDirty(false);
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

  const getAllActiveLinks = (text) => {
    const fromText = extractPlainUrls(text);
    const seen = new Set();
    const out = [];
    for (const u of [...extractedLinks, ...fromText]) {
      const key = String(u || '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
      if (key && !seen.has(key)) {
        seen.add(key);
        out.push(u);
      }
    }
    return out;
  };

  const handleReview = async (overrideText = null) => {
    const textToRate = typeof overrideText === 'string' ? overrideText : resumeText;
    if (textToRate.trim().length < 40) {
      setError('Upload a resume file or paste at least a few lines of your resume first.');
      return;
    }
    setError('');
    setReviewing(true);
    try {
      const result = await api.reviewResume({
        resumeText: textToRate,
        extractedLinks: getAllActiveLinks(textToRate),
        fileName: fileMeta?.fileName || 'Pasted Resume',
        pageCount: typeof overrideText === 'string' ? 1 : (fileMeta?.pages || null),
        role,
        yoe,
        domain,
        companyTrack,
        companyName,
        jdText,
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

  const handleImprove = async () => {
    if (resumeText.trim().length < 40) {
      setError('Upload a resume file or paste your resume text first.');
      return;
    }
    setError('');
    setImproving(true);
    try {
      const result = await api.improveResume({
        resumeText,
        extractedLinks: getAllActiveLinks(resumeText),
        fileName: fileMeta?.fileName || 'Pasted Resume',
        pageCount: fileMeta?.pages || null,
        role,
        yoe,
        domain,
        companyTrack,
        companyName,
        jdText,
        llmConfig,
      });
      const textOut = result.plainText || structuredResumeToText(result.structured);
      setImproved(result);
      setImprovedDraftText(textOut);
      setImprovedEditMode(false);
      setImprovedDirty(false);
      setExpanded(true);
      requestAnimationFrame(() => {
        document.getElementById('improved-resume-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (err) {
      console.warn('[resume-improve] failed:', err?.message);
      setError(
        formatFriendlyAiError(err, "Couldn't optimize your resume right now. Please try again.")
      );
    } finally {
      setImproving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!improved) return;
    setDownloadingPdf(true);
    setError('');
    try {
      const targetName = buildResumePdfFilename(liveStructured || improved.structured, role.shortLabel || role.label);
      await downloadResumePdf({
        structured: liveStructured,
        plainText: improvedDraftText || structuredResumeToText(improved.structured),
        fileName: targetName,
      });
    } catch (err) {
      console.warn('[resume-pdf] failed:', err?.message);
      setError('Could not generate the PDF right now. Please try copying the improved text instead.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCopyImproved = async () => {
    try {
      await navigator.clipboard.writeText(improvedDraftText || structuredResumeToText(improved?.structured));
      setCopiedImproved(true);
      setTimeout(() => setCopiedImproved(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleRerateImproved = async () => {
    const nextText = improvedDraftText || structuredResumeToText(improved?.structured);
    if (!nextText.trim()) return;
    await handleReview(nextText);
  };

  const handleClear = () => {
    setResumeText('');
    setExtractedLinks([]);
    setFileMeta(null);
    setReview(null);
    setReviewedProfileKey('');
    setImproved(null);
    setImprovedDraftText('');
    setImprovedDirty(false);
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
                        {extractedLinks.length > 0 ? ` · ${extractedLinks.length} ${extractedLinks.length === 1 ? 'link' : 'links'} preserved` : ''}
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

          {/* Optional Target Job Description (JD) Match */}
          <div style={{ marginTop: 10 }}>
            <button
              id="toggle-jd-matcher-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 12, padding: '4px 8px', color: 'var(--accent)' }}
              onClick={() => setShowJd((v) => !v)}
            >
              {showJd ? '− Hide Target Job Description' : '+ Match Against a Target Job Description (Optional)'}
              {jdMatch.hasJd && (
                <span className="tag tag-accent" style={{ marginLeft: 8, fontSize: 11 }}>
                  {jdMatch.matchPercent}% JD Match
                </span>
              )}
            </button>

            {showJd && (
              <div className="field-card" style={{ marginTop: 8 }}>
                <div className="field-head">
                  <label htmlFor="jd-paste-textarea">Target Job Description</label>
                  {jdMatch.hasJd && (
                    <span className="tag tag-accent" style={{ fontSize: 11 }}>
                      {jdMatch.matchedKeywords.length}/{jdMatch.totalKeywords} skills matched ({jdMatch.matchPercent}%)
                    </span>
                  )}
                </div>
                <textarea
                  id="jd-paste-textarea"
                  className="written-textarea"
                  style={{ minHeight: 105, fontSize: 12.5 }}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste the job description here to see exact keyword match %, missing requirements, and tailor your Behavioral / HM mock round…"
                />
                {jdMatch.hasJd && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                    {jdMatch.missingKeywords.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                        <span className="spec-label" style={{ marginRight: 4 }}>Missing from resume:</span>
                        {jdMatch.missingKeywords.slice(0, 10).map((kw) => (
                          <span key={kw} className="tag tag-diff-med" style={{ fontSize: 11 }}>{kw}</span>
                        ))}
                      </div>
                    )}
                    {jdMatch.matchedKeywords.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                        <span className="spec-label" style={{ marginRight: 4 }}>Matched:</span>
                        {jdMatch.matchedKeywords.slice(0, 10).map((kw) => (
                          <span key={kw} className="tag tag-accent" style={{ fontSize: 11 }}>{kw}</span>
                        ))}
                      </div>
                    )}
                    {jdMatch.suggestedFocus.length > 0 && (
                      <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                        <strong>Interview focus detected:</strong> {jdMatch.suggestedFocus.join(' · ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="resume-action-row">
            <span className="resume-target-inline">
              Judging for: <strong>{role.label}</strong> · {yoe} YoE · <strong>{domain.shortLabel}</strong>
              {companyName?.trim() ? ` · ${companyName.trim()}` : ` · ${companyTrack.shortLabel}`}
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {!isLiveAi && (
                <button
                  id="resume-connect-ai-btn"
                  type="button"
                  className="btn btn-secondary"
                  onClick={onOpenSettings}
                  title="Connect a free Gemini, Groq, or OpenRouter key (or OpenAI/Claude) for real AI resume review"
                >
                  <KeyRound size={14} />
                  Connect AI Key
                </button>
              )}
              <button
                id="improve-resume-btn"
                type="button"
                className="btn btn-secondary"
                onClick={handleImprove}
                disabled={improving || reviewing || parsing || resumeText.trim().length < 40}
                title="Rewrite into a clean ATS-friendly resume toward 100/100 and export as PDF"
              >
                {improving ? (
                  <>
                    <span className="spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: 'var(--accent)' }} />
                    Improving...
                  </>
                ) : (
                  <>
                    <Wand2 size={15} color="var(--accent)" />
                    {improved ? 'Re-improve Resume' : 'Improve to ~100 & PDF'}
                  </>
                )}
              </button>
              <button
                id="review-resume-btn"
                type="button"
                className="btn btn-primary"
                onClick={() => handleReview()}
                disabled={reviewing || improving || parsing || resumeText.trim().length < 40}
              >
                {reviewing ? (
                  <>
                    <span className="spinner" />
                    {isLiveAi ? 'AI Reviewing...' : 'Reviewing...'}
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    {review
                      ? isLiveAi ? 'Re-rate with AI' : 'Re-rate Resume'
                      : isLiveAi ? 'Rate Resume with AI' : 'Rate Resume as Senior Dev'}
                  </>
                )}
              </button>
            </div>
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
                    onClick={() => handleReview()}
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

          {/* Improved Resume Studio & PDF Export */}
          {improved && (
            <div id="improved-resume-panel" className="improved-resume-panel">
              <div className="improved-head">
                <div>
                  <div className="section-step">Improved ATS Resume Ready</div>
                  <h3 style={{ fontSize: 18, marginTop: 2 }}>
                    Optimized for {role.label} · {domain.shortLabel}
                  </h3>
                  {improved.targetScoreNote && (
                    <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                      {improved.targetScoreNote}
                    </p>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {(typeof improved.beforeScore === 'number' || typeof improved.afterScore === 'number') && (
                    <span className="score-jump-pill">
                      {improved.beforeScore ?? '—'} → {improved.afterScore ?? '95+'} / 100
                    </span>
                  )}
                  {improved.engine && <span className="tag tag-accent">{improved.engine}</span>}
                </div>
              </div>

              {improved.engine === 'rubric-fallback' && improved.notice && (
                <div className="notice-banner" style={{ fontSize: 12.5 }}>
                  <span>{improved.notice}</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
                    <KeyRound size={13} />
                    Add AI Key
                  </button>
                </div>
              )}

              {/* Changes Applied & Placeholders to Fill */}
              <div className="eval-grid-2">
                {improved.changesApplied?.length > 0 && (
                  <div className="resume-subcard">
                    <h3 style={{ color: 'var(--verdict-hire)' }}>
                      <CheckCircle2 size={15} />
                      What We Improved
                    </h3>
                    <ul className="clean-list">
                      {improved.changesApplied.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {improved.placeholdersToFill?.length > 0 && (
                  <div className="resume-subcard">
                    <h3 style={{ color: '#92400e' }}>
                      <AlertTriangle size={15} color="var(--verdict-lean)" />
                      Fill Before Sending (No Fake Stats!)
                    </h3>
                    <ul className="clean-list">
                      {improved.placeholdersToFill.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Actions Toolbar */}
              <div className="improved-actions-bar">
                <div className="tab-group" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!improvedEditMode}
                    className={`tab-btn ${!improvedEditMode ? 'active' : ''}`}
                    onClick={() => setImprovedEditMode(false)}
                  >
                    <Eye size={13} />
                    PDF Preview
                  </button>
                  <button
                    id="resume-edit-improved-btn"
                    type="button"
                    role="tab"
                    aria-selected={improvedEditMode}
                    className={`tab-btn ${improvedEditMode ? 'active' : ''}`}
                    onClick={() => setImprovedEditMode(true)}
                  >
                    <Edit3 size={13} />
                    Edit Text
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    id="rerate-improved-btn"
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleRerateImproved}
                    disabled={reviewing}
                  >
                    <RotateCcw size={13} />
                    Re-rate Improved
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCopyImproved}
                  >
                    {copiedImproved ? <Check size={13} /> : <Copy size={13} />}
                    {copiedImproved ? 'Copied' : 'Copy Text'}
                  </button>
                  <button
                    id="download-resume-pdf-btn"
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleDownloadPdf}
                    disabled={downloadingPdf}
                  >
                    {downloadingPdf ? (
                      <>
                        <span className="spinner" />
                        Building PDF...
                      </>
                    ) : (
                      <>
                        <Download size={14} />
                        Download PDF
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Live Editor + Real-Time Synced PDF Preview Sheet */}
              {improvedEditMode && (
                <div className="field-card">
                  <textarea
                    id="improved-resume-editor"
                    className="written-textarea"
                    style={{ minHeight: 280, fontFamily: 'var(--font-mono)', fontSize: 12.5 }}
                    value={improvedDraftText}
                    onChange={(e) => {
                      setImprovedDraftText(e.target.value);
                      setImprovedDirty(true);
                    }}
                  />
                  <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                    Live preview updates automatically below as you edit — Download PDF exports this exact version with clickable links.
                  </span>
                </div>
              )}

              {liveStructured && (
                <div id="ats-paper-preview" className="ats-paper-preview">
                  <div className="ats-header">
                    <div className="ats-name">{renderWithPlaceholders(liveStructured.header?.name || 'Your Name')}</div>
                    <div className="ats-contact">
                      {[
                        ...String(liveStructured.header?.contactLine || '').split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean),
                        ...(Array.isArray(liveStructured.header?.links) ? liveStructured.header.links.map((s) => String(s || '').trim()).filter(Boolean) : []),
                      ].map((tok, i, arr) => {
                        const href = toPreviewHref(tok);
                        const label = tok.replace(/^mailto:/i, '');
                        return (
                          <span key={`${tok}-${i}`}>
                            {href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: '2px' }}
                              >
                                {label}
                              </a>
                            ) : (
                              renderWithPlaceholders(label)
                            )}
                            {i < arr.length - 1 && <span style={{ color: '#94a3b8' }}>  |  </span>}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {liveStructured.summary && (
                    <div>
                      <div className="ats-sec-title">Summary</div>
                      <p style={{ fontSize: 12.5, color: '#334155', margin: 0 }}>
                        {renderWithPlaceholders(liveStructured.summary)}
                      </p>
                    </div>
                  )}

                  {liveStructured.skills?.length > 0 && (
                    <div>
                      <div className="ats-sec-title">Technical Skills</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12.5, color: '#334155' }}>
                        {liveStructured.skills.map((g, i) => (
                          <div key={i}>
                            {g.category && <strong style={{ color: '#0f172a' }}>{g.category}: </strong>}
                            {Array.isArray(g.items) ? g.items.join(', ') : g.items}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {liveStructured.experience?.length > 0 && (
                    <div>
                      <div className="ats-sec-title">Experience</div>
                      {liveStructured.experience.map((exp, i) => (
                        <div key={i} className="ats-entry">
                          <div className="ats-entry-top">
                            <strong>{[exp.role, exp.company].filter(Boolean).join(' — ')}</strong>
                            <span className="ats-entry-meta">{[exp.dates, exp.location].filter(Boolean).join(' | ')}</span>
                          </div>
                          <ul>
                            {(exp.bullets || []).map((b, j) => (
                              <li key={j}>{renderWithPlaceholders(b)}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}

                  {liveStructured.projects?.length > 0 && (
                    <div>
                      <div className="ats-sec-title">Projects</div>
                      {liveStructured.projects.map((proj, i) => {
                        const projHref = toPreviewHref(proj.link);
                        return (
                          <div key={i} className="ats-entry">
                            <div className="ats-entry-top">
                              <span>
                                <strong>{proj.name}</strong>
                                {proj.techStack && <em style={{ color: '#475569', fontSize: 12 }}> | {proj.techStack}</em>}
                              </span>
                              {proj.link && (
                                projHref ? (
                                  <a
                                    href={projHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="ats-entry-meta"
                                    style={{ color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: '2px' }}
                                  >
                                    {proj.link}
                                  </a>
                                ) : (
                                  <span className="ats-entry-meta" style={{ color: 'var(--accent)' }}>{proj.link}</span>
                                )
                              )}
                            </div>
                            <ul>
                              {(proj.bullets || []).map((b, j) => (
                                <li key={j}>{renderWithPlaceholders(b)}</li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {liveStructured.education?.length > 0 && (
                    <div>
                      <div className="ats-sec-title">Education</div>
                      {liveStructured.education.map((edu, i) => (
                        <div key={i} className="ats-entry">
                          <div className="ats-entry-top">
                            <strong>{renderWithPlaceholders(edu.school || edu.degree)}</strong>
                            <span className="ats-entry-meta">{renderWithPlaceholders(edu.dates || '')}</span>
                          </div>
                          {(edu.degree || edu.details) && (
                            <div style={{ fontSize: 12.2, color: '#475569' }}>
                              {renderWithPlaceholders([edu.school ? edu.degree : '', edu.details].filter(Boolean).join(' | '))}
                            </div>
                          )}
                        </div>
                      ))}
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
