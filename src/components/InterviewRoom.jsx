import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  Lightbulb,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Network,
  Pause,
  Play,
  Save,
  Send,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { LANGUAGES, ROUND_TYPES } from '../data/catalog';
import { QUESTION_BANK, ROUND_BANK_CATEGORIES } from '../data/questionBank';
import { api, formatFriendlyAiError, formatTime } from '../utils/api';
import { getBoilerplateForLanguage, isBoilerplateCode } from '../utils/boilerplate';
import { checkStarStructure } from '../utils/jdAndResume';
import { getTestSuiteLabel, hasRunnableTests, runJsTestsInSandbox } from '../utils/jsTestRunner';
import { getPythonSuiteLabel, hasPythonTests, runPythonTestsInSandbox } from '../utils/pythonTestRunner';
import { isTtsSupported, speakText, stopSpeaking } from '../utils/voiceTts';
import { CodeEditor } from './CodeEditor';
import { HldWhiteboard } from './HldWhiteboard';
import { PrepCheatSheetModal } from './PrepCheatSheetModal';
import { SolutionTab } from './SolutionTab';
import { VoiceDictationButton } from './VoiceDictationButton';

function renderInlineFormatting(line) {
  // Safely split inline `code` and **bold** without dangerouslySetInnerHTML
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <span key={idx}>{part}</span>;
  });
}

function PromptRenderer({ text = '' }) {
  const blocks = [];
  const fenceSplit = text.split(/(```[\s\S]*?```)/g);
  fenceSplit.forEach((chunk, i) => {
    if (chunk.startsWith('```') && chunk.endsWith('```')) {
      const inner = chunk.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
      blocks.push(
        <pre key={`code-${i}`} className="prompt-pre">
          {inner.trim()}
        </pre>
      );
    } else {
      chunk
        .split('\n\n')
        .map((p) => p.trim())
        .filter(Boolean)
        .forEach((para, j) => {
          const lines = para.split('\n');
          const bulletLines = [];
          const textLines = [];
          let flushed = false;
          const flushGroup = (keySuffix) => {
            if (textLines.length > 0) {
              blocks.push(
                <p key={`p-${i}-${j}-${keySuffix}`}>
                  {textLines.map((l, k) => (
                    <span key={k}>
                      {renderInlineFormatting(l)}
                      {k < textLines.length - 1 && <br />}
                    </span>
                  ))}
                </p>
              );
              textLines.length = 0;
            }
            if (bulletLines.length > 0) {
              blocks.push(
                <ul key={`list-${i}-${j}-${keySuffix}`} className="spec-list" style={{ color: 'var(--ink-primary)' }}>
                  {bulletLines.map((l, k) => (
                    <li key={k}>{renderInlineFormatting(l.trim().replace(/^(-|\*|\d+\.)\s+/, ''))}</li>
                  ))}
                </ul>
              );
              bulletLines.length = 0;
            }
            flushed = true;
          };

          lines.forEach((l, idx) => {
            if (/^(-|\*|\d+\.)\s+/.test(l.trim())) {
              if (textLines.length > 0) flushGroup(`t${idx}`);
              bulletLines.push(l);
            } else {
              if (bulletLines.length > 0) flushGroup(`b${idx}`);
              textLines.push(l);
            }
          });
          if (textLines.length > 0 || bulletLines.length > 0 || !flushed) {
            flushGroup('end');
          }
        });
    }
  });
  return <div className="prompt-prose">{blocks}</div>;
}

export function InterviewRoom({
  session,
  roundIndex,
  role,
  domain,
  companyTrack,
  llmConfig,
  onSaveDraft,
  onExit,
  onRoundEvaluated,
  onJumpToRound,
  onSwitchQuestion,
}) {
  const round = session.rounds[roundIndex];
  const roundMeta = ROUND_TYPES[round.type] || ROUND_TYPES.dsa;
  const question = round.question;
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherCat, setSwitcherCat] = useState('same');

  const isCodePrimary = ['dsa', 'practical_coding', 'lld'].includes(round.type);
  const isDesignRound = round.type === 'system_design';

  const switchCandidates = useMemo(() => {
    if (switcherCat === 'all') return QUESTION_BANK;
    if (switcherCat === 'same') {
      const sameType = QUESTION_BANK.filter((q) => q.type === round.type);
      return sameType.length ? sameType : QUESTION_BANK;
    }
    return QUESTION_BANK.filter((q) => q.roundCategory === switcherCat);
  }, [switcherCat, round.type]);

  const [writtenAnswer, setWrittenAnswer] = useState(round.draft?.writtenAnswer ?? '');
  const [code, setCode] = useState(
    round.draft?.code ??
      question?.starterCode?.javascript ??
      question?.starterCode?.python ??
      question?.starterCode?.sql ??
      question?.starterCode?.pseudocode ??
      ''
  );
  const [language, setLanguage] = useState(
    round.draft?.language ||
      (question?.starterCode?.python && !question?.starterCode?.javascript
        ? 'python'
        : question?.starterCode?.sql && !question?.starterCode?.javascript
        ? 'sql'
        : isDesignRound
        ? 'pseudocode'
        : 'javascript')
  );
  const [diagramNotes, setDiagramNotes] = useState(round.draft?.diagramNotes || '');
  const [activeTab, setActiveTab] = useState(isCodePrimary ? 'both' : 'written');
  const [hintsUsed, setHintsUsed] = useState(round.draft?.hintsUsed || 0);
  const [followUpHistory, setFollowUpHistory] = useState(round.followUpHistory || []);
  const [pendingFollowUp, setPendingFollowUp] = useState(null);
  const [followUpReply, setFollowUpReply] = useState('');
  const [interimVoice, setInterimVoice] = useState('');
  const [followUpInterim, setFollowUpInterim] = useState('');

  const [elapsedSeconds, setElapsedSeconds] = useState(round.draft?.elapsedSeconds || 0);
  const [paused, setPaused] = useState(false);
  const [loadingFollowUp, setLoadingFollowUp] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [runningTests, setRunningTests] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [langPromptState, setLangPromptState] = useState(null);
  const [checkingApproach, setCheckingApproach] = useState(false);
  const [approachFeedback, setApproachFeedback] = useState(null);
  const [approachError, setApproachError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [twoWayVoice, setTwoWayVoice] = useState(false);
  const [pyStatus, setPyStatus] = useState('');
  const [showCustomTests, setShowCustomTests] = useState(false);
  const [customArgs, setCustomArgs] = useState('');
  const [customExpected, setCustomExpected] = useState('');
  const [customCases, setCustomCases] = useState([]);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);

  const canRunJsTests = hasRunnableTests(question?.id) && language === 'javascript';
  const canRunPyTests = hasPythonTests(question?.id) && language === 'python';
  const canRunTests = canRunJsTests || canRunPyTests;
  const activeSuiteLabel = canRunPyTests ? getPythonSuiteLabel(question?.id) : getTestSuiteLabel(question?.id);
  const supportsCustomArgs = canRunTests && !/^[A-Z]/.test(activeSuiteLabel);
  const starCheck = useMemo(
    () => (round.type === 'behavioral' ? checkStarStructure(writtenAnswer) : null),
    [round.type, writtenAnswer]
  );

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.classList.toggle('preploop-zen', zenMode);
    return () => document.body.classList.remove('preploop-zen');
  }, [zenMode]);

  const handleToggleSpeak = (textToSpeak) => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    speakText(textToSpeak, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const handleAddCustomCase = () => {
    if (!customArgs.trim() || !customExpected.trim()) return;
    setCustomCases((prev) => [
      ...prev,
      { name: `Custom ${prev.length + 1}`, args: customArgs.trim(), expected: customExpected.trim() },
    ]);
    setCustomArgs('');
    setCustomExpected('');
  };

  const handleLanguageChange = (nextLang) => {
    if (nextLang === language) return;
    setTestResults(null);
    const nextBp = getBoilerplateForLanguage(question, nextLang);
    if (isBoilerplateCode(question, code)) {
      setLanguage(nextLang);
      setCode(nextBp);
      setLangPromptState(null);
    } else {
      const nextLabel = LANGUAGES.find((l) => l.id === nextLang)?.label || nextLang;
      setLanguage(nextLang);
      setLangPromptState({
        targetLang: nextLang,
        message: `Switched to ${nextLabel}. Replace your current code with ${nextLabel} starter boilerplate?`,
      });
    }
  };

  const handleApplyLangBoilerplate = () => {
    const targetLang = langPromptState?.targetLang || language;
    setCode(getBoilerplateForLanguage(question, targetLang));
    setTestResults(null);
    setLangPromptState(null);
  };

  const handleDismissLangPrompt = () => {
    setLangPromptState(null);
  };

  const handleCheckApproach = async () => {
    setCheckingApproach(true);
    setApproachError('');
    try {
      const res = await api.checkApproach({
        role,
        yoe: session.yoe,
        domain,
        round,
        question,
        approach: writtenAnswer,
        llmConfig,
      });
      setApproachFeedback(res);
    } catch (err) {
      console.warn('[check-approach] failed:', err?.message);
      setApproachError(
        formatFriendlyAiError(err, "Couldn't check your approach right now. Please try again.")
      );
    } finally {
      setCheckingApproach(false);
    }
  };

  const handleRunTests = async () => {
    setRunningTests(true);
    setPyStatus('');
    try {
      if (canRunPyTests) {
        const res = await runPythonTestsInSandbox(question?.id, code, customCases, setPyStatus);
        setTestResults(res);
      } else {
        const res = await runJsTestsInSandbox(question?.id, code, 2000, customCases);
        setTestResults(res);
      }
    } finally {
      setRunningTests(false);
      setPyStatus('');
    }
  };

  useEffect(() => {
    if (!canRunTests) return undefined;
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !runningTests) {
        e.preventDefault();
        handleRunTests();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Timer tick
  useEffect(() => {
    if (paused || evaluating) return undefined;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [paused, evaluating]);

  // Autosave draft periodically
  useEffect(() => {
    const id = setTimeout(() => {
      onSaveDraft(roundIndex, {
        writtenAnswer,
        code,
        language,
        diagramNotes,
        hintsUsed,
        elapsedSeconds,
        followUpHistory,
      });
    }, 600);
    return () => clearTimeout(id);
  }, [writtenAnswer, code, language, diagramNotes, hintsUsed, elapsedSeconds, followUpHistory]); // eslint-disable-line react-hooks/exhaustive-deps

  const targetSec = round.durationMin * 60;
  const remainingSec = Math.max(0, targetSec - elapsedSeconds);
  const isUrgent = remainingSec > 0 && remainingSec < 300;
  const wordCount = writtenAnswer.trim() ? writtenAnswer.trim().split(/\s+/).length : 0;
  const codeLineCount = code.trim() ? code.trim().split('\n').length : 0;

  const commitPendingReply = () => {
    if (!pendingFollowUp || !followUpReply.trim()) return followUpHistory;
    const updated = [
      ...followUpHistory,
      {
        question: pendingFollowUp.question,
        focusArea: pendingFollowUp.focusArea,
        answer: followUpReply.trim(),
      },
    ];
    setFollowUpHistory(updated);
    setPendingFollowUp(null);
    setFollowUpReply('');
    setFollowUpInterim('');
    return updated;
  };

  const handleRequestFollowUp = async () => {
    const historyToSend = commitPendingReply();
    setLoadingFollowUp(true);
    setStatusMessage('');
    try {
      const res = await api.followUp({
        role,
        yoe: session.yoe,
        domain,
        companyTrack,
        round,
        question,
        writtenAnswer,
        code,
        language,
        followUpHistory: historyToSend,
        llmConfig,
      });
      setPendingFollowUp(res);
      if (twoWayVoice && res?.question) {
        speakText(res.question, {
          onStart: () => setSpeaking(true),
          onEnd: () => setSpeaking(false),
          onError: () => setSpeaking(false),
        });
      }
      if (res.notice) setStatusMessage(res.notice);
    } catch (err) {
      console.warn('[followup] failed:', err?.message);
      setStatusMessage(
        formatFriendlyAiError(err, "Couldn't generate a follow-up question right now. Please try again.")
      );
    } finally {
      setLoadingFollowUp(false);
    }
  };

  const handleFinishAndJudge = async () => {
    const finalHistory = commitPendingReply();
    setEvaluating(true);
    setStatusMessage('');
    try {
      const evaluation = await api.evaluateRound({
        role,
        yoe: session.yoe,
        domain,
        companyTrack,
        round,
        rubricWeights: roundMeta.rubricWeights,
        question,
        writtenAnswer,
        code,
        language,
        diagramNotes,
        followUpHistory: finalHistory,
        hintsUsed,
        elapsedSeconds,
        testResults:
          testResults && testResults.total > 0
            ? { passed: testResults.passed, total: testResults.total }
            : null,
        llmConfig,
      });
      onRoundEvaluated(roundIndex, {
        draft: { writtenAnswer, code, language, diagramNotes, hintsUsed, elapsedSeconds },
        followUpHistory: finalHistory,
        evaluation: {
          ...evaluation,
          roundNumber: round.roundNumber,
          roundLabel: round.label,
          roundType: round.type,
        },
      });
    } catch (err) {
      console.warn('[evaluate-round] failed:', err?.message);
      setStatusMessage(
        formatFriendlyAiError(err, "Couldn't evaluate this round right now. Please try again.")
      );
    } finally {
      setEvaluating(false);
    }
  };

  const difficultyClass =
    (question?.difficulty || '').toLowerCase().includes('hard')
      ? 'tag-diff-hard'
      : (question?.difficulty || '').toLowerCase().includes('med')
      ? 'tag-diff-med'
      : '';

  return (
    <div className="room-shell">
      {/* Top Room Control Bar */}
      <div className="room-bar">
        <div className="room-stepper" aria-label="Interview rounds progress — click any round to jump">
          {session.rounds.map((r, idx) => (
            <button
              key={r.roundNumber}
              id={`jump-round-btn-${idx + 1}`}
              type="button"
              onClick={() => idx !== roundIndex && onJumpToRound?.(idx)}
              className={`step-pill step-pill-btn ${idx === roundIndex ? 'current' : ''} ${r.evaluation ? 'done' : ''}`}
              title={`Jump to ${r.label} (no need to finish current round)`}
            >
              {r.evaluation && <CheckCircle2 size={12} />}
              R{idx + 1} · {ROUND_TYPES[r.type]?.shortLabel || r.type}
            </button>
          ))}
        </div>

        <div className="room-controls">
          {roundIndex > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onJumpToRound?.(roundIndex - 1)}
              title="Go to previous round without submitting"
            >
              <ArrowLeft size={13} />
              Prev
            </button>
          )}
          {roundIndex < session.rounds.length - 1 && (
            <button
              id="skip-round-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onJumpToRound?.(roundIndex + 1)}
              title="Skip straight to next round without answering"
            >
              Skip Round
              <ArrowRight size={13} />
            </button>
          )}
          <div className={`timer-badge ${isUrgent ? 'urgent' : ''}`} title="Remaining time / elapsed">
            <Clock size={14} />
            <span>{formatTime(elapsedSeconds)}</span>
            <span style={{ color: 'var(--ink-tertiary)', fontWeight: 400 }}>/ {round.durationMin}:00</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setPaused((p) => !p)}
            title={paused ? 'Resume timer' : 'Pause timer'}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button
            id="open-cheat-sheet-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setCheatSheetOpen(true)}
            title="Open DSA / HLD / LLD / Behavioral cheat sheet"
          >
            <BookOpen size={13} />
            Cheat Sheet
          </button>
          <button
            id="toggle-zen-mode-btn"
            type="button"
            className={`btn btn-sm ${zenMode ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setZenMode((z) => !z)}
            title={zenMode ? 'Exit distraction-free focus mode' : 'Enter distraction-free focus mode'}
            aria-label={zenMode ? 'Exit focus mode' : 'Enter focus mode'}
          >
            {zenMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
            <Save size={13} />
            Save &amp; Exit
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="room-split">
        {/* Left Pane: Interview Brief & Follow-up Conversation */}
        <section className="brief-pane" aria-label="Interview question brief">
          <div className="question-meta-row" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span className="tag tag-accent">{round.label}</span>
              <span className={`tag ${difficultyClass}`}>{question?.difficulty || 'Medium'}</span>
              <span className="tag">{question?.recency || '2026 Pattern'}</span>
              {question?.generatedByAi && <span className="tag tag-accent">Live AI Question</span>}
            </div>
            <button
              id="switch-question-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSwitcherCat('same');
                setSwitcherOpen(true);
              }}
              title="Swap to another real reported question without answering this one"
            >
              <Shuffle size={13} />
              Switch Question
            </button>
          </div>

          <h1 className="question-title">{question?.title}</h1>
          <p className="question-company-hint">
            {question?.reportedCompany ? `${question.reportedCompany} Pattern · ` : ''}
            {role.label} ({session.yoe} YoE) · {domain.label}
          </p>

          {/* Asked in Companies + Source Platform Attribution */}
          <div className="source-strip" style={{ borderTop: 'none', paddingTop: 0, marginTop: -8 }}>
            {(question?.askedInCompanies || []).length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 5, width: '100%' }}>
                <span className="bank-meta-label">Asked in:</span>
                {(question.askedInCompanies || []).map((comp) => (
                  <span key={comp} className="mini-company-tag">{comp}</span>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 2 }}>
              {question?.sourceUrl ? (
                <a
                  href={question.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="source-chip"
                >
                  Source: {question.sourcePlatform || 'Community Report'}
                  <ExternalLink size={10} />
                </a>
              ) : question?.sourcePlatform ? (
                <span className="source-chip">Source: {question.sourcePlatform}</span>
              ) : null}
              {(question?.groundingSources || []).slice(0, 3).map((src, i) => (
                src.url !== question.sourceUrl && (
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
                )
              ))}
            </div>
            {question?.sourceNote && (
              <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)', width: '100%' }}>
                {question.sourceNote}
              </span>
            )}
          </div>

          {isTtsSupported() && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', margin: '6px 0 2px' }}>
              <button
                id="read-prompt-tts-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleToggleSpeak(`${question?.title || ''}. ${question?.prompt || ''}`)}
              >
                {speaking ? <VolumeX size={13} /> : <Volume2 size={13} color="var(--accent)" />}
                {speaking ? 'Stop Voice' : 'Read Aloud'}
              </button>
              <button
                id="two-way-voice-toggle-btn"
                type="button"
                className={`btn btn-sm ${twoWayVoice ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setTwoWayVoice((v) => !v)}
                title="Automatically read interviewer follow-ups aloud"
              >
                {twoWayVoice ? 'Two-Way Voice: ON' : 'Two-Way Voice: OFF'}
              </button>
            </div>
          )}

          <PromptRenderer text={question?.prompt || ''} />

          {question?.constraints?.length > 0 && (
            <div className="spec-block">
              <span className="spec-label">Constraints &amp; Expectations</span>
              <ul className="spec-list">
                {question.constraints.map((c, i) => (
                  <li key={i}>{renderInlineFormatting(c)}</li>
                ))}
              </ul>
            </div>
          )}

          {question?.examples?.length > 0 && (
            <div className="spec-block">
              <span className="spec-label">Examples</span>
              {question.examples.map((ex, i) => (
                <div key={i} className="example-box">
                  <div>
                    <strong style={{ color: 'var(--ink-tertiary)' }}>Input:</strong>{' '}
                    <span style={{ whiteSpace: 'pre-wrap' }}>{ex.input}</span>
                  </div>
                  <div className="example-out">
                    <strong>Output:</strong> {ex.output}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Progressive Hints */}
          {question?.hints?.length > 0 && (
            <div className="hint-drawer">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Lightbulb size={13} color="var(--verdict-lean)" />
                  Progressive Hints ({hintsUsed}/{question.hints.length} used)
                </span>
                {hintsUsed < question.hints.length && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setHintsUsed((h) => h + 1)}
                  >
                    Reveal Hint {hintsUsed + 1}
                  </button>
                )}
              </div>
              {question.hints.slice(0, hintsUsed).map((hint, idx) => (
                <div key={idx} className="hint-item">
                  <strong>Hint {idx + 1}:</strong> {hint}
                </div>
              ))}
            </div>
          )}

          {/* Dynamic Follow-Up Conversation Thread */}
          {(followUpHistory.length > 0 || pendingFollowUp) && (
            <div className="followup-thread">
              <span className="spec-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={13} color="var(--accent)" />
                Interviewer Follow-Up Thread
              </span>

              {followUpHistory.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="interviewer-card">
                    <div className="interviewer-card-head">
                      <span>Follow-Up {idx + 1}</span>
                      <span>{item.focusArea || 'Deep-Dive'}</span>
                    </div>
                    <p className="interviewer-q">{item.question}</p>
                  </div>
                  <div className="candidate-reply-bubble">
                    <div className="spec-label" style={{ marginBottom: 4 }}>Your Response</div>
                    {item.answer}
                  </div>
                </div>
              ))}

              {pendingFollowUp && (
                <div className="interviewer-card">
                  <div className="interviewer-card-head">
                    <span>Live Interviewer Probe</span>
                    <span>{pendingFollowUp.focusArea || 'Follow-Up'}</span>
                  </div>
                  <p className="interviewer-q">{pendingFollowUp.question}</p>
                  {pendingFollowUp.rationale && (
                    <p className="interviewer-rationale">{pendingFollowUp.rationale}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Pane: Written + Code + Voice Answer Workspace */}
        <section className="workspace-pane" aria-label="Candidate response workspace">
          <div className="workspace-tabs">
            <div className="tab-group" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'both'}
                className={`tab-btn ${activeTab === 'both' ? 'active' : ''}`}
                onClick={() => setActiveTab('both')}
              >
                Written + Code
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'written'}
                className={`tab-btn ${activeTab === 'written' ? 'active' : ''}`}
                onClick={() => setActiveTab('written')}
              >
                <FileText size={13} />
                Written
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'code'}
                className={`tab-btn ${activeTab === 'code' ? 'active' : ''}`}
                onClick={() => setActiveTab('code')}
              >
                <Code2 size={13} />
                Code
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'diagram'}
                className={`tab-btn ${activeTab === 'diagram' ? 'active' : ''}`}
                onClick={() => setActiveTab('diagram')}
              >
                <Network size={13} />
                Design Notes
              </button>
              <button
                id="tab-solution-btn"
                type="button"
                role="tab"
                aria-selected={activeTab === 'solution'}
                className={`tab-btn tab-btn-solution ${activeTab === 'solution' ? 'active' : ''}`}
                onClick={() => setActiveTab('solution')}
              >
                <BookOpen size={13} />
                Solution
              </button>
            </div>

            <VoiceDictationButton
              label="Voice Dictate Answer"
              onTranscript={(chunk) =>
                setWrittenAnswer((prev) => (prev.trim() ? `${prev.trim()} ${chunk}` : chunk))
              }
              onInterim={setInterimVoice}
            />
          </div>

          {interimVoice && (
            <div className="voice-interim">
              Listening: &ldquo;{interimVoice}&rdquo;
            </div>
          )}

          {/* Written Answer Box */}
          {(activeTab === 'written' || activeTab === 'both') && (
            <div className="field-card">
              <div className="field-head">
                <label htmlFor="written-answer-box">
                  Explain Your Approach, Trade-offs &amp; Complexity
                </label>
                <div className="field-head-actions">
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
                  <button
                    id="check-approach-btn"
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCheckApproach}
                    disabled={checkingApproach || !writtenAnswer.trim()}
                    title="Check if your planned approach, complexity, and edge cases are solid"
                  >
                    {checkingApproach ? (
                      <>
                        <span className="spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: 'var(--ink-primary)' }} />
                        Checking...
                      </>
                    ) : (
                      <>
                        <Sparkles size={12} color="var(--accent)" />
                        Check Approach
                      </>
                    )}
                  </button>
                </div>
              </div>
              <textarea
                id="written-answer-box"
                className="written-textarea"
                style={{ minHeight: activeTab === 'both' ? 165 : 340 }}
                value={writtenAnswer}
                onChange={(e) => setWrittenAnswer(e.target.value)}
                placeholder={
                  round.type === 'behavioral'
                    ? 'Walk through Situation, Task, Action (use "I"), and quantified Result...'
                    : round.type === 'system_design'
                    ? 'State functional/non-functional requirements, QPS & storage math, architecture flow, data model, failure handling, and trade-offs...'
                    : 'Explain your approach, data structures, edge cases, and worst-case time/space complexity. A strong approach alone is enough — full code is optional...'
                }
              />
              {starCheck && (
                <div id="star-checker-bar" className="star-bar">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className="spec-label" style={{ marginRight: 2 }}>STAR:</span>
                    {[
                      { key: 'situation', label: 'Situation' },
                      { key: 'task', label: 'Task' },
                      { key: 'action', label: 'Action' },
                      { key: 'result', label: 'Result' },
                    ].map((p) => (
                      <span
                        key={p.key}
                        className={`tag ${starCheck[p.key] ? 'tag-accent' : ''}`}
                        style={{ opacity: starCheck[p.key] ? 1 : 0.6, fontSize: 11 }}
                      >
                        {starCheck[p.key] ? '✓ ' : '○ '}{p.label}
                      </span>
                    ))}
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>{starCheck.summary}</span>
                </div>
              )}
              {approachError && (
                <div className="notice-banner" style={{ fontSize: 12.5 }}>
                  <span>{approachError}</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setApproachError('')}>
                    Dismiss
                  </button>
                </div>
              )}
              {approachFeedback && (
                <div id="approach-feedback-card" className={`approach-feedback-card ${approachFeedback.verdict || 'partial'}`}>
                  <div className="approach-feedback-head">
                    <span className="approach-feedback-title">
                      {approachFeedback.verdict === 'solid' ? (
                        <CheckCircle2 size={14} />
                      ) : approachFeedback.verdict === 'needs_work' ? (
                        <AlertTriangle size={14} />
                      ) : (
                        <Lightbulb size={14} />
                      )}
                      {approachFeedback.label || 'Approach Feedback'}
                    </span>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {approachFeedback.engine && (
                        <span className="tag" style={{ fontSize: 10.5 }}>{approachFeedback.engine}</span>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '2px 6px', fontSize: 11.5 }}
                        onClick={() => setApproachFeedback(null)}
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                  {approachFeedback.summary && (
                    <p className="approach-summary">{approachFeedback.summary}</p>
                  )}
                  {(approachFeedback.goodPoints?.length > 0 || approachFeedback.missingPoints?.length > 0) && (
                    <div className="approach-cols">
                      {approachFeedback.goodPoints?.length > 0 && (
                        <div className="approach-col">
                          <span className="approach-col-label">What&apos;s Good</span>
                          <ul>
                            {approachFeedback.goodPoints.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {approachFeedback.missingPoints?.length > 0 && (
                        <div className="approach-col">
                          <span className="approach-col-label">Missing / Check Next</span>
                          <ul>
                            {approachFeedback.missingPoints.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                  {approachFeedback.hint && (
                    <div className="approach-hint" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span><strong>Hint:</strong> {approachFeedback.hint}</span>
                      {approachFeedback.verdict === 'solid' && (
                        <button
                          id="submit-approach-now-btn"
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleFinishAndJudge}
                          disabled={evaluating || loadingFollowUp}
                        >
                          Submit Approach &amp; Judge
                          <ArrowRight size={13} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Code Editor */}
          {(activeTab === 'code' || activeTab === 'both') && (
            <div className="field-card">
              <CodeEditor
                value={code}
                onChange={setCode}
                language={language}
                onLanguageChange={handleLanguageChange}
                starterCodeMap={question?.starterCode}
                question={question}
                langPrompt={langPromptState?.message || ''}
                onApplyLangBoilerplate={handleApplyLangBoilerplate}
                onDismissLangPrompt={handleDismissLangPrompt}
                label={isDesignRound ? 'API / Pseudocode' : 'Solution Code'}
              />

              {canRunTests && (
                <div className="test-bar">
                  <div className="test-bar-info">
                    <span className="test-bar-label">
                      {canRunPyTests ? 'Python (Pyodide) Sandbox' : 'Browser JS Sandbox'} · <code>{activeSuiteLabel}</code>
                    </span>
                    <span className="test-bar-sub">
                      {pyStatus || (canRunPyTests ? 'Lazy-loads WebAssembly on first run — no API key needed' : 'Runs locally — no API key required')}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {supportsCustomArgs && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setShowCustomTests((v) => !v)}
                      >
                        + Test Case{customCases.length ? ` (${customCases.length})` : ''}
                      </button>
                    )}
                    <button
                      id="run-js-tests-btn"
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleRunTests}
                      disabled={runningTests}
                    >
                      {runningTests ? (
                        <>
                          <span className="spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: 'var(--ink-primary)' }} />
                          Running...
                        </>
                      ) : (
                        <>
                          <Play size={12} />
                          {canRunPyTests ? 'Run Python Tests' : 'Run Tests'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {showCustomTests && supportsCustomArgs && (
                <div className="custom-test-box">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      className="form-input"
                      style={{ flex: '1 1 180px', padding: '5px 8px', fontSize: 12, fontFamily: 'var(--font-mono)' }}
                      placeholder="Args e.g. [2,7,11], 9"
                      value={customArgs}
                      onChange={(e) => setCustomArgs(e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-input"
                      style={{ flex: '0 1 150px', padding: '5px 8px', fontSize: 12, fontFamily: 'var(--font-mono)' }}
                      placeholder="Expected JSON e.g. [0,1]"
                      value={customExpected}
                      onChange={(e) => setCustomExpected(e.target.value)}
                    />
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleAddCustomCase}>
                      Add
                    </button>
                  </div>
                  {customCases.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      {customCases.map((cc, idx) => (
                        <span key={idx} className="tag" style={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}>
                          {cc.args} → {cc.expected}{' '}
                          <button
                            type="button"
                            onClick={() => setCustomCases((prev) => prev.filter((_, i) => i !== idx))}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 4, color: 'var(--ink-tertiary)' }}
                            aria-label="Remove custom test"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {testResults && canRunTests && (
                <div className={`test-results-panel ${testResults.error ? 'err' : testResults.passed === testResults.total ? 'all-pass' : 'partial'}`}>
                  {testResults.error ? (
                    <div className="test-error-msg">{testResults.error}</div>
                  ) : (
                    <>
                      <div className="test-summary-row">
                        <strong>
                          {testResults.passed}/{testResults.total} Test Cases Passed
                        </strong>
                        {typeof testResults.elapsedMs === 'number' && (
                          <span className="test-elapsed">{testResults.elapsedMs} ms</span>
                        )}
                      </div>
                      <div className="test-cases-list">
                        {testResults.cases.map((tc, i) => (
                          <div key={i} className={`test-case-row ${tc.pass ? 'pass' : 'fail'}`}>
                            <div className="test-case-head">
                              <span className="test-badge">{tc.pass ? 'PASS' : 'FAIL'}</span>
                              <span className="test-case-name">{tc.name}</span>
                              <span className="test-case-input">{tc.input}</span>
                            </div>
                            {!tc.pass && (
                              <div className="test-case-diff">
                                <span>Expected: <code>{JSON.stringify(tc.expected)}</code></span>
                                <span>Actual: <code>{JSON.stringify(tc.actual)}</code></span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Architecture / Diagram Whiteboard + Scratchpad */}
          {activeTab === 'diagram' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <HldWhiteboard
                syncedCount={diagramNotes.includes('```mermaid') ? 1 : 0}
                onSyncToNotes={(serialized) => {
                  setDiagramNotes((prev) =>
                    prev.trim()
                      ? `${prev.replace(/## Architecture Diagram[\s\S]*$/m, '').trim()}\n\n${serialized}`
                      : serialized
                  );
                }}
              />
              <div className="field-card">
                <div className="field-head">
                  <label htmlFor="diagram-scratchpad">
                    Graded Architecture Notes / Schema / Mermaid Diagram
                  </label>
                </div>
                <textarea
                  id="diagram-scratchpad"
                  className="written-textarea"
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, minHeight: 200 }}
                  value={diagramNotes}
                  onChange={(e) => setDiagramNotes(e.target.value)}
                  placeholder={`Client -> CDN/LB -> API Gateway -> Core Service -> [Primary DB + Redis Cache]\n                                       |\n                                       v\n                                Kafka Event Bus -> Async Workers -> DLQ`}
                />
              </div>
            </div>
          )}

          {/* Complete Reference Solution Tab */}
          {activeTab === 'solution' && (
            <SolutionTab
              question={question}
              preferredLanguage={language}
              role={role}
              domain={domain}
              llmConfig={llmConfig}
              onLoadIntoEditor={(solCode, solLang) => {
                setCode(solCode);
                if (solLang) setLanguage(solLang);
                setLangPromptState(null);
                setTestResults(null);
                setActiveTab(isCodePrimary ? 'both' : 'code');
                requestAnimationFrame(() => {
                  document.getElementById('interview-code-editor')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                });
              }}
            />
          )}

          {/* Active Follow-Up Response Input */}
          {pendingFollowUp && (
            <div className="followup-input-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>
                  Reply to Interviewer Follow-Up
                </span>
                <VoiceDictationButton
                  label="Dictate Reply"
                  onTranscript={(chunk) =>
                    setFollowUpReply((prev) => (prev.trim() ? `${prev.trim()} ${chunk}` : chunk))
                  }
                  onInterim={setFollowUpInterim}
                />
              </div>
              {followUpInterim && <div className="voice-interim">Listening: &ldquo;{followUpInterim}&rdquo;</div>}
              <textarea
                id="followup-reply-box"
                className="written-textarea"
                style={{ minHeight: 100, background: '#fff' }}
                value={followUpReply}
                onChange={(e) => setFollowUpReply(e.target.value)}
                placeholder="Address the interviewer's probe directly with specifics, edge cases, or concrete trade-offs..."
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    commitPendingReply();
                  }}
                  disabled={!followUpReply.trim()}
                >
                  <Send size={13} />
                  Add Reply
                </button>
              </div>
            </div>
          )}

          {statusMessage && (
            <div className="notice-banner">
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Bottom Action Bar */}
          <div className="workspace-actions">
            <span className="autosave-note">
              Draft autosaved · {wordCount} {wordCount === 1 ? 'word' : 'words'}
              {(activeTab === 'code' || activeTab === 'both' || isCodePrimary) ? ` · ${codeLineCount} lines` : ''}
            </span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                id="ask-followup-btn"
                type="button"
                className="btn btn-secondary"
                onClick={handleRequestFollowUp}
                disabled={loadingFollowUp || evaluating || (!writtenAnswer.trim() && !code.trim())}
              >
                {loadingFollowUp ? (
                  <>
                    <span className="spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: 'var(--ink-primary)' }} />
                    Reviewing...
                  </>
                ) : (
                  <>
                    <MessageSquarePlus size={15} />
                    {pendingFollowUp || followUpHistory.length > 0 ? 'Next Follow-Up' : 'Get Follow-Up Probe'}
                  </>
                )}
              </button>
              <button
                id="finish-round-btn"
                type="button"
                className="btn btn-primary"
                onClick={handleFinishAndJudge}
                disabled={evaluating || loadingFollowUp}
              >
                {evaluating ? (
                  <>
                    <span className="spinner" />
                    Judging Round...
                  </>
                ) : (
                  <>
                    Finish Round &amp; Judge
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </div>
      {switcherOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setSwitcherOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="switcher-modal-title"
        >
          <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <h2 id="switcher-modal-title" style={{ fontSize: 19 }}>
                  Switch Question (No Answer Required)
                </h2>
                <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                  Pick any real reported question across 12 platforms (LeetCode Discuss, GFG, AmbitionBox, TeamBlind, Reddit, WorkAt.Tech, HelloInterview &amp; more) to swap straight into this round.
                </p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSwitcherOpen(false)} aria-label="Close switcher">
                <X size={18} />
              </button>
            </div>

            <div className="bank-cat-row" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`company-chip ${switcherCat === 'same' ? 'selected' : ''}`}
                onClick={() => setSwitcherCat('same')}
              >
                This Round Type
              </button>
              {ROUND_BANK_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`company-chip ${switcherCat === c.id ? 'selected' : ''}`}
                  onClick={() => setSwitcherCat(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="switcher-list">
              {switchCandidates.map((cand) => {
                const isCurrent = cand.id === question?.id;
                return (
                  <button
                    key={cand.id}
                    type="button"
                    className={`switcher-item ${isCurrent ? 'active' : ''}`}
                    onClick={() => {
                      onSwitchQuestion?.(roundIndex, cand);
                      setSwitcherOpen(false);
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14 }}>{cand.title}</strong>
                      <span className="tag">{cand.difficulty}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                      {(cand.askedInCompanies || []).slice(0, 4).map((c) => (
                        <span key={c} className="mini-company-tag">{c}</span>
                      ))}
                      <span className="source-chip">{cand.sourcePlatform}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <PrepCheatSheetModal
        open={cheatSheetOpen}
        onClose={() => setCheatSheetOpen(false)}
        roundType={round.type}
      />
    </div>
  );
}
