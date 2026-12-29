import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Code2,
  Lightbulb,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DIFFICULTY_LEVELS, getTopicById, PRACTICE_QUESTIONS, PRACTICE_TOPICS } from '../data/practiceBank';
import { api, formatFriendlyAiError } from '../utils/api';
import { getPracticeDsaSpec } from '../utils/practiceDsaEnricher';
import { isTtsSupported, speakText, stopSpeaking } from '../utils/voiceTts';
import { PracticeDsaWorkbench } from './PracticeDsaWorkbench';
import { VoiceDictationButton } from './VoiceDictationButton';

const PRACTICE_STORAGE_KEY = 'preploop_practice_progress_v1';
const AI_QUESTIONS_STORAGE_KEY = 'preploop_practice_ai_questions_v1';

function loadPracticeProgress() {
  try {
    const raw = localStorage.getItem(PRACTICE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePracticeProgress(map) {
  try {
    localStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function loadAiQuestions() {
  try {
    const raw = localStorage.getItem(AI_QUESTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAiQuestions(list) {
  try {
    localStorage.setItem(AI_QUESTIONS_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore storage quota errors
  }
}

function diffToneClass(diff = '') {
  const d = diff.toLowerCase();
  if (d === 'hard') return 'tag-diff-hard';
  if (d === 'medium') return 'tag-diff-med';
  if (d === 'easy') return 'tag-accent';
  return 'practice-diff-beginner';
}

function evaluatePracticeLocally(question, answerText) {
  const clean = String(answerText || '').trim();
  const lower = clean.toLowerCase();
  const keywords = Array.isArray(question?.expectedKeywords) ? question.expectedKeywords : [];
  const matched = keywords.filter((kw) => lower.includes(kw.toLowerCase()));
  const missing = keywords.filter((kw) => !lower.includes(kw.toLowerCase()));
  const words = clean ? clean.split(/\s+/).length : 0;

  const coverage = keywords.length ? matched.length / keywords.length : 0.5;
  const depthBonus = Math.min(1.5, words / 40);
  const rawScore = Math.min(9.6, Math.max(1.5, coverage * 8.2 + depthBonus));
  const score = Number(rawScore.toFixed(1));

  let verdict = 'needs_work';
  let label = 'Needs More Depth';
  let summary = 'Include the core trade-offs, invariants, and missing keywords below to hit the interview bar.';
  if (score >= 7.0) {
    verdict = 'solid';
    label = 'Interview-Ready Answer';
    summary = 'Strong conceptual coverage — you nailed the core signals interviewers check for this topic.';
  } else if (score >= 5.0) {
    verdict = 'partial';
    label = 'Good Start — Fill the Gaps';
    summary = 'You hit several right ideas. Mention the missing concepts below to tighten your answer.';
  }

  return {
    verdict,
    label,
    score,
    summary,
    goodPoints: matched.slice(0, 6).map((k) => `Covered: ${k}`),
    missingPoints: missing.slice(0, 5).map((k) => `Consider mentioning: ${k}`),
    engine: 'rubric-fallback',
  };
}

function renderBoldAndCode(text = '') {
  const parts = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) return <code key={idx}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={idx}>{part.slice(2, -2)}</strong>;
    return <span key={idx}>{part}</span>;
  });
}

export function PracticeView({
  llmConfig,
  isLiveAi,
  onOpenSettings,
  onOpenInInterviewRoom,
  onPracticeActivity,
}) {
  const [topicId, setTopicId] = useState('dsa');
  const [subTopic, setSubTopic] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [progressMap, setProgressMap] = useState(() => loadPracticeProgress());
  const [aiQuestions, setAiQuestions] = useState(() => loadAiQuestions());
  const [activeId, setActiveId] = useState(() => PRACTICE_QUESTIONS[0]?.id || '');

  const [answerDraft, setAnswerDraft] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showModel, setShowModel] = useState(false);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [checkError, setCheckError] = useState('');
  const [speaking, setSpeaking] = useState(false);

  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiGenError, setAiGenError] = useState('');
  const [customSubTopic, setCustomSubTopic] = useState('');

  const activeTopic = getTopicById(topicId);

  useEffect(() => () => stopSpeaking(), []);

  const allQuestions = useMemo(
    () => [...aiQuestions, ...PRACTICE_QUESTIONS],
    [aiQuestions]
  );

  const topicQuestions = useMemo(
    () => allQuestions.filter((q) => q.topic === topicId),
    [allQuestions, topicId]
  );

  const dynamicSubTopics = useMemo(() => {
    const base = [...activeTopic.subTopics];
    topicQuestions.forEach((q) => {
      if (q.subTopic && !base.includes(q.subTopic)) base.push(q.subTopic);
    });
    return base;
  }, [activeTopic, topicQuestions]);

  const diffCounts = useMemo(() => {
    const base = subTopic === 'all' ? topicQuestions : topicQuestions.filter((q) => q.subTopic === subTopic);
    const out = { all: base.length };
    DIFFICULTY_LEVELS.forEach((lvl) => {
      out[lvl] = base.filter((q) => q.difficulty === lvl).length;
    });
    return out;
  }, [topicQuestions, subTopic]);

  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return topicQuestions.filter((q) => {
      if (subTopic !== 'all' && q.subTopic !== subTopic) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      const done = Boolean(progressMap[q.id]?.practiced);
      if (statusFilter === 'solved' && !done) return false;
      if (statusFilter === 'unsolved' && done) return false;
      if (term) {
        const hay = `${q.title} ${q.prompt} ${q.subTopic} ${(q.askedIn || []).join(' ')} ${q.sourcePlatform || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [topicQuestions, subTopic, difficulty, statusFilter, search, progressMap]);

  const activeQuestion =
    filteredQuestions.find((q) => q.id === activeId) ||
    filteredQuestions[0] ||
    null;

  const selectQuestion = (q) => {
    if (!q) return;
    stopSpeaking();
    setSpeaking(false);
    setActiveId(q.id);
    setAnswerDraft(progressMap[q.id]?.lastAnswer || '');
    setShowHint(false);
    setShowModel(false);
    setFeedback(null);
    setCheckError('');
  };

  const handleSelectTopic = (nextTopicId) => {
    setTopicId(nextTopicId);
    setSubTopic('all');
    setDifficulty('all');
    setCustomSubTopic('');
    setAiGenError('');
    const first = allQuestions.find((q) => q.topic === nextTopicId);
    if (first) selectQuestion(first);
  };

  const handleGenerateWithAi = async () => {
    setAiGenError('');
    if (!isLiveAi) {
      setAiGenError('Connect a free Gemini, Groq, OpenRouter, OpenAI, or Claude key in AI Settings to generate unlimited practice questions.');
      onOpenSettings?.();
      return;
    }
    const targetSubTopic =
      customSubTopic.trim() ||
      (subTopic !== 'all' ? subTopic : activeTopic.subTopics[Math.floor(Math.random() * activeTopic.subTopics.length)]);
    const targetDiff = difficulty !== 'all' ? difficulty : 'Medium';

    setGeneratingAi(true);
    try {
      const res = await api.generatePracticeQuestion({
        topic: activeTopic,
        subTopic: targetSubTopic,
        difficulty: targetDiff,
        existingTitles: topicQuestions.map((q) => q.title).slice(0, 25),
        llmConfig,
      });
      if (!res?.question?.title || !res?.question?.prompt) {
        throw new Error('AI returned an incomplete question. Please try again.');
      }
      const created = res.question;
      setAiQuestions((prev) => {
        const next = [created, ...prev];
        saveAiQuestions(next);
        return next;
      });
      setSubTopic(created.subTopic || 'all');
      setDifficulty('all');
      setStatusFilter('all');
      setSearch('');
      setCustomSubTopic('');
      selectQuestion(created);
    } catch (err) {
      setAiGenError(
        formatFriendlyAiError(err, 'Could not generate a practice question right now. Please try again.')
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleDeleteAiQuestion = (questionId) => {
    setAiQuestions((prev) => {
      const next = prev.filter((q) => q.id !== questionId);
      saveAiQuestions(next);
      return next;
    });
    if (activeId === questionId) {
      const fallback = PRACTICE_QUESTIONS.find((q) => q.topic === topicId);
      if (fallback) selectQuestion(fallback);
    }
  };

  const handleTogglePracticed = (questionId, extra = {}) => {
    setProgressMap((prev) => {
      const existing = prev[questionId] || {};
      const nextPracticed = extra.forcePracticed ? true : !existing.practiced;
      const updated = {
        ...prev,
        [questionId]: {
          ...existing,
          practiced: nextPracticed,
          lastAnswer: extra.lastAnswer ?? existing.lastAnswer ?? answerDraft,
          lastScore: extra.lastScore ?? existing.lastScore ?? null,
          updatedAt: new Date().toISOString(),
        },
      };
      savePracticeProgress(updated);
      return updated;
    });
    onPracticeActivity?.();
  };

  const handleCheckAnswer = async (payload = {}) => {
    const text = typeof payload?.writtenAnswer === 'string' ? payload.writtenAnswer : answerDraft;
    const code = typeof payload?.code === 'string' ? payload.code : '';
    const lang = payload?.language || 'javascript';
    const combined = [text.trim(), code.trim() ? `Code (${lang}):\n${code.trim()}` : ''].filter(Boolean).join('\n\n');
    if (!activeQuestion || !combined) return;
    setChecking(true);
    setCheckError('');
    try {
      let result;
      if (isLiveAi) {
        result = await api.checkApproach({
          role: { label: 'Software Engineer' },
          yoe: 2,
          domain: { label: activeTopic.fullLabel },
          round: { label: `${activeTopic.label} · ${activeQuestion.subTopic}`, type: activeQuestion.topic === 'hld' ? 'system_design' : 'dsa' },
          question: {
            title: activeQuestion.title,
            prompt: activeQuestion.prompt,
            constraints: activeQuestion.expectedKeywords || [],
            expectedKeywords: activeQuestion.expectedKeywords || [],
          },
          approach: combined,
          llmConfig,
        });
      } else {
        result = evaluatePracticeLocally(activeQuestion, combined);
      }
      setFeedback(result);
      handleTogglePracticed(activeQuestion.id, {
        forcePracticed: true,
        lastAnswer: text || answerDraft,
        lastScore: result.score ?? null,
      });
    } catch (err) {
      setCheckError(
        formatFriendlyAiError(err, 'Could not evaluate your answer right now. Showing local rubric feedback instead.')
      );
      setFeedback(evaluatePracticeLocally(activeQuestion, combined));
    } finally {
      setChecking(false);
    }
  };

  const handlePickRandom = () => {
    if (!filteredQuestions.length) return;
    const unsolved = filteredQuestions.filter((q) => !progressMap[q.id]?.practiced);
    const pool = unsolved.length ? unsolved : filteredQuestions;
    selectQuestion(pool[Math.floor(Math.random() * pool.length)]);
  };

  const handleLaunchFullRoom = () => {
    if (!activeQuestion || !onOpenInInterviewRoom) return;
    const typeMap = {
      dsa: 'dsa',
      hld: 'system_design',
      lld: 'lld',
      java: 'domain_deep_dive',
      spring: 'domain_deep_dive',
      backend: 'domain_deep_dive',
    };
    const dsaSpec = activeQuestion.topic === 'dsa' ? getPracticeDsaSpec(activeQuestion) : null;
    onOpenInInterviewRoom({
      id: activeQuestion.id,
      type: typeMap[activeQuestion.topic] || 'dsa',
      roundCategory: typeMap[activeQuestion.topic] || 'dsa',
      title: activeQuestion.title,
      difficulty: activeQuestion.difficulty,
      recency: `${activeTopic.label} · ${activeQuestion.subTopic}`,
      askedInCompanies: activeQuestion.askedIn || [],
      sourcePlatform: activeQuestion.sourcePlatform || 'Community Report',
      tags: [activeTopic.label, activeQuestion.subTopic, activeQuestion.difficulty],
      prompt: activeQuestion.prompt,
      constraints: dsaSpec?.constraints || [],
      examples: dsaSpec?.examples || [],
      hints: dsaSpec?.hints || (activeQuestion.hint ? [activeQuestion.hint] : []),
      starterCode: dsaSpec?.starterCode
        ? dsaSpec.starterCode
        : activeQuestion.codeSnippet
        ? {
            javascript: activeQuestion.topic === 'dsa' ? activeQuestion.codeSnippet : '',
            java: ['java', 'spring', 'lld'].includes(activeQuestion.topic) ? activeQuestion.codeSnippet : '',
          }
        : {},
      followUps: activeQuestion.followUp ? [activeQuestion.followUp] : [],
      referenceApproach: activeQuestion.modelAnswer || '',
      expectedKeywords: activeQuestion.expectedKeywords || [],
    });
  };

  const totalSolved = allQuestions.filter((q) => progressMap[q.id]?.practiced).length;
  const totalSubTopics = PRACTICE_TOPICS.reduce((acc, t) => acc + t.subTopics.length, 0);

  return (
    <main className="page-shell">
      <header className="hero-block" style={{ maxWidth: 880, marginBottom: 22 }}>
        <div className="hero-kicker">
          Structured Topic Practice · {totalSolved}/{allQuestions.length} Mastered · {totalSubTopics} Sub-Topics
          {aiQuestions.length > 0 ? ` · ${aiQuestions.length} AI Added` : ''}
        </div>
        <h1 className="hero-title">
          Practice every topic, <em>step by step</em>.
        </h1>
        <p className="hero-subtitle">
          Drill <strong>{PRACTICE_QUESTIONS.length}+ curated real-interview questions</strong> across 6 topics
          and <strong>{totalSubTopics} sub-topics</strong> (NeetCode 150, Striver A2Z, HelloInterview, ByteByteGo,
          WorkAt.Tech, Spring Boot &amp; Backend) — or generate <strong>fresh questions with Live AI</strong> for any
          sub-topic &amp; difficulty.
        </p>
      </header>

      {/* Topic Selector Cards */}
      <section className="practice-topics-grid" aria-label="Practice topics">
        {PRACTICE_TOPICS.map((t) => {
          const qs = allQuestions.filter((q) => q.topic === t.id);
          const solved = qs.filter((q) => progressMap[q.id]?.practiced).length;
          const pct = qs.length ? Math.round((solved / qs.length) * 100) : 0;
          const active = t.id === topicId;
          return (
            <button
              key={t.id}
              id={`practice-topic-${t.id}`}
              type="button"
              className={`practice-topic-card ${active ? 'active' : ''}`}
              onClick={() => handleSelectTopic(t.id)}
            >
              <div className="practice-topic-top">
                <strong>{t.label}</strong>
                <span className="practice-topic-ratio">{solved}/{qs.length}</span>
              </div>
              <span className="practice-topic-sub">{t.subTopics.length} sub-topics</span>
              <div className="practice-mini-track">
                <div className="practice-mini-fill" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </section>

      {/* Sub-Topic & Difficulty Filters */}
      <section className="practice-filter-surface">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="spec-label">{activeTopic.label} Sub-Topics ({dynamicSubTopics.length})</span>
          <div className="practice-pill-row">
            <button
              type="button"
              className={`bank-cat-pill ${subTopic === 'all' ? 'active' : ''}`}
              onClick={() => setSubTopic('all')}
            >
              All Sub-Topics <span className="bank-cat-count">{topicQuestions.length}</span>
            </button>
            {dynamicSubTopics.map((st) => {
              const count = topicQuestions.filter((q) => q.subTopic === st).length;
              if (!count) return null;
              return (
                <button
                  key={st}
                  type="button"
                  className={`bank-cat-pill ${subTopic === st ? 'active' : ''}`}
                  onClick={() => setSubTopic(st)}
                >
                  {st} <span className="bank-cat-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="practice-filter-bottom">
          <div className="practice-pill-row">
            <button
              id="practice-diff-all"
              type="button"
              className={`practice-diff-btn ${difficulty === 'all' ? 'active' : ''}`}
              onClick={() => setDifficulty('all')}
            >
              All ({diffCounts.all})
            </button>
            {DIFFICULTY_LEVELS.map((lvl) => (
              <button
                key={lvl}
                id={`practice-diff-${lvl.toLowerCase()}`}
                type="button"
                className={`practice-diff-btn ${difficulty === lvl ? 'active' : ''}`}
                onClick={() => setDifficulty(lvl)}
                disabled={!diffCounts[lvl]}
              >
                {lvl} ({diffCounts[lvl] || 0})
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="bank-search-wrap" style={{ minWidth: 200, padding: '6px 10px' }}>
              <Search size={14} color="var(--ink-tertiary)" />
              <input
                type="text"
                className="bank-search-input"
                style={{ fontSize: 12.5 }}
                placeholder="Search question or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-select bank-select"
              style={{ width: 'auto', minWidth: 118, fontSize: 12.5 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by practice status"
            >
              <option value="all">All Status</option>
              <option value="unsolved">Unsolved</option>
              <option value="solved">Practiced</option>
            </select>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handlePickRandom} disabled={!filteredQuestions.length}>
              <Shuffle size={13} color="var(--accent)" />
              Random
            </button>
          </div>
        </div>

        {/* Live AI Question Generator Bar */}
        <div
          id="practice-ai-gen-bar"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: 1, minWidth: 220 }}>
            <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, margin: 0 }}>
              <Sparkles size={12} color="var(--accent)" />
              AI Generator
            </span>
            <input
              id="practice-custom-subtopic-input"
              type="text"
              className="form-input"
              style={{ flex: 1, minWidth: 190, maxWidth: 320, padding: '6px 10px', fontSize: 12.5 }}
              placeholder={`Custom sub-topic (or uses ${subTopic !== 'all' ? subTopic : activeTopic.label})`}
              value={customSubTopic}
              onChange={(e) => setCustomSubTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleGenerateWithAi();
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
              {difficulty !== 'all' ? difficulty : 'Medium'} · Saved in browser
            </span>
            <button
              id="practice-generate-ai-btn"
              type="button"
              className={`btn btn-sm ${isLiveAi ? 'btn-primary' : 'btn-secondary'}`}
              onClick={handleGenerateWithAi}
              disabled={generatingAi}
            >
              <Sparkles size={13} />
              {generatingAi
                ? 'Generating...'
                : isLiveAi
                ? `Generate ${difficulty !== 'all' ? difficulty : 'Fresh'} Question`
                : 'Generate with AI (Add Key)'}
            </button>
          </div>
        </div>

        {aiGenError && (
          <div className="notice-banner" style={{ fontSize: 12.5, marginTop: 2 }}>
            <span>{aiGenError}</span>
          </div>
        )}
      </section>

      {/* Split Practice Workspace */}
      {filteredQuestions.length === 0 ? (
        <div className="empty-state">
          <h3>No questions match these filters</h3>
          <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
            Try switching difficulty to All, clearing the search bar, or generating a fresh question with AI.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSubTopic('all');
                setDifficulty('all');
                setStatusFilter('all');
                setSearch('');
              }}
            >
              Reset Filters
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleGenerateWithAi}
              disabled={generatingAi}
            >
              <Sparkles size={13} />
              {generatingAi ? 'Generating...' : 'Generate with AI'}
            </button>
          </div>
        </div>
      ) : (
        <section className="practice-split">
          {/* Left: Question List */}
          <div className="practice-list" role="listbox" aria-label="Filtered practice questions">
            {filteredQuestions.map((q) => {
              const isSelected = activeQuestion?.id === q.id;
              const isDone = Boolean(progressMap[q.id]?.practiced);
              return (
                <button
                  key={q.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`practice-list-item ${isSelected ? 'active' : ''}`}
                  onClick={() => selectQuestion(q)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <span className={`tag ${diffToneClass(q.difficulty)}`} style={{ fontSize: 10.5, padding: '2px 7px' }}>
                        {q.difficulty}
                      </span>
                      {q.generatedByAi && (
                        <span className="tag tag-accent" style={{ fontSize: 10, padding: '1px 5px' }}>
                          AI
                        </span>
                      )}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: isDone ? 'var(--verdict-hire)' : 'var(--ink-tertiary)' }}>
                      {isDone ? <CheckCircle2 size={13} /> : <Circle size={12} />}
                      {isDone ? 'Practiced' : q.subTopic}
                    </span>
                  </div>
                  <strong className="practice-item-title">{q.title}</strong>
                  <span className="practice-item-meta">
                    {q.subTopic} · {q.sourcePlatform}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right: Active Question Practice Panel */}
          {activeQuestion && (
            <article id="practice-active-card" className="practice-workspace">
              <div className="practice-ws-head">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  <span className="tag tag-accent">{activeTopic.label}</span>
                  <span className="tag">{activeQuestion.subTopic}</span>
                  <span className={`tag ${diffToneClass(activeQuestion.difficulty)}`}>
                    {activeQuestion.difficulty}
                  </span>
                  {activeQuestion.generatedByAi && (
                    <span className="tag tag-accent">AI Generated</span>
                  )}
                  <span className="source-chip">{activeQuestion.sourcePlatform}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {activeQuestion.generatedByAi && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--verdict-no)' }}
                      onClick={() => handleDeleteAiQuestion(activeQuestion.id)}
                      title="Remove this AI-generated question"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                  {isTtsSupported() && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        if (speaking) {
                          stopSpeaking();
                          setSpeaking(false);
                        } else {
                          speakText(`${activeQuestion.title}. ${activeQuestion.prompt}`, {
                            onStart: () => setSpeaking(true),
                            onEnd: () => setSpeaking(false),
                            onError: () => setSpeaking(false),
                          });
                        }
                      }}
                    >
                      {speaking ? <VolumeX size={13} /> : <Volume2 size={13} color="var(--accent)" />}
                      {speaking ? 'Stop' : 'Listen'}
                    </button>
                  )}
                  <button
                    type="button"
                    className={`btn btn-sm ${progressMap[activeQuestion.id]?.practiced ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => handleTogglePracticed(activeQuestion.id)}
                  >
                    <CheckCircle2 size={13} />
                    {progressMap[activeQuestion.id]?.practiced ? 'Practiced' : 'Mark Practiced'}
                  </button>
                </div>
              </div>

              <h2 style={{ fontSize: 21, lineHeight: 1.3 }}>{activeQuestion.title}</h2>

              {(activeQuestion.askedIn || []).length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
                  <span className="bank-meta-label">Asked in:</span>
                  {activeQuestion.askedIn.map((c) => (
                    <span key={c} className="mini-company-tag">{c}</span>
                  ))}
                </div>
              )}

              <p className="practice-prompt">{renderBoldAndCode(activeQuestion.prompt)}</p>

              {activeQuestion.topic === 'dsa' ? (
                <PracticeDsaWorkbench
                  key={activeQuestion.id}
                  question={activeQuestion}
                  spec={getPracticeDsaSpec(activeQuestion)}
                  answerDraft={answerDraft}
                  onAnswerChange={setAnswerDraft}
                  onCheck={handleCheckAnswer}
                  checking={checking}
                  feedback={feedback}
                  checkError={checkError}
                  isLiveAi={isLiveAi}
                  llmConfig={llmConfig}
                  onOpenSettings={onOpenSettings}
                  onLaunchFullRoom={onOpenInInterviewRoom ? handleLaunchFullRoom : null}
                />
              ) : (
                <>
                  {/* Answer Box */}
                  <div className="field-card">
                    <div className="field-head">
                      <label htmlFor="practice-answer-box">Write Your Answer / Approach (or Paste Code)</label>
                      <VoiceDictationButton
                        onTranscript={(t) => setAnswerDraft((prev) => `${prev}${prev ? ' ' : ''}${t}`)}
                        label="Dictate"
                      />
                    </div>
                    <textarea
                      id="practice-answer-box"
                      className="written-textarea"
                      style={{ minHeight: 150, fontSize: 13.5 }}
                      value={answerDraft}
                      onChange={(e) => setAnswerDraft(e.target.value)}
                      placeholder="Write out the key concepts, trade-offs, time/space complexity, or code snippet as you would explain it to an interviewer..."
                    />
                  </div>

                  {/* Action Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        id="practice-check-btn"
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleCheckAnswer()}
                        disabled={checking || !answerDraft.trim()}
                      >
                        <Sparkles size={13} />
                        {checking ? 'Checking...' : isLiveAi ? 'Check with Live AI' : 'Check Answer'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShowHint((v) => !v)}
                      >
                        <Lightbulb size={13} />
                        {showHint ? 'Hide Hint' : 'Hint'}
                      </button>
                      <button
                        id="practice-model-btn"
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShowModel((v) => !v)}
                      >
                        <BookOpen size={13} />
                        {showModel ? 'Hide Answer' : 'Model Answer'}
                      </button>
                    </div>

                    {onOpenInInterviewRoom && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={handleLaunchFullRoom}>
                        Full Mock Room
                        <ArrowRight size={13} />
                      </button>
                    )}
                  </div>

                  {checkError && (
                    <div className="notice-banner" style={{ fontSize: 12.5 }}>
                      <span>{checkError}</span>
                    </div>
                  )}

                  {/* Hint Box */}
                  {showHint && activeQuestion.hint && (
                    <div className="practice-callout hint">
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Lightbulb size={13} /> Interviewer Hint:
                      </strong>{' '}
                      {renderBoldAndCode(activeQuestion.hint)}
                    </div>
                  )}

                  {/* Feedback Card */}
                  {feedback && (
                    <div
                      id="practice-feedback-card"
                      className={`practice-callout ${feedback.verdict === 'solid' ? 'ok' : feedback.verdict === 'partial' ? 'warn' : 'bad'}`}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong>{feedback.label}</strong>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          {typeof feedback.score === 'number' && (
                            <span className="tag" style={{ fontFamily: 'var(--font-mono)' }}>{feedback.score}/10</span>
                          )}
                          <span className="tag">{feedback.engine || 'rubric'}</span>
                        </div>
                      </div>
                      <p style={{ fontSize: 13, marginTop: 4 }}>{feedback.summary}</p>
                      {(feedback.goodPoints?.length > 0 || feedback.missingPoints?.length > 0) && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                          {(feedback.goodPoints || []).slice(0, 4).map((g, i) => (
                            <span key={`g-${i}`} className="tag tag-accent" style={{ fontSize: 11 }}>{g}</span>
                          ))}
                          {(feedback.missingPoints || []).slice(0, 4).map((m, i) => (
                            <span key={`m-${i}`} className="tag tag-diff-med" style={{ fontSize: 11 }}>{m}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Model Answer & Code Solution */}
                  {showModel && (
                    <div id="practice-model-panel" className="practice-model-box">
                      <span className="spec-label">Interview-Ready Model Answer</span>
                      <p style={{ fontSize: 13.5, lineHeight: 1.65, color: 'var(--ink-primary)' }}>
                        {renderBoldAndCode(activeQuestion.modelAnswer)}
                      </p>
                      {activeQuestion.codeSnippet && (
                        <div style={{ marginTop: 8 }}>
                          <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                            <Code2 size={12} /> Reference Snippet
                          </span>
                          <pre className="prompt-pre" style={{ margin: 0, fontSize: 12 }}>
                            {activeQuestion.codeSnippet}
                          </pre>
                        </div>
                      )}
                      {activeQuestion.followUp && (
                        <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border-subtle)', fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                          <strong>Likely Follow-Up:</strong> {renderBoldAndCode(activeQuestion.followUp)}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </article>
          )}
        </section>
      )}
    </main>
  );
}
