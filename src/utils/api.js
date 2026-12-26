import {
  browserEvaluateFinal,
  browserEvaluateRound,
  browserFollowUp,
  browserGenerateLoop,
  browserGenerateQuestion,
  browserGenerateSolution,
  browserTestLlm,
} from './browserLlm';
import { localEvaluateFinal, localEvaluateRound, localFollowUp } from './fallbackEvaluator';

const LLM_CONFIG_KEY = 'preploop_llm_config_v1';
const LOCAL_SESSIONS_KEY = 'preploop_sessions_backup_v1';

const isStaticHost =
  typeof window !== 'undefined' &&
  (window.location.hostname.endsWith('github.io') || window.location.protocol === 'file:');

export function loadLlmConfig() {
  try {
    const raw = sessionStorage.getItem(LLM_CONFIG_KEY);
    if (!raw) return { provider: 'auto', apiKey: '', model: '', generateFreshQuestions: false };
    const parsed = JSON.parse(raw);
    if (parsed.model === 'gemini-2.5-flash') {
      parsed.model = 'gemini-3.5-flash-lite';
      sessionStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(parsed));
    }
    return parsed;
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

function hasClientKey(llmConfig) {
  return Boolean(llmConfig?.apiKey?.trim()) && llmConfig?.provider !== 'demo';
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

function isStaticBackendError(err) {
  return !err?.status || err.status === 404 || err.status === 405;
}

function shouldUseLocalFallback(llmConfig, err) {
  if (llmConfig?.provider === 'demo') return true;
  if (hasClientKey(llmConfig)) return false;
  return !err?.status || err.status === 403 || err.status === 404 || err.status === 405 || err.status >= 500;
}

async function callWithStaticBrowserFallback({ url, payload, browserFn, fallbackFn }) {
  // On GitHub Pages static hosting, go directly to the LLM provider with user's key (no 405 noise!)
  if (isStaticHost) {
    if (hasClientKey(payload.llmConfig)) {
      return browserFn(payload);
    }
    if (fallbackFn) return fallbackFn(payload);
    throw new Error('Add your Gemini, OpenAI, or Anthropic API key in AI Settings to use this feature on GitHub Pages.');
  }

  try {
    return await jsonRequest(url, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (hasClientKey(payload.llmConfig) && isStaticBackendError(err)) {
      return browserFn(payload);
    }
    if (fallbackFn && shouldUseLocalFallback(payload.llmConfig, err)) {
      return fallbackFn(payload);
    }
    throw err;
  }
}

export const api = {
  async health() {
    if (isStaticHost) {
      return { ok: true, staticHost: true, envProviders: { gemini: false, openai: false, anthropic: false }, liveEnvAvailable: false };
    }
    return jsonRequest('/api/health');
  },
  testLlm: (llmConfig) =>
    callWithStaticBrowserFallback({
      url: '/api/test-llm',
      payload: { llmConfig },
      browserFn: ({ llmConfig: cfg }) => browserTestLlm(cfg),
    }),
  generateLoop: (payload) =>
    callWithStaticBrowserFallback({
      url: '/api/interview/generate-loop',
      payload,
      browserFn: browserGenerateLoop,
    }),
  generateQuestion: (payload) =>
    callWithStaticBrowserFallback({
      url: '/api/interview/generate-question',
      payload,
      browserFn: browserGenerateQuestion,
    }),
  generateSolution: (payload) =>
    callWithStaticBrowserFallback({
      url: '/api/interview/solution',
      payload,
      browserFn: browserGenerateSolution,
    }),
  async followUp(payload) {
    if (payload.llmConfig?.provider === 'demo') return localFollowUp(payload);
    return callWithStaticBrowserFallback({
      url: '/api/interview/followup',
      payload,
      browserFn: browserFollowUp,
      fallbackFn: localFollowUp,
    });
  },
  async evaluateRound(payload) {
    if (payload.llmConfig?.provider === 'demo') return localEvaluateRound(payload);
    return callWithStaticBrowserFallback({
      url: '/api/interview/evaluate-round',
      payload,
      browserFn: browserEvaluateRound,
      fallbackFn: localEvaluateRound,
    });
  },
  async evaluateFinal(payload) {
    if (payload.llmConfig?.provider === 'demo') return localEvaluateFinal(payload);
    return callWithStaticBrowserFallback({
      url: '/api/interview/evaluate-final',
      payload,
      browserFn: browserEvaluateFinal,
      fallbackFn: localEvaluateFinal,
    });
  },
  async listSessions() {
    if (isStaticHost) {
      try {
        return JSON.parse(localStorage.getItem(LOCAL_SESSIONS_KEY) || '[]');
      } catch {
        return [];
      }
    }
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
    const stamped = { ...session, updatedAt: new Date().toISOString() };
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_SESSIONS_KEY) || '[]');
      const idx = existing.findIndex((s) => s.id === session.id);
      if (idx >= 0) existing[idx] = stamped;
      else existing.unshift(stamped);
      localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(existing.slice(0, 50)));
    } catch {
      // ignore
    }
    if (isStaticHost) return stamped;
    try {
      return await jsonRequest('/api/sessions', {
        method: 'POST',
        body: JSON.stringify(session),
      });
    } catch {
      return stamped;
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
    if (isStaticHost) return;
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
