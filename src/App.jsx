import { BarChart3, BookOpen, GraduationCap, History, LayoutGrid, Lightbulb, SlidersHorizontal } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthButton } from './components/AuthButton';
import { InterviewRoom } from './components/InterviewRoom';
import { RoundEvaluation } from './components/RoundEvaluation';
import { SetupView } from './components/SetupView';
import { SignInGate } from './components/SignInGate';
import { getDomainById, getRoleById, getTrackById, ROUND_TYPES } from './data/catalog';
import { QUESTION_BANK, selectQuestionForRound } from './data/questionBank';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import { api, formatFriendlyAiError, LLM_CONFIG_KEY, loadLlmConfig, saveLlmConfig } from './utils/api';
import { detectProviderFromKey } from './utils/browserLlm';
import { buildResumeBehavioralQuestion } from './utils/jdAndResume';
import {
  deleteUserSession,
  saveUserProfile,
  saveUserSession,
  subscribeUserProfile,
  subscribeUserSessions,
} from './utils/cloudStore';
import {
  loadStudyState,
  markStudyItemReviewed,
  recordPracticeDay,
  recordQuestionOutcome,
  removeStudyItem,
  toggleBookmark,
} from './utils/studyQueue';

const ExplainView = lazy(() => import('./components/ExplainView').then((m) => ({ default: m.ExplainView })));
const FinalScorecard = lazy(() => import('./components/FinalScorecard').then((m) => ({ default: m.FinalScorecard })));
const HistoryView = lazy(() => import('./components/HistoryView').then((m) => ({ default: m.HistoryView })));
const PracticeView = lazy(() => import('./components/PracticeView').then((m) => ({ default: m.PracticeView })));
const ProgressView = lazy(() => import('./components/ProgressView').then((m) => ({ default: m.ProgressView })));
const RoundBankView = lazy(() => import('./components/RoundBankView').then((m) => ({ default: m.RoundBankView })));
const SettingsModal = lazy(() => import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })));

function computeIsLiveAi(llmConfig, serverHealth) {
  if (!llmConfig || llmConfig.provider === 'demo') return false;
  if (llmConfig.apiKey?.trim()) return true;
  if (llmConfig.provider === 'auto') {
    return Boolean(serverHealth?.liveEnvAvailable);
  }
  return Boolean(serverHealth?.envProviders?.[llmConfig.provider]);
}

function getEngineLabel(llmConfig, serverHealth) {
  if (!computeIsLiveAi(llmConfig, serverHealth)) return 'Rubric Fallback';
  const map = {
    gemini: 'Gemini',
    groq: 'Groq',
    openrouter: 'OpenRouter',
    openai: 'OpenAI',
    anthropic: 'Claude',
  };
  if (llmConfig.provider === 'auto') {
    const detected = detectProviderFromKey(llmConfig.apiKey);
    if (detected) return `Live AI · ${map[detected] || 'Active'}`;
    if (serverHealth?.envProviders?.gemini) return 'Live AI · Gemini';
    if (serverHealth?.envProviders?.groq) return 'Live AI · Groq';
    if (serverHealth?.envProviders?.openrouter) return 'Live AI · OpenRouter';
    if (serverHealth?.envProviders?.openai) return 'Live AI · OpenAI';
    if (serverHealth?.envProviders?.anthropic) return 'Live AI · Claude';
  }
  return `Live AI · ${map[llmConfig.provider] || 'Active'}`;
}

export default function App() {
  const [view, setView] = useState('setup');
  const [setupConfig, setSetupConfig] = useState({
    roleId: 'sde2',
    yoe: 3,
    domainId: 'backend',
    companyTrackId: 'indian_product',
    companyName: '',
    selectedRoundNumbers: [],
  });
  const [aiBlueprint, setAiBlueprint] = useState(null);
  const [fetchingLoop, setFetchingLoop] = useState(false);
  const [loopError, setLoopError] = useState('');
  const [llmConfig, setLlmConfig] = useState(() => loadLlmConfig());
  const [serverHealth, setServerHealth] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authFallbackUrl, setAuthFallbackUrl] = useState('');
  const [syncStatus, setSyncStatus] = useState('idle');

  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [starting, setStarting] = useState(false);
  const [generatingFinal, setGeneratingFinal] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [bankAiError, setBankAiError] = useState('');
  const [studyState, setStudyState] = useState(() => loadStudyState());
  const [resumeContext, setResumeContext] = useState(null);

  const handleToggleBookmark = useCallback((questionId) => {
    setStudyState((prev) => toggleBookmark(prev, questionId));
  }, []);

  const handleMarkReviewed = useCallback((questionId) => {
    setStudyState((prev) => markStudyItemReviewed(prev, questionId));
  }, []);

  const handleRemoveStudyItem = useCallback((questionId) => {
    setStudyState((prev) => removeStudyItem(prev, questionId));
  }, []);

  const draftSyncTimerRef = useRef(null);
  const profileSyncTimerRef = useRef(null);
  const unsubSessionsRef = useRef(null);
  const unsubProfileRef = useRef(null);
  const hydratedProfileUidRef = useRef('');
  const userRef = useRef(null);

  const detachCloudListeners = useCallback(() => {
    if (unsubSessionsRef.current) {
      unsubSessionsRef.current();
      unsubSessionsRef.current = null;
    }
    if (unsubProfileRef.current) {
      unsubProfileRef.current();
      unsubProfileRef.current = null;
    }
  }, []);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    api.health().then(setServerHealth).catch(() => {});
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === LLM_CONFIG_KEY || e.key === null) {
        setLlmConfig(loadLlmConfig());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Auth lifecycle & strictly gated real-time cloud listeners
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      detachCloudListeners();
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        hydratedProfileUidRef.current = '';
        setSessions([]);
        setSyncStatus('idle');
        return;
      }

      setSyncStatus('syncing');
      unsubSessionsRef.current = subscribeUserSessions(
        nextUser.uid,
        (items) => {
          setSessions(items);
          setSyncStatus('synced');
        },
        () => {
          setSyncStatus('error');
          setGlobalError('Could not sync your saved interviews right now. Please refresh or sign in again.');
        }
      );

      unsubProfileRef.current = subscribeUserProfile(
        nextUser.uid,
        (profile) => {
          if (profile && hydratedProfileUidRef.current !== nextUser.uid) {
            hydratedProfileUidRef.current = nextUser.uid;
            setSetupConfig((prev) => ({
              ...prev,
              roleId: profile.targetRoleId || prev.roleId,
              domainId: profile.targetDomainId || prev.domainId,
              companyTrackId: profile.targetCompanyTrackId || prev.companyTrackId,
              companyName: profile.targetCompanyName ?? prev.companyName,
              yoe: Number.isFinite(Number(profile.targetYoe)) ? Number(profile.targetYoe) : prev.yoe,
            }));
          } else if (!profile) {
            hydratedProfileUidRef.current = nextUser.uid;
          }
        },
        () => {
          // Non-fatal; user can still use app and save sessions
        }
      );
    });

    return () => {
      unsubAuth();
      detachCloudListeners();
      if (draftSyncTimerRef.current) clearTimeout(draftSyncTimerRef.current);
      if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    };
  }, [detachCloudListeners]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [view, roundIndex]);

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setAuthError('');
    setAuthFallbackUrl('');
    const res = await signInWithGoogle();
    setSigningIn(false);
    if (res.error) setAuthError(res.error);
    if (res.fallbackUrl) setAuthFallbackUrl(res.fallbackUrl);
  }, []);

  const handleSignOut = useCallback(async () => {
    if (draftSyncTimerRef.current) clearTimeout(draftSyncTimerRef.current);
    if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    detachCloudListeners();
    await signOutUser();
    setSessions([]);
    setActiveSession(null);
    setSettingsOpen(false);
    setView('setup');
  }, [detachCloudListeners]);

  const handleSetupChange = useCallback((next) => {
    setLoopError('');
    setSetupConfig(next);
    const currentUser = userRef.current;
    if (!currentUser) return;
    if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    profileSyncTimerRef.current = setTimeout(() => {
      saveUserProfile(currentUser.uid, currentUser, next).catch(() => {});
    }, 900);
  }, []);

  const isLiveAi = useMemo(() => computeIsLiveAi(llmConfig, serverHealth), [llmConfig, serverHealth]);
  const engineLabel = useMemo(() => getEngineLabel(llmConfig, serverHealth), [llmConfig, serverHealth]);

  const handleSaveLlmConfig = (next) => {
    setLlmConfig(next);
    saveLlmConfig(next);
  };

  const handleFetchCompanyLoop = async () => {
    if (!setupConfig.companyName?.trim()) return;
    if (!isLiveAi) {
      setLoopError('Connect a free Gemini, Groq, OpenRouter, OpenAI, or Claude API key in AI Settings to research custom company loops live (pre-loaded companies like Amazon, Google, Flipkart, Stripe, Microsoft, Razorpay, and Zomato work immediately!).');
      setSettingsOpen(true);
      return;
    }
    setFetchingLoop(true);
    setLoopError('');
    try {
      const role = getRoleById(setupConfig.roleId);
      const domain = getDomainById(setupConfig.domainId);
      const companyTrack = getTrackById(setupConfig.companyTrackId);
      const res = await api.generateLoop({
        role,
        yoe: setupConfig.yoe,
        domain,
        companyTrack,
        companyName: setupConfig.companyName.trim(),
        llmConfig,
      });
      if (res?.blueprint) {
        setAiBlueprint(res.blueprint);
        setSetupConfig((prev) => ({ ...prev, selectedRoundNumbers: [] }));
      }
    } catch (err) {
      console.warn('[generate-loop] fallback:', err?.message);
      setLoopError(
        formatFriendlyAiError(
          err,
          "Couldn't fetch a custom AI loop right now — using the closest reported blueprint instead."
        )
      );
    } finally {
      setFetchingLoop(false);
    }
  };

  const persistSession = useCallback(async (session) => {
    const stamped = {
      ...session,
      createdAt: session.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setActiveSession(stamped);

    const currentUser = userRef.current;
    if (!currentUser) {
      // Unauthenticated practice stays strictly in-memory for the active tab (never writes guest IDs)
      return stamped;
    }

    setSyncStatus('syncing');
    try {
      const saved = await saveUserSession(currentUser.uid, stamped);
      setSyncStatus('synced');
      return saved;
    } catch {
      setSyncStatus('error');
      setGlobalError('Could not save this session to your account right now.');
      return stamped;
    }
  }, []);

  const buildQuestion = async ({ role, domain, companyTrack, companyName, round, usedIds, usedTitles }) => {
    if (isLiveAi && llmConfig.generateFreshQuestions) {
      try {
        const res = await api.generateQuestion({
          role,
          yoe: setupConfig.yoe,
          domain,
          companyTrack,
          companyName,
          round,
          usedTitles,
          llmConfig,
        });
        if (res?.question) return res.question;
      } catch (err) {
        console.warn('[generate-question] fell back to curated bank:', err?.message);
        setGlobalError("Couldn't generate a fresh AI question right now — loaded a curated real-reported question instead.");
      }
    }
    return selectQuestionForRound({
      roundType: round.type,
      roleId: role.id,
      domainId: domain.id,
      companyTrackId: companyTrack.id,
      companyName,
      usedIds,
    });
  };

  const handleStartLoop = async (selectedRounds, blueprint) => {
    setStarting(true);
    setGlobalError('');
    try {
      const role = getRoleById(setupConfig.roleId);
      const domain = getDomainById(setupConfig.domainId);
      const companyTrack = getTrackById(setupConfig.companyTrackId);
      const companyName = setupConfig.companyName?.trim() || blueprint?.company || '';

      const usedIds = [];
      const usedTitles = [];
      const rounds = [];

      for (let i = 0; i < selectedRounds.length; i += 1) {
        const r = selectedRounds[i];
        const hasResume = Boolean(resumeContext?.resumeText && resumeContext.resumeText.trim().length >= 80);
        const question =
          r.type === 'behavioral' && hasResume
            ? buildResumeBehavioralQuestion({
                highlights: resumeContext.highlights,
                role,
                jdMatch: resumeContext.jdMatch,
              })
            : i === 0
            ? await buildQuestion({ role, domain, companyTrack, companyName, round: r, usedIds, usedTitles })
            : selectQuestionForRound({
                roundType: r.type,
                roleId: role.id,
                domainId: domain.id,
                companyTrackId: companyTrack.id,
                companyName,
                usedIds,
              });
        usedIds.push(question.id);
        usedTitles.push(question.title);
        rounds.push({
          ...r,
          question,
          draft: null,
          followUpHistory: [],
          previousAttempts: [],
          evaluation: null,
        });
      }

      const newSession = {
        id: `loop-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        roleId: role.id,
        roleLabel: role.label,
        yoe: setupConfig.yoe,
        domainId: domain.id,
        domainLabel: domain.label,
        companyTrackId: companyTrack.id,
        companyTrackLabel: companyName ? `${companyName} (${companyTrack.shortLabel})` : companyTrack.label,
        companyName,
        rounds,
        finalReport: null,
      };

      await persistSession(newSession);
      setRoundIndex(0);
      setView('interview');
    } catch (err) {
      console.error('[start-loop] failed:', err);
      setGlobalError('Could not start the interview loop right now. Please try again or pick a different round.');
    } finally {
      setStarting(false);
    }
  };

  const handleSaveDraft = useCallback(
    (idx, draftPayload) => {
      setActiveSession((prev) => {
        if (!prev) return prev;
        const nextRounds = prev.rounds.map((r, i) =>
          i === idx
            ? {
                ...r,
                draft: {
                  writtenAnswer: draftPayload.writtenAnswer,
                  code: draftPayload.code,
                  language: draftPayload.language,
                  diagramNotes: draftPayload.diagramNotes,
                  hintsUsed: draftPayload.hintsUsed,
                  elapsedSeconds: draftPayload.elapsedSeconds,
                },
                followUpHistory: draftPayload.followUpHistory || r.followUpHistory,
              }
            : r
        );
        const updated = {
          ...prev,
          rounds: nextRounds,
          createdAt: prev.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const currentUser = userRef.current;
        if (currentUser) {
          if (draftSyncTimerRef.current) clearTimeout(draftSyncTimerRef.current);
          draftSyncTimerRef.current = setTimeout(() => {
            saveUserSession(currentUser.uid, updated).catch(() => {});
          }, 1200);
        }
        return updated;
      });
    },
    []
  );

  const handleRoundEvaluated = async (idx, { draft, followUpHistory, evaluation }) => {
    if (!activeSession) return;
    const prevRound = activeSession.rounds[idx];
    if (prevRound?.question) {
      setStudyState((prev) =>
        recordQuestionOutcome(prev, {
          question: prevRound.question,
          score: Number(evaluation?.overallScore ?? 0),
        })
      );
    }
    const nextRounds = activeSession.rounds.map((r, i) => {
      if (i !== idx) return r;
      const previousAttempts = Array.isArray(r.previousAttempts) ? [...r.previousAttempts] : [];
      if (r.evaluation) {
        previousAttempts.push({
          overallScore: Number(r.evaluation.overallScore ?? 0),
          verdict: r.evaluation.verdict || '',
          code: r.draft?.code || '',
          writtenAnswer: r.draft?.writtenAnswer || '',
          language: r.draft?.language || 'javascript',
          evaluatedAt: new Date().toISOString(),
        });
      }
      return { ...r, draft, followUpHistory, previousAttempts: previousAttempts.slice(-5), evaluation };
    });
    const updated = { ...activeSession, rounds: nextRounds, finalReport: null };
    await persistSession(updated);
    setRoundIndex(idx);
    setView('round-eval');
  };

  const handleNextAfterEval = async () => {
    if (!activeSession) return;
    const isLast = roundIndex >= activeSession.rounds.length - 1;
    if (!isLast) {
      const nextIdx = roundIndex + 1;
      const nextRound = activeSession.rounds[nextIdx];
      // If fresh AI questions are enabled and next round isn't generated yet, generate now
      if (isLiveAi && llmConfig.generateFreshQuestions && !nextRound.question?.generatedByAi) {
        setGeneratingFinal(true);
        try {
          const role = getRoleById(activeSession.roleId);
          const domain = getDomainById(activeSession.domainId);
          const companyTrack = getTrackById(activeSession.companyTrackId);
          const q = await buildQuestion({
            role,
            domain,
            companyTrack,
            companyName: activeSession.companyName || '',
            round: nextRound,
            usedIds: activeSession.rounds.map((r) => r.question?.id).filter(Boolean),
            usedTitles: activeSession.rounds.map((r) => r.question?.title).filter(Boolean),
          });
          const updatedRounds = activeSession.rounds.map((r, i) => (i === nextIdx ? { ...r, question: q } : r));
          await persistSession({ ...activeSession, rounds: updatedRounds });
        } finally {
          setGeneratingFinal(false);
        }
      }
      setRoundIndex(nextIdx);
      setView('interview');
      return;
    }

    // Generate Final Hiring Committee Scorecard
    setGeneratingFinal(true);
    try {
      const roundEvaluations = activeSession.rounds.map((r) => r.evaluation).filter(Boolean);
      const report = await api.evaluateFinal({
        session: activeSession,
        roundEvaluations,
        llmConfig,
      });
      await persistSession({ ...activeSession, finalReport: report });
      setView('final');
    } finally {
      setGeneratingFinal(false);
    }
  };

  const handleResumeSession = (session) => {
    setActiveSession(session);
    const firstPending = session.rounds.findIndex((r) => !r.evaluation);
    setRoundIndex(firstPending >= 0 ? firstPending : 0);
    setView('interview');
  };

  const handleViewReport = (session) => {
    setActiveSession(session);
    setView('final');
  };

  const handleDeleteSession = async (id) => {
    if (activeSession?.id === id && draftSyncTimerRef.current) {
      clearTimeout(draftSyncTimerRef.current);
      draftSyncTimerRef.current = null;
    }
    const currentUser = userRef.current;
    if (currentUser) {
      try {
        await deleteUserSession(id);
      } catch {
        setGlobalError('Could not delete this session right now.');
        return;
      }
    }
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSession?.id === id) {
      setActiveSession(null);
      setView('history');
    }
  };

  const handleRetryWeakest = async (idx) => {
    if (!activeSession) return;
    const nextRounds = activeSession.rounds.map((r, i) =>
      i === idx ? { ...r, evaluation: null, followUpHistory: [] } : r
    );
    await persistSession({ ...activeSession, rounds: nextRounds, finalReport: null });
    setRoundIndex(idx);
    setView('interview');
  };

  const handlePracticeQuestion = async (question) => {
    const role = getRoleById(setupConfig.roleId);
    const domain = getDomainById(setupConfig.domainId);
    const companyTrack = getTrackById(setupConfig.companyTrackId);
    const typeKey = ROUND_TYPES[question.type] ? question.type : 'dsa';
    const meta = ROUND_TYPES[typeKey];
    const primaryCompany = question.reportedCompany || question.askedInCompanies?.[0] || '';

    const session = {
      id: `practice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      roleId: role.id,
      roleLabel: role.label,
      yoe: setupConfig.yoe,
      domainId: domain.id,
      domainLabel: domain.label,
      companyTrackId: companyTrack.id,
      companyTrackLabel: primaryCompany ? `${primaryCompany} · Single Round` : `${meta.shortLabel} Practice`,
      companyName: primaryCompany,
      rounds: [
        {
          roundNumber: 1,
          type: typeKey,
          label: `${question.roundCategory === 'machine_coding' ? 'Machine Coding' : meta.label}`,
          durationMin: meta.durationMin,
          question,
          draft: null,
          followUpHistory: [],
          evaluation: null,
        },
      ],
      finalReport: null,
    };

    await persistSession(session);
    setRoundIndex(0);
    setView('interview');
  };

  const handleGenerateSingleAi = async (roundCategory, companyName) => {
    const companyLower = (companyName || '').trim().toLowerCase();
    const sessionQuestionIds = new Set(
      sessions.flatMap((s) => (s.rounds || []).map((r) => r.question?.id)).filter(Boolean)
    );
    if (activeSession) {
      (activeSession.rounds || []).forEach((r) => {
        if (r.question?.id) sessionQuestionIds.add(r.question.id);
      });
    }

    const pickUnseenCurated = () => {
      let pool = QUESTION_BANK.filter((q) => {
        if (roundCategory && roundCategory !== 'all' && q.roundCategory !== roundCategory) return false;
        if (companyLower && !(q.askedInCompanies || []).some((c) => c.toLowerCase().includes(companyLower))) return false;
        return true;
      });
      if (pool.length === 0 && roundCategory && roundCategory !== 'all') {
        pool = QUESTION_BANK.filter((q) => q.roundCategory === roundCategory);
      }
      if (pool.length === 0) pool = QUESTION_BANK;
      const unseen = pool.filter((q) => !sessionQuestionIds.has(q.id));
      const candidates = unseen.length > 0 ? unseen : pool;
      return candidates[Math.floor(Math.random() * candidates.length)];
    };

    if (!isLiveAi) {
      const picked = pickUnseenCurated();
      if (picked) {
        await handlePracticeQuestion(picked);
      }
      return;
    }

    setStarting(true);
    setGlobalError('');
    setBankAiError('');
    try {
      const role = getRoleById(setupConfig.roleId);
      const domain = getDomainById(setupConfig.domainId);
      const companyTrack = getTrackById(setupConfig.companyTrackId);
      const typeKey = roundCategory === 'machine_coding' ? 'lld' : ROUND_TYPES[roundCategory] ? roundCategory : 'dsa';
      const meta = ROUND_TYPES[typeKey];

      const bankTitles = QUESTION_BANK
        .filter((q) => q.roundCategory === roundCategory || q.type === typeKey)
        .map((q) => q.title);
      const sessionTitles = sessions
        .flatMap((s) => (s.rounds || []).map((r) => r.question?.title))
        .filter(Boolean);
      const usedTitles = Array.from(new Set([...bankTitles, ...sessionTitles])).slice(0, 25);

      const res = await api.generateQuestion({
        role,
        yoe: setupConfig.yoe,
        domain,
        companyTrack,
        companyName,
        round: {
          roundNumber: 1,
          type: typeKey,
          label: roundCategory === 'machine_coding' ? 'Machine Coding' : meta.label,
          durationMin: meta.durationMin,
        },
        usedTitles,
        llmConfig,
      });
      if (res?.question?.title) {
        await handlePracticeQuestion({ ...res.question, roundCategory });
      } else {
        setBankAiError('AI returned an incomplete question response — loading an unseen curated question instead.');
        const picked = pickUnseenCurated();
        if (picked) await handlePracticeQuestion(picked);
      }
    } catch (err) {
      console.warn('[bank-ai-pull] failed:', err?.message);
      setBankAiError(
        formatFriendlyAiError(
          err,
          "Couldn't pull a fresh AI question right now. Please try again in a moment."
        )
      );
    } finally {
      setStarting(false);
    }
  };

  const handleJumpToRound = (targetIdx) => {
    if (!activeSession || targetIdx < 0 || targetIdx >= activeSession.rounds.length) return;
    setRoundIndex(targetIdx);
  };

  const handleSwitchQuestion = async (idx, nextQuestion) => {
    if (!activeSession) return;
    const typeKey = ROUND_TYPES[nextQuestion.type] ? nextQuestion.type : activeSession.rounds[idx].type;
    const meta = ROUND_TYPES[typeKey];
    const nextRounds = activeSession.rounds.map((r, i) =>
      i === idx
        ? {
            ...r,
            type: typeKey,
            label: nextQuestion.roundCategory === 'machine_coding'
              ? `Round ${idx + 1} · Machine Coding`
              : `Round ${idx + 1} · ${meta.shortLabel}`,
            durationMin: meta.durationMin,
            question: nextQuestion,
            draft: null,
            followUpHistory: [],
            evaluation: null,
          }
        : r
    );
    await persistSession({ ...activeSession, rounds: nextRounds });
  };

  const activeRole = activeSession ? getRoleById(activeSession.roleId) : getRoleById(setupConfig.roleId);
  const activeDomain = activeSession ? getDomainById(activeSession.domainId) : getDomainById(setupConfig.domainId);
  const activeTrack = activeSession ? getTrackById(activeSession.companyTrackId) : getTrackById(setupConfig.companyTrackId);

  return (
    <div>
      {/* Sticky Editorial Topbar */}
      <header className="topbar">
        <button type="button" className="brand-btn" onClick={() => setView('setup')}>
          <span className="brand-mark">{'{}'}</span>
          <span className="brand-name">PrepLoop</span>
          <span className="brand-tag">SWE Mock Studio</span>
        </button>

        <nav className="topbar-nav" aria-label="Primary navigation">
          <button
            id="nav-setup-btn"
            type="button"
            className={`nav-link ${view === 'setup' ? 'active' : ''}`}
            onClick={() => setView('setup')}
          >
            <LayoutGrid size={14} />
            New Loop
          </button>
          <button
            id="nav-practice-btn"
            type="button"
            className={`nav-link ${view === 'practice' ? 'active' : ''}`}
            onClick={() => setView('practice')}
          >
            <GraduationCap size={14} />
            Practice
          </button>
          <button
            id="nav-explain-btn"
            type="button"
            className={`nav-link ${view === 'explain' ? 'active' : ''}`}
            onClick={() => setView('explain')}
          >
            <Lightbulb size={14} />
            Explain
          </button>
          <button
            id="nav-bank-btn"
            type="button"
            className={`nav-link ${view === 'bank' ? 'active' : ''}`}
            onClick={() => setView('bank')}
          >
            <BookOpen size={14} />
            Rounds Bank
          </button>
          <button
            id="nav-progress-btn"
            type="button"
            className={`nav-link ${view === 'progress' ? 'active' : ''}`}
            onClick={() => setView('progress')}
          >
            <BarChart3 size={14} />
            Progress
          </button>
          <button
            id="nav-history-btn"
            type="button"
            className={`nav-link ${view === 'history' ? 'active' : ''}`}
            onClick={() => setView('history')}
          >
            <History size={14} />
            History{sessions.length > 0 ? ` (${sessions.length})` : ''}
          </button>
          <button
            id="open-ai-settings-btn"
            type="button"
            className="engine-status-btn"
            onClick={() => {
              if (!user) {
                setView('setup');
                handleSignIn();
                return;
              }
              setSettingsOpen(true);
            }}
            title={user ? 'Configure live AI API key' : 'Sign in with Google to configure AI settings'}
          >
            <span className={`status-dot ${isLiveAi ? 'live' : ''}`} />
            <span>{engineLabel}</span>
            <SlidersHorizontal size={12} color="var(--ink-tertiary)" />
          </button>
          <AuthButton
            user={user}
            authReady={authReady}
            signingIn={signingIn}
            authError={authError}
            fallbackUrl={authFallbackUrl}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onOpenProgress={() => setView('progress')}
            onClearError={() => {
              setAuthError('');
              setAuthFallbackUrl('');
            }}
          />
        </nav>
      </header>

      {globalError && user && (
        <div style={{ maxWidth: 1240, margin: '12px auto 0', padding: '0 24px' }}>
          <div className="notice-banner">
            <span>{globalError}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGlobalError('')}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {!authReady ? (
        <main className="page-shell" style={{ textAlign: 'center', padding: '96px 24px', color: 'var(--ink-tertiary)' }}>
          Checking your sign-in status…
        </main>
      ) : !user ? (
        <SignInGate
          targetLabel={
            {
              setup: 'New Mock Loop & Resume Studio',
              practice: 'Practice Studio (740+ Questions)',
              explain: 'Visual Explain & Dry-Run Studio',
              bank: 'Rounds Question Bank',
              progress: 'Cross-Device Progress Dashboard',
              history: 'Interview History',
            }[view] || ''
          }
          signingIn={signingIn}
          authError={authError}
          fallbackUrl={authFallbackUrl}
          onSignIn={handleSignIn}
          onClearError={() => {
            setAuthError('');
            setAuthFallbackUrl('');
          }}
        />
      ) : (
        <>
          {view === 'setup' && (
        <SetupView
          config={setupConfig}
          onChange={handleSetupChange}
          onStart={handleStartLoop}
          starting={starting}
          isLiveAi={isLiveAi}
          llmConfig={llmConfig}
          onOpenSettings={() => setSettingsOpen(true)}
          generateFreshQuestions={Boolean(llmConfig.generateFreshQuestions)}
          onToggleFresh={() =>
            handleSaveLlmConfig({ ...llmConfig, generateFreshQuestions: !llmConfig.generateFreshQuestions })
          }
          aiBlueprint={aiBlueprint}
          onFetchCompanyLoop={handleFetchCompanyLoop}
          fetchingLoop={fetchingLoop}
          loopError={loopError}
          onResumeContextChange={setResumeContext}
        />
      )}

      {view === 'practice' && (
        <Suspense fallback={<div className="page-shell" style={{ textAlign: 'center', color: 'var(--ink-tertiary)' }}>Loading practice studio…</div>}>
          <PracticeView
            llmConfig={llmConfig}
            isLiveAi={isLiveAi}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenInInterviewRoom={handlePracticeQuestion}
            onPracticeActivity={() => setStudyState((prev) => recordPracticeDay(prev))}
          />
        </Suspense>
      )}

      {view === 'explain' && (
        <Suspense fallback={<div className="page-shell" style={{ textAlign: 'center', color: 'var(--ink-tertiary)' }}>Loading explain studio…</div>}>
          <ExplainView
            llmConfig={llmConfig}
            isLiveAi={isLiveAi}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </Suspense>
      )}

      {view === 'bank' && (
        <Suspense fallback={<div className="page-shell" style={{ textAlign: 'center', color: 'var(--ink-tertiary)' }}>Loading question bank…</div>}>
          <RoundBankView
            onPracticeQuestion={handlePracticeQuestion}
            onOpenPractice={() => setView('practice')}
            isLiveAi={isLiveAi}
            onGenerateSingleAi={handleGenerateSingleAi}
            generatingAi={starting}
            aiError={bankAiError}
            onDismissAiError={() => setBankAiError('')}
            bookmarks={studyState.bookmarks}
            onToggleBookmark={handleToggleBookmark}
            studyItems={studyState.items}
          />
        </Suspense>
      )}

      {view === 'progress' && (
        <Suspense fallback={<div className="page-shell" style={{ textAlign: 'center', color: 'var(--ink-tertiary)' }}>Loading progress…</div>}>
          <ProgressView
            user={user}
            signingIn={signingIn}
            authError={authError}
            fallbackUrl={authFallbackUrl}
            sessions={sessions}
            syncStatus={syncStatus}
            onSignIn={handleSignIn}
            onResume={handleResumeSession}
            onViewReport={handleViewReport}
            onStartNew={() => setView('setup')}
            studyState={studyState}
            targetRole={getRoleById(setupConfig.roleId)}
            onPracticeQuestionById={(qid) => {
              const found = QUESTION_BANK.find((q) => q.id === qid);
              if (found) handlePracticeQuestion(found);
            }}
            onMarkReviewed={handleMarkReviewed}
            onRemoveStudyItem={handleRemoveStudyItem}
          />
        </Suspense>
      )}

      {view === 'interview' && activeSession && (
        <InterviewRoom
          key={`${activeSession.id}-r${roundIndex}-${activeSession.rounds[roundIndex]?.question?.id || 'q'}`}
          session={activeSession}
          roundIndex={roundIndex}
          role={activeRole}
          domain={activeDomain}
          companyTrack={activeTrack}
          llmConfig={llmConfig}
          onSaveDraft={handleSaveDraft}
          onExit={() => setView('history')}
          onRoundEvaluated={handleRoundEvaluated}
          onJumpToRound={handleJumpToRound}
          onSwitchQuestion={handleSwitchQuestion}
        />
      )}

      {view === 'round-eval' && activeSession?.rounds[roundIndex]?.evaluation && (
        <RoundEvaluation
          evaluation={activeSession.rounds[roundIndex].evaluation}
          roundNumber={roundIndex + 1}
          totalRounds={activeSession.rounds.length}
          isLastRound={roundIndex >= activeSession.rounds.length - 1}
          onNext={handleNextAfterEval}
          onEditAndRerun={() => setView('interview')}
          generatingFinal={generatingFinal}
          onOpenSettings={() => setSettingsOpen(true)}
          previousAttempts={activeSession.rounds[roundIndex].previousAttempts || []}
          currentCode={activeSession.rounds[roundIndex].draft?.code || ''}
          currentAnswer={activeSession.rounds[roundIndex].draft?.writtenAnswer || ''}
        />
      )}

      {view === 'final' && activeSession?.finalReport && (
        <Suspense fallback={<div className="page-shell" style={{ textAlign: 'center', color: 'var(--ink-tertiary)' }}>Loading scorecard…</div>}>
          <FinalScorecard
            session={activeSession}
            onStartNew={() => setView('setup')}
            onRetryWeakest={handleRetryWeakest}
          />
        </Suspense>
      )}

      {view === 'history' && (
        <Suspense fallback={<div className="page-shell" style={{ textAlign: 'center', color: 'var(--ink-tertiary)' }}>Loading history…</div>}>
          <HistoryView
            sessions={sessions}
            user={user}
            signingIn={signingIn}
            onSignIn={handleSignIn}
            onResume={handleResumeSession}
            onViewReport={handleViewReport}
            onDelete={handleDeleteSession}
            onStartNew={() => setView('setup')}
          />
        </Suspense>
      )}

          {settingsOpen && (
            <Suspense fallback={null}>
              <SettingsModal
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                llmConfig={llmConfig}
                onSave={handleSaveLlmConfig}
                serverHealth={serverHealth}
              />
            </Suspense>
          )}
        </>
      )}
    </div>
  );
}
