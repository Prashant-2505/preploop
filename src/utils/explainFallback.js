/**
 * Offline matchers for Explain a Topic & DSA Dry-Run Animator so PrepLoop's
 * Explain studio works immediately with zero API key for popular topics/problems.
 */

import { OFFLINE_DSA_LESSONS } from '../data/explainOfflineDsa.js';
import { OFFLINE_TOPIC_GUIDES } from '../data/explainOfflineTopics.js';

export function findOfflineTopicGuide(query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return OFFLINE_TOPIC_GUIDES[0];

  const exact = OFFLINE_TOPIC_GUIDES.find(
    (g) => g.title.toLowerCase() === q || g.id === q
  );
  if (exact) return exact;

  const byKeyword = OFFLINE_TOPIC_GUIDES.find((g) =>
    g.keywords.some((kw) => q.includes(kw) || kw.includes(q)) ||
    g.title.toLowerCase().includes(q)
  );
  return byKeyword || null;
}

export function findOfflineDsaLesson(query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return OFFLINE_DSA_LESSONS[0];

  const exact = OFFLINE_DSA_LESSONS.find(
    (l) => l.title.toLowerCase() === q || l.id === q
  );
  if (exact) return exact;

  const byKeyword = OFFLINE_DSA_LESSONS.find((l) =>
    l.keywords.some((kw) => q.includes(kw) || kw.includes(q)) ||
    l.title.toLowerCase().includes(q)
  );
  return byKeyword || null;
}
