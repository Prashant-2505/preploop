/**
 * Client-side Spaced-Repetition Weak-Spot Queue, Question Bookmarks, and Daily Practice Streak.
 * Stored in localStorage so it works immediately with zero login or Firestore rule changes.
 */

const STORAGE_KEY = 'preploop_study_queue_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

function toDayKey(ms = Date.now()) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadStudyState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bookmarks: [], items: [], practiceDays: [] };
    const parsed = JSON.parse(raw);
    return {
      bookmarks: Array.isArray(parsed?.bookmarks) ? parsed.bookmarks : [],
      items: Array.isArray(parsed?.items) ? parsed.items : [],
      practiceDays: Array.isArray(parsed?.practiceDays) ? parsed.practiceDays : [],
    };
  } catch {
    return { bookmarks: [], items: [], practiceDays: [] };
  }
}

export function saveStudyState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleBookmark(state, questionId) {
  const prev = Array.isArray(state?.bookmarks) ? state.bookmarks : [];
  const exists = prev.includes(questionId);
  const next = {
    ...state,
    bookmarks: exists ? prev.filter((id) => id !== questionId) : [questionId, ...prev],
  };
  saveStudyState(next);
  return next;
}

export function recordPracticeDay(state, nowMs = Date.now()) {
  const today = toDayKey(nowMs);
  const existing = Array.isArray(state?.practiceDays) ? state.practiceDays : [];
  if (existing.includes(today)) return state;
  const next = {
    ...state,
    practiceDays: [...existing, today].sort().slice(-180),
  };
  saveStudyState(next);
  return next;
}

export function computeStreakStats(practiceDays = [], nowMs = Date.now()) {
  const unique = Array.from(new Set(Array.isArray(practiceDays) ? practiceDays : [])).sort();
  const daySet = new Set(unique);
  const todayKey = toDayKey(nowMs);
  const yesterdayKey = toDayKey(nowMs - DAY_MS);

  // Current streak (counts back from today if practiced today, else from yesterday)
  let current = 0;
  let cursor = daySet.has(todayKey) ? nowMs : daySet.has(yesterdayKey) ? nowMs - DAY_MS : null;
  if (cursor !== null) {
    while (daySet.has(toDayKey(cursor))) {
      current += 1;
      cursor -= DAY_MS;
    }
  }

  // Best streak ever
  let best = 0;
  let run = 0;
  let prevMs = null;
  for (const key of unique) {
    const [y, m, d] = key.split('-').map(Number);
    const ms = new Date(y, (m || 1) - 1, d || 1).getTime();
    if (prevMs !== null && Math.round((ms - prevMs) / DAY_MS) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevMs = ms;
  }

  // Last 7 days strip
  const last7 = [];
  for (let i = 6; i >= 0; i -= 1) {
    const ms = nowMs - i * DAY_MS;
    const key = toDayKey(ms);
    const label = new Date(ms).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
    last7.push({ key, label, active: daySet.has(key), isToday: i === 0 });
  }

  return { current, best, totalDays: unique.length, last7 };
}

export function recordQuestionOutcome(state, { question, score = null, skipped = false }) {
  if (!question?.id || !question?.title) return state;
  const now = Date.now();
  const items = Array.isArray(state?.items) ? [...state.items] : [];
  const idx = items.findIndex((i) => i.questionId === question.id);

  // Determine next spaced-repetition interval (1 -> 3 -> 7 -> 14 days)
  const existing = idx >= 0 ? items[idx] : null;
  let intervalDays = 1;
  let reason = skipped ? 'Skipped' : 'Weak Score';

  if (skipped) {
    intervalDays = 1;
    reason = 'Skipped';
  } else if (typeof score === 'number') {
    if (score >= 8.0) {
      intervalDays = existing ? Math.min(14, existing.intervalDays * 2) : 7;
      reason = 'Mastered — Long Check-in';
    } else if (score >= 6.5) {
      if (!existing) {
        // Still record daily practice streak even on strong first attempt
        return recordPracticeDay(state, now);
      }
      intervalDays = existing.intervalDays >= 3 ? 7 : 3;
      reason = 'Improved';
    } else {
      intervalDays = 1;
      reason = `Scored ${score.toFixed(1)}/10`;
    }
  } else {
    return state;
  }

  const nextItem = {
    questionId: question.id,
    title: question.title,
    roundCategory: question.roundCategory || question.type || 'dsa',
    difficulty: question.difficulty || '',
    lastScore: typeof score === 'number' ? Number(score.toFixed(1)) : existing?.lastScore ?? null,
    attempts: (existing?.attempts || 0) + 1,
    intervalDays,
    reason,
    updatedAt: new Date(now).toISOString(),
    nextReviewAt: new Date(now + intervalDays * DAY_MS).toISOString(),
  };

  if (idx >= 0) items[idx] = nextItem;
  else items.unshift(nextItem);

  const today = toDayKey(now);
  const practiceDays = Array.isArray(state?.practiceDays) ? state.practiceDays : [];
  const nextDays = practiceDays.includes(today) ? practiceDays : [...practiceDays, today].sort().slice(-180);

  const next = { ...state, items: items.slice(0, 60), practiceDays: nextDays };
  saveStudyState(next);
  return next;
}

export function markStudyItemReviewed(state, questionId) {
  const now = Date.now();
  const items = (state?.items || []).map((item) => {
    if (item.questionId !== questionId) return item;
    const nextInterval = item.intervalDays === 1 ? 3 : item.intervalDays === 3 ? 7 : 14;
    return {
      ...item,
      intervalDays: nextInterval,
      reason: `Reviewed (${nextInterval}d interval)`,
      updatedAt: new Date(now).toISOString(),
      nextReviewAt: new Date(now + nextInterval * DAY_MS).toISOString(),
    };
  });
  const next = recordPracticeDay({ ...state, items }, now);
  saveStudyState(next);
  return next;
}

export function removeStudyItem(state, questionId) {
  const next = {
    ...state,
    items: (state?.items || []).filter((item) => item.questionId !== questionId),
  };
  saveStudyState(next);
  return next;
}

export function getDueReviewItems(state) {
  const now = Date.now();
  return [...(state?.items || [])]
    .filter((item) => !item.nextReviewAt || new Date(item.nextReviewAt).getTime() <= now)
    .sort((a, b) => new Date(a.nextReviewAt || 0) - new Date(b.nextReviewAt || 0));
}
