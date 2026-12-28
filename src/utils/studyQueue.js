/**
 * Client-side Spaced-Repetition Weak-Spot Queue & Question Bookmarks.
 * Stored in localStorage so it works immediately with zero login or Firestore rule changes.
 */

const STORAGE_KEY = 'preploop_study_queue_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

export function loadStudyState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bookmarks: [], items: [] };
    const parsed = JSON.parse(raw);
    return {
      bookmarks: Array.isArray(parsed?.bookmarks) ? parsed.bookmarks : [],
      items: Array.isArray(parsed?.items) ? parsed.items : [],
    };
  } catch {
    return { bookmarks: [], items: [] };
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
        // Strong first attempt — don't clutter weak-spot queue
        return state;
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

  const next = { ...state, items: items.slice(0, 60) };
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
  const next = { ...state, items };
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
