import {
  browserCheckApproach,
  browserEvaluateFinal,
  browserEvaluateRound,
  browserExplainDsa,
  browserExplainTopic,
  browserFollowUp,
  browserGenerateLoop,
  browserGeneratePracticeQuestion,
  browserGenerateQuestion,
  browserGenerateSolution,
  browserImproveResume,
  browserReviewResume,
  browserTestLlm,
} from './browserLlm';
import {
  localCheckApproach,
  localEvaluateFinal,
  localEvaluateRound,
  localFollowUp,
} from './fallbackEvaluator';
import { localImproveResume, localReviewResume } from './resumeFallback';

export const LLM_CONFIG_KEY = 'preploop_llm_config_v1';
const LOCAL_SESSIONS_KEY = 'preploop_sessions_backup_v1';

const DEFAULT_LLM_CONFIG = {
  provider: 'auto',
  apiKey: '',
  model: '',
  generateFreshQuestions: false,
  rememberOnDevice: true,
};

const isStaticHost =
  typeof window !== 'undefined' &&
  (window.location.hostname.endsWith('github.io') || window.location.protocol === 'file:');

export function loadLlmConfig() {
  try {
    let raw = localStorage.getItem(LLM_CONFIG_KEY);
    let fromSession = false;
    if (!raw) {
      raw = sessionStorage.getItem(LLM_CONFIG_KEY);
      fromSession = Boolean(raw);
    }
    if (!raw) return { ...DEFAULT_LLM_CONFIG };

    const parsed = { ...DEFAULT_LLM_CONFIG, ...JSON.parse(raw) };
    let mutated = false;

    if (parsed.model === 'gemini-2.5-flash') {
      parsed.model = 'gemini-3.5-flash-lite';
      mutated = true;
    }

    // Migrate legacy sessionStorage keys to localStorage so users don't have to re-enter them
    if (fromSession && parsed.rememberOnDevice !== false) {
      parsed.rememberOnDevice = true;
      localStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(parsed));
      sessionStorage.removeItem(LLM_CONFIG_KEY);
    } else if (mutated) {
      saveLlmConfig(parsed);
    }
    return parsed;
  } catch {
    return { ...DEFAULT_LLM_CONFIG };
  }
}

export function saveLlmConfig(cfg) {
  const normalized = { ...DEFAULT_LLM_CONFIG, ...cfg };
  try {
    if (normalized.rememberOnDevice === false) {
      localStorage.removeItem(LLM_CONFIG_KEY);
      sessionStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(normalized));
    } else {
      sessionStorage.removeItem(LLM_CONFIG_KEY);
      localStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(normalized));
    }
  } catch {
    // Ignore storage errors (e.g. strict private browsing quotas)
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
    throw new Error('Add your Gemini, Groq, OpenRouter, OpenAI, or Anthropic API key in AI Settings to use this feature on GitHub Pages.');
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
      return {
        ok: true,
        staticHost: true,
        envProviders: { gemini: false, groq: false, openrouter: false, openai: false, anthropic: false },
        liveEnvAvailable: false,
      };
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
  generatePracticeQuestion: (payload) =>
    callWithStaticBrowserFallback({
      url: '/api/practice/generate-question',
      payload,
      browserFn: browserGeneratePracticeQuestion,
    }),
  explainTopic: (payload) =>
    callWithStaticBrowserFallback({
      url: '/api/explain/topic',
      payload,
      browserFn: browserExplainTopic,
    }),
  explainDsa: (payload) =>
    callWithStaticBrowserFallback({
      url: '/api/explain/dsa',
      payload,
      browserFn: browserExplainDsa,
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
  async checkApproach(payload) {
    if (payload.llmConfig?.provider === 'demo') return localCheckApproach(payload);
    return callWithStaticBrowserFallback({
      url: '/api/interview/check-approach',
      payload,
      browserFn: browserCheckApproach,
      fallbackFn: localCheckApproach,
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
  async reviewResume(payload) {
    if (payload.llmConfig?.provider === 'demo') return localReviewResume(payload);
    return callWithStaticBrowserFallback({
      url: '/api/resume/review',
      payload,
      browserFn: browserReviewResume,
      fallbackFn: localReviewResume,
    });
  },
  async improveResume(payload) {
    if (payload.llmConfig?.provider === 'demo') return localImproveResume(payload);
    return callWithStaticBrowserFallback({
      url: '/api/resume/improve',
      payload,
      browserFn: browserImproveResume,
      fallbackFn: localImproveResume,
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
  if (v.includes('strong hire') || v === 'hire' || v.includes('shortlist')) return 'verdict-hire';
  if (v.includes('lean hire') || v.includes('borderline')) return 'verdict-lean';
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

export function formatFriendlyAiError(
  err,
  fallback = 'Something went wrong while contacting the AI service. Please try again.'
) {
  const msg = String(err?.message || err || '').trim();
  const lower = msg.toLowerCase();

  if (!msg) return fallback;
  if (lower.includes('api key is required') || lower.includes('enter your gemini') || lower.includes('add your gemini')) {
    return 'Add your Gemini, Groq, OpenRouter, OpenAI, or Claude API key in AI Settings to use this feature.';
  }
  if (lower.includes(' 402') || lower.includes('insufficient credits') || lower.includes('requires more credits')) {
    return 'That model requires paid credits. Leave Model ID blank or use openrouter/free for free-tier access.';
  }
  if (lower.includes('api_key_invalid') || lower.includes('invalid api key') || lower.includes(' 401') || lower.includes(' 403') || lower.includes('unauthorized')) {
    return 'Your API key looks invalid or unauthorized. Please check it in AI Settings.';
  }
  if (lower.includes(' 429') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return 'Your API key hit a temporary rate limit. Please wait a moment and try again.';
  }
  if (lower.includes(' 503') || lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded')) {
    return 'The AI model is temporarily busy right now. Please try again in a moment.';
  }
  if (lower.includes(' 404') || lower.includes('no longer available') || lower.includes('not found')) {
    return 'The selected AI model is unavailable. Leave Model ID blank in AI Settings to use the default.';
  }
  if (lower.includes('abort') || lower.includes('timeout') || lower.includes('timed out')) {
    return 'The AI request took too long and timed out. Please try again.';
  }
  if (
    lower.includes('json') ||
    lower.includes('control character') ||
    lower.includes('unexpected token') ||
    lower.includes('unexpectedly formatted') ||
    lower.includes('empty response') ||
    lower.includes('syntaxerror')
  ) {
    return fallback;
  }
  if (msg.length > 140 || msg.includes('{') || msg.includes('line ')) {
    return fallback;
  }
  return msg;
}
