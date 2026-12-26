import { localEvaluateFinal, localEvaluateRound, localFollowUp } from './fallbackEvaluator';

const LLM_CONFIG_KEY = 'preploop_llm_config_v1';
const LOCAL_SESSIONS_KEY = 'preploop_sessions_backup_v1';

export function loadLlmConfig() {
  try {
    const raw = sessionStorage.getItem(LLM_CONFIG_KEY);
    if (!raw) return { provider: 'auto', apiKey: '', model: '', generateFreshQuestions: false };
    return JSON.parse(raw);
  } catch {
    return { provider: 'auto', apiKey: '', model: '', generateFreshQuestions: false };
  }
}

export function saveLlmConfig(cfg) {
  try {
    sessionStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage errors
  }
}

async function jsonRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function shouldUseLocalFallback(llmConfig, err) {
  if (llmConfig?.provider === 'demo') return true;
  const hasExplicitClientKey = Boolean(llmConfig?.apiKey?.trim());
  if (hasExplicitClientKey) return false;
  // In restricted sandboxes or offline sessions with no explicit key, fall back seamlessly
  return !err?.status || err.status === 403 || err.status === 404 || err.status >= 500;
}

export const api = {
  health: () => jsonRequest('/api/health'),
  testLlm: (llmConfig) =>
    jsonRequest('/api/test-llm', {
      method: 'POST',
      body: JSON.stringify({ llmConfig }),
    }),
  generateLoop: (payload) =>
    jsonRequest('/api/interview/generate-loop', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateQuestion: (payload) =>
    jsonRequest('/api/interview/generate-question', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateSolution: (payload) =>
    jsonRequest('/api/interview/solution', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  async followUp(payload) {
    if (payload.llmConfig?.provider === 'demo') {
      return localFollowUp(payload);
    }
    try {
      return await jsonRequest('/api/interview/followup', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (shouldUseLocalFallback(payload.llmConfig, err)) {
        return localFollowUp(payload);
      }
      throw err;
    }
  },
  async evaluateRound(payload) {
    if (payload.llmConfig?.provider === 'demo') {
      return localEvaluateRound(payload);
    }
    try {
      return await jsonRequest('/api/interview/evaluate-round', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (shouldUseLocalFallback(payload.llmConfig, err)) {
        return localEvaluateRound(payload);
      }
      throw err;
    }
  },
  async evaluateFinal(payload) {
    if (payload.llmConfig?.provider === 'demo') {
      return localEvaluateFinal(payload);
    }
    try {
      return await jsonRequest('/api/interview/evaluate-final', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (shouldUseLocalFallback(payload.llmConfig, err)) {
        return localEvaluateFinal(payload);
      }
      throw err;
    }
  },
  async listSessions() {
    try {
      const list = await jsonRequest('/api/sessions');
      localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(list));
      return list;
    } catch {
      try {
        return JSON.parse(localStorage.getItem(LOCAL_SESSIONS_KEY) || '[]');
      } catch {
        return [];
      }
    }
  },
  async saveSession(session) {
    // Always mirror to localStorage backup first so progress is never lost
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_SESSIONS_KEY) || '[]');
      const idx = existing.findIndex((s) => s.id === session.id);
      const stamped = { ...session, updatedAt: new Date().toISOString() };
      if (idx >= 0) existing[idx] = stamped;
      else existing.unshift(stamped);
      localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(existing.slice(0, 50)));
    } catch {
      // ignore
    }
    try {
      return await jsonRequest('/api/sessions', {
        method: 'POST',
        body: JSON.stringify(session),
      });
    } catch {
      return { ...session, updatedAt: new Date().toISOString() };
    }
  },
  async deleteSession(id) {
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_SESSIONS_KEY) || '[]');
      localStorage.setItem(
        LOCAL_SESSIONS_KEY,
        JSON.stringify(existing.filter((s) => s.id !== id))
      );
    } catch {
      // ignore
    }
    try {
      await jsonRequest(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // already deleted locally
    }
  },
};

export function verdictTone(verdict = '') {
  const v = verdict.toLowerCase();
  if (v.includes('strong hire') || v === 'hire') return 'verdict-hire';
  if (v.includes('lean hire')) return 'verdict-lean';
  return 'verdict-no';
}

export function barTone(score = 0) {
  if (score >= 7.0) return '';
  if (score >= 5.2) return 'warn';
  return 'bad';
}

export function formatTime(seconds = 0) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
