import {
  AlertTriangle,
  BookOpen,
  Check,
  Code2,
  Copy,
  Layers,
  Lightbulb,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { EXPLAIN_CODE_LANGS, OFFLINE_DSA_LESSONS } from '../data/explainOfflineDsa';
import { OFFLINE_TOPIC_GUIDES } from '../data/explainOfflineTopics';
import { api, formatFriendlyAiError } from '../utils/api';
import { findOfflineDsaLesson, findOfflineTopicGuide } from '../utils/explainFallback';
import { normalizeAiDsaLesson, normalizeAiTopicGuide } from '../utils/explainNormalizer';
import { isTtsSupported, speakText, stopSpeaking } from '../utils/voiceTts';
import { DsaDryRunAnimator } from './DsaDryRunAnimator';
import { TopicVisualStage } from './TopicVisualStage';

const TOPIC_HIST_KEY = 'preploop_explain_topics_v1';
const DSA_HIST_KEY = 'preploop_explain_dsa_v1';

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
  const parts = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) return <code key={idx}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={idx}>{part.slice(2, -2)}</strong>;
    return <span key={idx}>{part}</span>;
  });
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
  const [dsaLoading, setDsaLoading] = useState(false);
  const [dsaError, setDsaError] = useState('');
  const [dsaHistory, setDsaHistory] = useState(() => loadList(DSA_HIST_KEY));

  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const handleExplainTopic = async (overrideQuery) => {
    const query = String(overrideQuery ?? topicInput).trim();
    if (!query) return;
    stopSpeaking();
    setSpeaking(false);
    setTopicError('');

    // Instant offline match if available and user isn't forcing a fresh custom query with AI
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

    // If user clicked a quick chip that matches offline, load it instantly (or fetch live on freeform)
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
      setActiveLesson(offlineMatch);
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
      setActiveLesson(offlineMatch);
      return;
    }

    setDsaLoading(true);
    try {
      const res = await api.explainDsa({ question: query, llmConfig });
      const normalized = normalizeAiDsaLesson(res?.lesson || res, query);
      if (!normalized?.title) {
        throw new Error('Could not generate a lesson for this problem. Please try again.');
      }
      setActiveLesson(normalized);
      setDsaHistory((prev) => {
        const next = [normalized, ...prev.filter((l) => l.title !== normalized.title)];
        saveList(DSA_HIST_KEY, next);
        return next;
      });
    } catch (err) {
      if (offlineMatch) {
        setActiveLesson(offlineMatch);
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
          to watch <strong>Brute Force → Optimal</strong> dry runs with synchronized code highlighting.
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
                style={{ flex: 1, fontSize: 14 }}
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
                <div>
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

              {/* EL5 One-Sentence Summary */}
              <div className="explain-callout-simple">
                <span className="spec-label">In Plain English</span>
                <p style={{ fontSize: 15.5, lineHeight: 1.55, margin: '4px 0 0', fontWeight: 500 }}>
                  {renderInline(activeGuide.simpleSummary)}
                </p>
              </div>

              {/* Real-World Analogy */}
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

              {/* Animated Step-by-Step Visual Stage */}
              <TopicVisualStage key={activeGuide.id} steps={activeGuide.visualSteps || []} />

              {/* Deep Dive Cards */}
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

              {/* Interview Traps & When NOT to Use */}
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

              {/* Multi-Language Code Example */}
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
                  <pre className="prompt-pre" style={{ margin: 0, fontSize: 12.5 }}>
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
              Write or paste any DSA question to animate Brute Force → Optimal + dry run + highlighted code
            </label>
            <div className="explain-input-row">
              <textarea
                id="explain-dsa-input"
                className="written-textarea"
                style={{ flex: 1, minHeight: 56, fontSize: 13.5 }}
                placeholder="e.g. Two Sum, Kadane's Maximum Subarray, Binary Search, Valid Parentheses, Move Zeroes, or paste any full LeetCode prompt..."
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
                {dsaLoading ? 'Animating…' : 'Explain & Animate'}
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
                  onClick={() => setActiveLesson(l)}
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
                <div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="tag tag-accent">DSA Visual Dry-Run</span>
                    {activeLesson.difficulty && <span className="tag">{activeLesson.difficulty}</span>}
                    {activeLesson.generatedByAi && <span className="tag tag-accent">Live AI Animation</span>}
                  </div>
                  <h2 style={{ fontSize: 25, lineHeight: 1.25 }}>{activeLesson.title}</h2>
                </div>
                {isTtsSupported() && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      toggleSpeak(
                        `${activeLesson.title}. ${activeLesson.plainEnglish}. ${activeLesson.realWorldAnalogy || ''}`
                      )
                    }
                  >
                    {speaking ? <VolumeX size={14} /> : <Volume2 size={14} color="var(--accent)" />}
                    {speaking ? 'Stop' : 'Listen'}
                  </button>
                )}
              </div>

              <div className="explain-callout-simple">
                <span className="spec-label">What This Question Really Asks</span>
                <p style={{ fontSize: 14.5, lineHeight: 1.55, margin: '4px 0 0' }}>
                  {renderInline(activeLesson.plainEnglish)}
                </p>
              </div>

              {activeLesson.realWorldAnalogy && (
                <div className="explain-callout-analogy">
                  <span className="spec-label">Real-World Analogy</span>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: '4px 0 0' }}>
                    {renderInline(activeLesson.realWorldAnalogy)}
                  </p>
                </div>
              )}

              {/* Approach Progression: Brute Force -> Better -> Optimal */}
              {activeLesson.approaches?.length > 0 && (
                <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Layers size={12} /> Approach Progression (Brute Force → Optimal)
                  </span>
                  <div className="explain-deep-grid">
                    {activeLesson.approaches.map((ap, idx) => {
                      const isOptimal = idx === activeLesson.approaches.length - 1;
                      return (
                        <div
                          key={idx}
                          className="practice-approach-card"
                          style={{
                            borderColor: isOptimal ? 'rgba(15, 118, 110, 0.4)' : undefined,
                            background: isOptimal ? 'rgba(15, 118, 110, 0.05)' : undefined,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 13.5 }}>
                              {idx + 1}. {ap.name}
                            </strong>
                            <div style={{ display: 'flex', gap: 5 }}>
                              <span className="tag" style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>T: {ap.time}</span>
                              <span className="tag" style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>S: {ap.space}</span>
                            </div>
                          </div>
                          <p style={{ fontSize: 12.5, lineHeight: 1.55, color: 'var(--ink-secondary)', marginTop: 6 }}>
                            {renderInline(ap.intuition)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Synchronized Animated Dry Run + Multi-Language Line-Highlighting Code */}
              <DsaDryRunAnimator key={activeLesson.id} lesson={activeLesson} />
            </article>
          )}
        </div>
      )}
    </main>
  );
}
