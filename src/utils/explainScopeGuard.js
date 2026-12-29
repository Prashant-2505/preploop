/**
 * Deterministic pre-flight scope guard for PrepLoop Explain Studio.
 * Keeps Explain strictly focused on software engineering, computer science,
 * DSA, system design, backend/frontend, databases, OS, networking, cloud & ML/AI.
 *
 * Used BOTH before calling any LLM (server + browser) AND to purge any
 * off-topic entries that may have been cached in localStorage previously.
 */

export const OFF_TOPIC_REFUSAL_MSG =
  'PrepLoop Explain is strictly for software engineering and computer science topics (DSA, System Design, LLD, Java, Spring Boot, Backend, Frontend, Databases, OS, Networking, Cloud, DevOps, ML/AI). Please enter a technical engineering topic.';

const BLOCKED_PATTERNS = [
  // Sexual / reproductive / adult terms
  /\b(premature\s+ejaculat\w*|ejaculat\w*|erectile\s+dysfunction|impoten\w*|semen|sperm|orgasm\w*|masturbat\w*|libido|aphrodisiac\w*|urologist\w*|prostatitis|penis|vagina\w*|clitoris|intercourse|contracept\w*|pregnancy|pregnant|fertility|condom\w*|viagra|cialis|sexually\s+transmitted|std\s+(test|symptom\w*|treatment)|sex\s+therapy|sexual\s+(health|dysfunction|encounter|performance|intimacy)|porn\w*|nsfw|escort\w*|fetish\w*)\b/i,
  // Common non-CS medical / clinical terms unlikely to appear in SWE prompts
  /\b(ssris?|serotonin|5-ht1a|5-ht2c|antidepressant\w*|diabetes|cancer\s+treatment|chemotherapy|blood\s+pressure\s+medication|arthritis|asthma|migraine|thyroid\s+issues?|hormone\s+imbalance\w*|cholesterol\s+diet|weight\s+loss\s+diet)\b/i,
  // Clear non-engineering leisure/lifestyle requests
  /\b(horoscope|astrology|tarot|recipe\s+for|how\s+to\s+cook|cake\s+recipe|dating\s+advice|breakup\s+advice|love\s+spell)\b/i,
];

export function isOffTopicNonSweText(text = '') {
  const s = String(text || '').trim();
  if (!s) return false;
  return BLOCKED_PATTERNS.some((re) => re.test(s));
}

export function isOffTopicSavedItem(item) {
  if (!item || typeof item !== 'object') return false;
  const blob = [
    item.title,
    item.category,
    item.simpleSummary,
    item.plainEnglish,
    item.analogy?.title,
    item.analogy?.story,
    item.realWorldAnalogy,
  ]
    .filter(Boolean)
    .join(' ');
  return isOffTopicNonSweText(blob);
}
