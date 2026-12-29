import {
  AlertTriangle,
  BookOpen,
  Check,
  Code2,
  Copy,
  HelpCircle,
  Layers,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { EXPLAIN_CODE_LANGS, OFFLINE_DSA_LESSONS } from '../data/explainOfflineDsa';
import { OFFLINE_TOPIC_GUIDES } from '../data/explainOfflineTopics';
import { api, formatFriendlyAiError } from '../utils/api';
import { findOfflineDsaLesson, findOfflineTopicGuide } from '../utils/explainFallback';
import {
  normalizeAiDsaLesson,
  normalizeAiTopicGuide,
  normalizeSingleApproach,
  normalizeSingleExample,
} from '../utils/explainNormalizer';
import { isTtsSupported, speakText, stopSpeaking } from '../utils/voiceTts';
import { DsaDryRunAnimator } from './DsaDryRunAnimator';
import { TopicVisualStage } from './TopicVisualStage';

const TOPIC_HIST_KEY = 'preploop_explain_topics_v1';
const DSA_HIST_KEY = 'preploop_explain_dsa_v2';

function loadList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore storage errors
  }
}

function renderInline(text = '') {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      const subParts = inner.split(/(`[^`]+`)/g);
      return (
        <strong key={idx}>
          {subParts.map((sp, si) =>
            sp.startsWith('`') && sp.endsWith('`') ? <code key={si}>{sp.slice(1, -1)}</code> : sp
          )}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) return <code key={idx}>{part.slice(1, -1)}</code>;
    return <span key={idx}>{part}</span>;
  });
}

function tierBadge(tier, idx, total) {
  if (tier === 'brute') return 'Brute Force';
  if (tier === 'optimal') return 'Optimal';
  if (tier === 'better') return 'Better';
  if (idx === 0 && total >= 2) return 'Brute Force';
  if (idx === total - 1) return 'Optimal';
  return 'Better';
}

export function ExplainView({ llmConfig, isLiveAi, onOpenSettings }) {
  const [mode, setMode] = useState('topic'); // 'topic' | 'dsa'

  // Topic Explain state
  const [topicInput, setTopicInput] = useState('');
  const [activeGuide, setActiveGuide] = useState(() => OFFLINE_TOPIC_GUIDES[0]);
  const [topicLang, setTopicLang] = useState('pseudocode');
  const [topicLoading, setTopicLoading] = useState(false);
  const [topicError, setTopicError] = useState('');
  const [topicHistory, setTopicHistory] = useState(() => loadList(TOPIC_HIST_KEY));
  const [copiedTopicCode, setCopiedTopicCode] = useState(false);

  // DSA Animator state
  const [dsaInput, setDsaInput] = useState('');
  const [activeLesson, setActiveLesson] = useState(() => OFFLINE_DSA_LESSONS[0]);
  const [selectedApproachIdx, setSelectedApproachIdx] = useState(() =>
    Math.max(0, (OFFLINE_DSA_LESSONS[0]?.approaches?.length || 1) - 1)
  );
  const [dsaLoading, setDsaLoading] = useState(false);
  const [approachLoading, setApproachLoading] = useState(false);
  const [extraExampleLoading, setExtraExampleLoading] = useState(false);
  const [dsaError, setDsaError] = useState('');
  const [dsaHistory, setDsaHistory] = useState(() => loadList(DSA_HIST_KEY));

  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const activateLesson = (lesson, preferredIdx = null) => {
    setActiveLesson(lesson);
    const total = lesson?.approaches?.length || 0;
    if (total === 0) {
      setSelectedApproachIdx(0);
    } else if (preferredIdx !== null && preferredIdx >= 0 && preferredIdx < total) {
      setSelectedApproachIdx(preferredIdx);
    } else {
      setSelectedApproachIdx(total - 1);
    }
  };

  const upsertHistory = (updatedLesson) => {
    if (!updatedLesson?.generatedByAi) return;
    setDsaHistory((prev) => {
      const next = [updatedLesson, ...prev.filter((l) => l.title !== updatedLesson.title)];
      saveList(DSA_HIST_KEY, next);
      return next;
    });
  };

  const handleExplainTopic = async (overrideQuery) => {
    const query = String(overrideQuery ?? topicInput).trim();
    if (!query) return;
    stopSpeaking();
    setSpeaking(false);
    setTopicError('');

    const offlineMatch = findOfflineTopicGuide(query);
    if (offlineMatch && !isLiveAi) {
      setActiveGuide(offlineMatch);
      return;
    }

    if (!isLiveAi) {
      setTopicError(
        `No built-in guide for "${query}" yet — pick a quick chip below or connect a free Gemini, Groq, or OpenRouter key in AI Settings to teach any topic live with animations!`
      );
      onOpenSettings?.();
      return;
    }

    if (overrideQuery && offlineMatch) {
      setActiveGuide(offlineMatch);
      return;
    }

    setTopicLoading(true);
    try {
      const res = await api.explainTopic({ topic: query, depth: 'deep', llmConfig });
      const normalized = normalizeAiTopicGuide(res?.guide || res, query);
      if (!normalized?.title) throw new Error('Could not build an explanation.');
      setActiveGuide(normalized);
      setTopicHistory((prev) => {
        const next = [normalized, ...prev.filter((g) => g.title !== normalized.title)];
        saveList(TOPIC_HIST_KEY, next);
        return next;
      });
    } catch (err) {
      if (offlineMatch) {
        setActiveGuide(offlineMatch);
        setTopicError('Live AI was unavailable, so I loaded the built-in animated guide for this topic.');
      } else {
        setTopicError(
          formatFriendlyAiError(err, 'Could not explain this topic right now. Try again or pick a built-in guide below.')
        );
      }
    } finally {
      setTopicLoading(false);
    }
  };

  const handleExplainDsa = async (overrideQuery) => {
    const query = String(overrideQuery ?? dsaInput).trim();
    if (!query) return;
    stopSpeaking();
    setSpeaking(false);
    setDsaError('');

    const offlineMatch = findOfflineDsaLesson(query);
    if (offlineMatch && !isLiveAi) {
      activateLesson(offlineMatch);
      return;
    }

    if (!isLiveAi) {
      setDsaError(
        `No built-in dry-run animation for "${query}" yet — pick a quick DSA problem below or connect a free Gemini, Groq, or OpenRouter key in AI Settings to animate any custom question!`
      );
      onOpenSettings?.();
      return;
    }

    if (overrideQuery && offlineMatch) {
      activateLesson(offlineMatch);
      return;
    }

    setDsaLoading(true);
    try {
      const res = await api.explainDsa({ question: query, llmConfig });
      const normalized = normalizeAiDsaLesson(res?.lesson || res, query);
      if (!normalized?.title) {
        throw new Error('Could not generate a lesson for this problem. Please try again.');
      }
      activateLesson(normalized);
      upsertHistory(normalized);
    } catch (err) {
      if (offlineMatch) {
        activateLesson(offlineMatch);
        setDsaError('Live AI was unavailable, so I loaded the built-in animated dry-run lesson.');
      } else {
        setDsaError(
          formatFriendlyAiError(err, 'Could not animate this DSA problem right now. Please try again.')
        );
      }
    } finally {
      setDsaLoading(false);
    }
  };

  const handleGenerateApproachDryRun = async (apIdx) => {
    const ap = activeLesson?.approaches?.[apIdx];
    if (!ap || !isLiveAi) return;
    setDsaError('');
    setApproachLoading(true);
    try {
      const res = await api.explainDsa({
        question: activeLesson.title,
        focusApproach: ap.name,
        llmConfig,
      });
      const normAp = normalizeSingleApproach(
        res?.approach || res,
        apIdx,
        activeLesson.approaches.length,
        activeLesson.title
      );
      const updatedApproaches = activeLesson.approaches.map((oldAp, i) =>
        i === apIdx
          ? {
              ...oldAp,
              ...normAp,
              name: normAp.name || oldAp.name,
              tier: oldAp.tier || normAp.tier,
              code: Object.values(normAp.code || {}).some(Boolean) ? normAp.code : oldAp.code,
              examples: normAp.examples?.length ? normAp.examples : oldAp.examples,
              hasOwnDryRun: Boolean(normAp.examples?.length || oldAp.hasOwnDryRun),
            }
          : oldAp
      );
      const updatedLesson = { ...activeLesson, approaches: updatedApproaches };
      activateLesson(updatedLesson, apIdx);
      upsertHistory(updatedLesson);
    } catch (err) {
      setDsaError(
        formatFriendlyAiError(err, `Could not generate a deeper dry run for "${ap.name}" right now.`)
      );
    } finally {
      setApproachLoading(false);
    }
  };

  const handleGenerateExtraExample = async (apIdx, customInput = '') => {
    const ap = activeLesson?.approaches?.[apIdx];
    if (!ap || !isLiveAi) return false;
    setDsaError('');
    setExtraExampleLoading(true);
    try {
      const res = await api.explainDsa({
        question: activeLesson.title,
        focusApproach: ap.name,
        extraExample: true,
        customInput,
        llmConfig,
      });
      const newEx = normalizeSingleExample(
        res?.example || res,
        ap.examples?.length || 0,
        activeLesson.title
      );
      if (!newEx) throw new Error('Could not build a new example.');
      const updatedApproaches = activeLesson.approaches.map((oldAp, i) =>
        i === apIdx
          ? {
              ...oldAp,
              examples: [...(oldAp.examples || []), newEx],
              hasOwnDryRun: true,
            }
          : oldAp
      );
      const updatedLesson = { ...activeLesson, approaches: updatedApproaches };
      activateLesson(updatedLesson, apIdx);
      upsertHistory(updatedLesson);
      return true;
    } catch (err) {
      setDsaError(formatFriendlyAiError(err, 'Could not generate a new edge-case example right now.'));
      return false;
    } finally {
      setExtraExampleLoading(false);
    }
  };

  const toggleSpeak = (text) => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    speakText(text, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const activeTopicCode =
    activeGuide?.code?.[topicLang] ||
    activeGuide?.code?.pseudocode ||
    activeGuide?.code?.javascript ||
    '';

  const copyTopicCode = async () => {
    try {
      await navigator.clipboard.writeText(activeTopicCode);
      setCopiedTopicCode(true);
      setTimeout(() => setCopiedTopicCode(false), 1500);
    } catch {
      // ignore
    }
  };

  const jumpToAnimatorWithApproach = (idx) => {
    setSelectedApproachIdx(idx);
    const el = document.getElementById('dsa-animator-shell');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="page-shell">
      <header className="hero-block" style={{ maxWidth: 880, marginBottom: 22 }}>
        <div className="hero-kicker">Visual Learning Studio · Plain English + Real-World Analogies + Animations</div>
        <h1 className="hero-title">
          Learn anything, <em>deeply &amp; visually</em>.
        </h1>
        <p className="hero-subtitle">
          Type any topic to get a <strong>plain-English deep dive</strong> with a real-world analogy,
          step-by-step animation &amp; multi-language code — or paste any <strong>DSA question</strong>{' '}
          to switch between <strong>Brute Force → Optimal</strong> dry runs with synchronized code highlighting.
        </p>
      </header>

      {/* Mode Switcher */}
      <div className="practice-dsa-tabs" role="tablist" aria-label="Explain studio mode" style={{ marginBottom: 18 }}>
        <button
          id="explain-mode-topic-btn"
          type="button"
          role="tab"
          aria-selected={mode === 'topic'}
          className={`practice-dsa-tab ${mode === 'topic' ? 'active' : ''}`}
          onClick={() => { stopSpeaking(); setSpeaking(false); setMode('topic'); }}
        >
          <Lightbulb size={14} />
          Explain a Topic
        </button>
        <button
          id="explain-mode-dsa-btn"
          type="button"
          role="tab"
          aria-selected={mode === 'dsa'}
          className={`practice-dsa-tab ${mode === 'dsa' ? 'active' : ''}`}
          onClick={() => { stopSpeaking(); setSpeaking(false); setMode('dsa'); }}
        >
          <Code2 size={14} />
          DSA Dry-Run Animator
        </button>
      </div>

      {/* ================= MODE 1: EXPLAIN A TOPIC ================= */}
      {mode === 'topic' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section className="explain-prompt-card">
            <label className="form-label" htmlFor="explain-topic-input">
              Write any topic you want taught simply &amp; in depth
            </label>
            <div className="explain-input-row">
              <input
                id="explain-topic-input"
                type="text"
                className="form-input"
                style={{ flex: 1, minWidth: 220, fontSize: 14 }}
                placeholder="e.g. Consistent Hashing, Database Indexing, Kafka Consumer Groups, Virtual Threads, React Fiber..."
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleExplainTopic();
                }}
              />
              <button
                id="explain-topic-submit-btn"
                type="button"
                className="btn btn-primary"
                onClick={() => handleExplainTopic()}
                disabled={topicLoading}
              >
                <Sparkles size={15} />
                {topicLoading ? 'Teaching…' : 'Teach Me'}
              </button>
            </div>

            <div className="practice-pill-row" style={{ marginTop: 10 }}>
              <span className="spec-label" style={{ alignSelf: 'center', margin: '0 4px 0 0' }}>
                Instant Guides:
              </span>
              {OFFLINE_TOPIC_GUIDES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`bank-cat-pill ${activeGuide?.id === g.id ? 'active' : ''}`}
                  onClick={() => { setTopicInput(g.title); handleExplainTopic(g.title); }}
                >
                  {g.title}
                </button>
              ))}
              {topicHistory.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`bank-cat-pill ${activeGuide?.id === g.id ? 'active' : ''}`}
                  onClick={() => setActiveGuide(g)}
                >
                  {g.title}
                </button>
              ))}
            </div>

            {topicError && (
              <div className="notice-banner" style={{ marginTop: 10, fontSize: 12.5 }}>
                <span>{topicError}</span>
              </div>
            )}
          </section>

          {activeGuide && (
            <article id="explain-topic-lesson" className="explain-lesson-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="tag tag-accent">{activeGuide.category || 'Engineering Concept'}</span>
                    {activeGuide.generatedByAi && <span className="tag tag-accent">Live AI Lesson</span>}
                  </div>
                  <h2 style={{ fontSize: 26, lineHeight: 1.2 }}>{activeGuide.title}</h2>
                </div>
                {isTtsSupported() && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      toggleSpeak(
                        `${activeGuide.title}. ${activeGuide.simpleSummary}. Real-world analogy: ${activeGuide.analogy?.story || ''}`
                      )
                    }
                  >
                    {speaking ? <VolumeX size={14} /> : <Volume2 size={14} color="var(--accent)" />}
                    {speaking ? 'Stop Reading' : 'Read Aloud'}
                  </button>
                )}
              </div>

              <div className="explain-callout-simple">
                <span className="spec-label">In Plain English</span>
                <p style={{ fontSize: 15.5, lineHeight: 1.55, margin: '4px 0 0', fontWeight: 500 }}>
                  {renderInline(activeGuide.simpleSummary)}
                </p>
              </div>

              {activeGuide.analogy?.story && (
                <div className="explain-callout-analogy">
                  <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <BookOpen size={12} /> Real-World Example — {activeGuide.analogy.title}
                  </span>
                  <p style={{ fontSize: 14, lineHeight: 1.65, margin: '6px 0 0', color: 'var(--ink-primary)' }}>
                    {renderInline(activeGuide.analogy.story)}
                  </p>
                </div>
              )}

              {(activeGuide.corePrinciples?.length > 0 || activeGuide.mentalModel?.length > 0) && (
                <div className="explain-deep-grid">
                  {activeGuide.corePrinciples?.length > 0 && (
                    <div className="explain-deep-card">
                      <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Target size={12} /> Core Principles
                      </span>
                      <ul className="explain-rich-list">
                        {activeGuide.corePrinciples.map((p, i) => <li key={i}>{renderInline(p)}</li>)}
                      </ul>
                    </div>
                  )}
                  {activeGuide.mentalModel?.length > 0 && (
                    <div className="explain-deep-card">
                      <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Lightbulb size={12} /> How To Think About It
                      </span>
                      <ol className="explain-rich-list">
                        {activeGuide.mentalModel.map((m, i) => <li key={i}>{renderInline(m)}</li>)}
                      </ol>
                    </div>
                  )}
                </div>
              )}

              <TopicVisualStage key={activeGuide.id} steps={activeGuide.visualSteps || []} />

              {activeGuide.deepDive?.length > 0 && (
                <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span className="spec-label">In-Depth Breakdown</span>
                  <div className="explain-deep-grid">
                    {activeGuide.deepDive.map((sec, idx) => (
                      <div key={idx} className="explain-deep-card">
                        <h3 style={{ fontSize: 15, marginBottom: 6 }}>{sec.heading}</h3>
                        <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-secondary)', margin: 0, whiteSpace: 'pre-line' }}>
                          {renderInline(sec.body)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {activeGuide.realWorldUses?.length > 0 && (
                <section className="explain-deep-card">
                  <span className="spec-label">Where Companies Use This in Production</span>
                  <ul className="explain-rich-list">
                    {activeGuide.realWorldUses.map((u, i) => <li key={i}>{renderInline(u)}</li>)}
                  </ul>
                </section>
              )}

              {(activeGuide.traps?.length > 0 || activeGuide.whenToAvoid) && (
                <section className="explain-traps-box">
                  <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#9a3412' }}>
                    <AlertTriangle size={12} /> Common Mistakes &amp; Interview Traps
                  </span>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                    {(activeGuide.traps || []).map((t, i) => (
                      <li key={i}>{renderInline(t)}</li>
                    ))}
                  </ul>
                  {activeGuide.whenToAvoid && (
                    <p style={{ fontSize: 13, marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(180,83,9,0.18)', color: 'var(--ink-secondary)' }}>
                      <strong>When NOT to use this:</strong> {renderInline(activeGuide.whenToAvoid)}
                    </p>
                  )}
                </section>
              )}

              {activeGuide.followUps?.length > 0 && (
                <section className="explain-deep-card">
                  <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <HelpCircle size={12} /> Likely Interview Follow-Ups
                  </span>
                  <ul className="explain-rich-list">
                    {activeGuide.followUps.map((f, i) => <li key={i}>{renderInline(f)}</li>)}
                  </ul>
                </section>
              )}

              {activeTopicCode && (
                <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="spec-label" style={{ margin: 0 }}>Code Example</span>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <select
                        id="explain-topic-lang-select"
                        className="form-select bank-select"
                        style={{ width: 'auto', minWidth: 128, fontSize: 12, padding: '4px 8px' }}
                        value={topicLang}
                        onChange={(e) => setTopicLang(e.target.value)}
                        aria-label="Select topic code language"
                      >
                        {EXPLAIN_CODE_LANGS.map((l) => (
                          <option key={l.id} value={l.id}>{l.label}</option>
                        ))}
                      </select>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={copyTopicCode}>
                        {copiedTopicCode ? <Check size={12} /> : <Copy size={12} />}
                        {copiedTopicCode ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                  <pre className="prompt-pre" style={{ margin: 0, fontSize: 12.5, overflowX: 'auto' }}>
                    {activeTopicCode}
                  </pre>
                </section>
              )}
            </article>
          )}
        </div>
      )}

      {/* ================= MODE 2: DSA DRY-RUN ANIMATOR ================= */}
      {mode === 'dsa' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section className="explain-prompt-card">
            <label className="form-label" htmlFor="explain-dsa-input">
              Write or paste any DSA question to get deep theory + selectable Brute Force → Optimal dry runs
            </label>
            <div className="explain-input-row">
              <textarea
                id="explain-dsa-input"
                className="written-textarea"
                style={{ flex: 1, minWidth: 220, minHeight: 56, fontSize: 13.5 }}
                placeholder="e.g. Intersection of Two Linked Lists, Two Sum, Kadane's Maximum Subarray, Binary Search, or paste any full LeetCode prompt..."
                value={dsaInput}
                onChange={(e) => setDsaInput(e.target.value)}
              />
              <button
                id="explain-dsa-submit-btn"
                type="button"
                className="btn btn-primary"
                style={{ alignSelf: 'stretch' }}
                onClick={() => handleExplainDsa()}
                disabled={dsaLoading}
              >
                <Sparkles size={15} />
                {dsaLoading ? 'Building Lesson…' : 'Explain & Animate'}
              </button>
            </div>

            <div className="practice-pill-row" style={{ marginTop: 10 }}>
              <span className="spec-label" style={{ alignSelf: 'center', margin: '0 4px 0 0' }}>
                Instant Animations:
              </span>
              {OFFLINE_DSA_LESSONS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`bank-cat-pill ${activeLesson?.id === l.id ? 'active' : ''}`}
                  onClick={() => { setDsaInput(l.title); handleExplainDsa(l.title); }}
                >
                  {l.title.split('—')[0].trim()}
                </button>
              ))}
              {dsaHistory.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`bank-cat-pill ${activeLesson?.id === l.id ? 'active' : ''}`}
                  onClick={() => activateLesson(l)}
                >
                  {l.title}
                </button>
              ))}
            </div>

            {dsaError && (
              <div className="notice-banner" style={{ marginTop: 10, fontSize: 12.5 }}>
                <span>{dsaError}</span>
              </div>
            )}
          </section>

          {activeLesson && (
            <article id="explain-dsa-lesson" className="explain-lesson-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="tag tag-accent">DSA Visual Deep Dive</span>
                    {activeLesson.difficulty && <span className="tag">{activeLesson.difficulty}</span>}
                    {activeLesson.pattern && <span className="tag">{activeLesson.pattern}</span>}
                    {activeLesson.generatedByAi && <span className="tag tag-accent">Live AI Lesson</span>}
                  </div>
                  <h2 style={{ fontSize: 25, lineHeight: 1.25 }}>{activeLesson.title}</h2>
                </div>
                {isTtsSupported() && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      toggleSpeak(
                        `${activeLesson.title}. ${activeLesson.plainEnglish}. ${activeLesson.keyInsight || ''} ${activeLesson.realWorldAnalogy || ''}`
                      )
                    }
                  >
                    {speaking ? <VolumeX size={14} /> : <Volume2 size={14} color="var(--accent)" />}
                    {speaking ? 'Stop' : 'Listen'}
                  </button>
                )}
              </div>

              {/* Plain English + Key Insight */}
              <div className="explain-callout-simple">
                <span className="spec-label">What This Question Really Asks</span>
                <p style={{ fontSize: 14.5, lineHeight: 1.6, margin: '4px 0 0' }}>
                  {renderInline(activeLesson.plainEnglish)}
                </p>
              </div>

              {activeLesson.realWorldAnalogy && (
                <div className="explain-callout-analogy">
                  <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <BookOpen size={12} /> Real-World Analogy
                  </span>
                  <p style={{ fontSize: 13.5, lineHeight: 1.65, margin: '4px 0 0' }}>
                    {renderInline(activeLesson.realWorldAnalogy)}
                  </p>
                </div>
              )}

              {activeLesson.keyInsight && (
                <div className="explain-callout-insight">
                  <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#0f766e' }}>
                    <Lightbulb size={12} /> The Core &ldquo;Aha!&rdquo; Insight
                  </span>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: '4px 0 0' }}>
                    {renderInline(activeLesson.keyInsight)}
                  </p>
                </div>
              )}

              {/* Rich Theory Grid: Mental Model, Constraints, Edge Cases */}
              {(activeLesson.mentalModel?.length > 0 ||
                activeLesson.constraints?.length > 0 ||
                activeLesson.edgeCases?.length > 0) && (
                <div className="explain-deep-grid">
                  {activeLesson.mentalModel?.length > 0 && (
                    <div className="explain-deep-card">
                      <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Target size={12} /> Interview Mental Model
                      </span>
                      <ol className="explain-rich-list">
                        {activeLesson.mentalModel.map((m, i) => <li key={i}>{renderInline(m)}</li>)}
                      </ol>
                    </div>
                  )}
                  {(activeLesson.constraints?.length > 0 || activeLesson.edgeCases?.length > 0) && (
                    <div className="explain-deep-card">
                      {activeLesson.constraints?.length > 0 && (
                        <div style={{ marginBottom: activeLesson.edgeCases?.length ? 12 : 0 }}>
                          <span className="spec-label">Constraints &amp; Rules</span>
                          <ul className="explain-rich-list">
                            {activeLesson.constraints.map((c, i) => <li key={i}>{renderInline(c)}</li>)}
                          </ul>
                        </div>
                      )}
                      {activeLesson.edgeCases?.length > 0 && (
                        <div>
                          <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <ShieldAlert size={12} /> Edge Cases to Watch
                          </span>
                          <ul className="explain-rich-list">
                            {activeLesson.edgeCases.map((e, i) => <li key={i}>{renderInline(e)}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Clickable Approach Progression Cards (Synced with Animator!) */}
              {activeLesson.approaches?.length > 0 && (
                <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="spec-label" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Layers size={12} /> Compare Approaches (Click any card to view its code &amp; dry run)
                    </span>
                  </div>
                  <div className="explain-deep-grid">
                    {activeLesson.approaches.map((ap, idx) => {
                      const isSelected = idx === Math.min(selectedApproachIdx, activeLesson.approaches.length - 1);
                      const hasDryRun =
                        (Array.isArray(ap.examples) && ap.examples.length > 0) ||
                        (idx === activeLesson.approaches.length - 1 && Array.isArray(activeLesson.examples) && activeLesson.examples.length > 0);
                      return (
                        <button
                          key={`${ap.name}-${idx}`}
                          id={`explain-approach-card-${idx}`}
                          type="button"
                          className={`explain-approach-card ${isSelected ? 'selected' : ''}`}
                          onClick={() => jumpToAnimatorWithApproach(idx)}
                          aria-pressed={isSelected}
                        >
                          <div className="explain-ap-card-top">
                            <span className={`explain-ap-tier tier-${ap.tier || 'better'}`}>
                              {tierBadge(ap.tier, idx, activeLesson.approaches.length)}
                            </span>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              <span className="tag" style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>T: {ap.time}</span>
                              <span className="tag" style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>S: {ap.space}</span>
                            </div>
                          </div>
                          <strong className="explain-ap-card-title">
                            {idx + 1}. {ap.name}
                          </strong>
                          <p className="explain-ap-card-body">{renderInline(ap.intuition)}</p>
                          <span className="explain-ap-card-cta">
                            {isSelected
                              ? '● Viewing in Dry-Run Animator'
                              : hasDryRun
                                ? 'View code & dry run →'
                                : isLiveAi
                                  ? 'Click to generate dry run →'
                                  : 'Select approach →'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Synchronized Animated Dry Run + Multi-Language Line-Highlighting Code */}
              <DsaDryRunAnimator
                key={activeLesson.id}
                lesson={activeLesson}
                selectedApproachIdx={selectedApproachIdx}
                onSelectApproach={setSelectedApproachIdx}
                isLiveAi={isLiveAi}
                onGenerateApproachDryRun={handleGenerateApproachDryRun}
                onGenerateExtraExample={handleGenerateExtraExample}
                approachLoading={approachLoading}
                extraExampleLoading={extraExampleLoading}
              />

              {/* Complexity Proof, Interview Tips & Follow-Ups */}
              {(activeLesson.complexityNotes ||
                activeLesson.interviewTips?.length > 0 ||
                activeLesson.followUps?.length > 0) && (
                <div className="explain-deep-grid">
                  {activeLesson.complexityNotes && (
                    <div className="explain-deep-card">
                      <span className="spec-label">Complexity Comparison</span>
                      <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-secondary)', margin: '4px 0 0' }}>
                        {renderInline(activeLesson.complexityNotes)}
                      </p>
                    </div>
                  )}
                  {activeLesson.interviewTips?.length > 0 && (
                    <div className="explain-traps-box" style={{ margin: 0 }}>
                      <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#9a3412' }}>
                        <AlertTriangle size={12} /> Interview Tips &amp; Common Bugs
                      </span>
                      <ul className="explain-rich-list" style={{ marginTop: 6 }}>
                        {activeLesson.interviewTips.map((t, i) => <li key={i}>{renderInline(t)}</li>)}
                      </ul>
                    </div>
                  )}
                  {activeLesson.followUps?.length > 0 && (
                    <div className="explain-deep-card">
                      <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <HelpCircle size={12} /> Likely Follow-Up Questions
                      </span>
                      <ul className="explain-rich-list">
                        {activeLesson.followUps.map((f, i) => <li key={i}>{renderInline(f)}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </article>
          )}
        </div>
      )}
    </main>
  );
}
