/**
 * Unified multi-provider LLM client (Gemini, OpenAI, Anthropic) using Node 22 native fetch.
 * Supports optional Gemini Google Search Grounding so live AI can pull recent real interview
 * reports from LeetCode Discuss, GeeksforGeeks, Coding Ninjas / Code360, etc. with citations.
 * Never logs or persists user-provided keys.
 */

export const DEFAULT_MODELS = {
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-sonnet-latest',
};

export function getEnvProviders() {
  return {
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
  };
}

export function resolveLLMConfig(requestConfig = {}) {
  const env = getEnvProviders();
  let provider = requestConfig?.provider || 'auto';
  const providedKey = typeof requestConfig?.apiKey === 'string' ? requestConfig.apiKey.trim() : '';

  if (provider === 'demo') {
    return { provider: 'demo', apiKey: '', model: 'rubric-fallback', source: 'fallback' };
  }

  if (provider === 'auto') {
    if (providedKey) {
      if (providedKey.startsWith('sk-ant-')) provider = 'anthropic';
      else if (providedKey.startsWith('sk-')) provider = 'openai';
      else provider = 'gemini';
    } else if (env.gemini) provider = 'gemini';
    else if (env.openai) provider = 'openai';
    else if (env.anthropic) provider = 'anthropic';
    else return { provider: 'demo', apiKey: '', model: 'rubric-fallback', source: 'fallback' };
  }

  const envKeyMap = {
    gemini: process.env.GEMINI_API_KEY?.trim() || '',
    openai: process.env.OPENAI_API_KEY?.trim() || '',
    anthropic: process.env.ANTHROPIC_API_KEY?.trim() || '',
  };

  const apiKey = providedKey || envKeyMap[provider] || '';
  if (!apiKey) {
    return { provider: 'demo', apiKey: '', model: 'rubric-fallback', source: 'fallback' };
  }

  return {
    provider,
    apiKey,
    model: (requestConfig?.model || '').trim() || DEFAULT_MODELS[provider] || DEFAULT_MODELS.gemini,
    source: providedKey ? 'client-key' : 'env-key',
  };
}

function sanitizeJsonControlChars(input) {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const code = input.charCodeAt(i);

    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        out += ch;
        inString = false;
        continue;
      }
      if (code < 0x20) {
        if (ch === '\n') out += '\\n';
        else if (ch === '\r') out += '\\r';
        else if (ch === '\t') out += '\\t';
        else out += `\\u${code.toString(16).padStart(4, '0')}`;
        continue;
      }
      out += ch;
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  return out;
}

function stripTrailingCommasOutsideStrings(input) {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === ',') {
      let j = i + 1;
      while (j < input.length && /\s/.test(input[j])) j += 1;
      if (input[j] === '}' || input[j] === ']') continue;
    }
    out += ch;
  }
  return out;
}

export function extractJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('The AI service returned an empty response. Please try again.');
  }
  const trimmed = rawText.trim();
  const candidates = [trimmed];

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) candidates.push(fenceMatch[1].trim());

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  let lastErr = null;
  for (const cand of candidates) {
    const sanitized = sanitizeJsonControlChars(cand);
    const cleaned = stripTrailingCommasOutsideStrings(sanitized);
    for (const attempt of [cand, sanitized, cleaned]) {
      try {
        return JSON.parse(attempt);
      } catch (err) {
        lastErr = err;
      }
    }
  }
  console.error('[extractJson] Failed to parse LLM output:', lastErr?.message);
  throw new Error('The AI returned an unexpectedly formatted response. Please try again.');
}

function extractGeminiGroundingSources(data) {
  const chunks = data?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const seen = new Set();
  const sources = [];
  for (const ch of chunks) {
    const uri = ch?.web?.uri;
    const title = ch?.web?.title;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      let platform = 'Web Report';
      const lower = `${uri} ${title || ''}`.toLowerCase();
      if (lower.includes('leetcode')) platform = 'LeetCode Discuss';
      else if (lower.includes('geeksforgeeks') || lower.includes('gfg')) platform = 'GeeksforGeeks';
      else if (lower.includes('code360') || lower.includes('codingninjas')) platform = 'Coding Ninjas / Code360';
      else if (lower.includes('glassdoor')) platform = 'Glassdoor';
      else if (lower.includes('blind') || lower.includes('teamblind')) platform = 'TeamBlind';
      else if (lower.includes('medium')) platform = 'Medium';
      sources.push({ platform, label: title || uri, url: uri });
    }
  }
  return sources.slice(0, 6);
}

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((p) => !p?.thought && typeof p?.text === 'string')
    .map((p) => p.text)
    .join('');
}

/**
 * Calls the configured LLM provider and returns parsed JSON.
 * When returnMeta=true, returns { data, groundingSources, usedWebSearch }.
 */
export async function callLLMJson({
  config,
  systemPrompt,
  userPrompt,
  temperature = 0.3,
  maxTokens = 2200,
  useWebSearch = false,
  returnMeta = false,
}) {
  const { provider, apiKey, model } = config;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 50000);

  try {
    let parsed = null;
    let groundingSources = [];
    let usedWebSearch = false;

    if (provider === 'gemini') {
      const candidateModels = Array.from(
        new Set([model, 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.1-flash-lite'].filter(Boolean))
      );

      const isTransientError = (err) => {
        const msg = String(err?.message || '');
        return /Gemini API (429|500|503|504):/i.test(msg) || /UNAVAILABLE|high demand|overloaded/i.test(msg);
      };

      const isMissingModelError = (err) => {
        const msg = String(err?.message || '');
        return /Gemini API 404:/i.test(msg);
      };

      const sendGemini = async (targetModel, withSearch) => {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const isGemini35Plus = /gemini-3\.[5-9]|gemini-4/i.test(targetModel);
        const body = {
          systemInstruction: { parts: [{ text: withSearch ? `${systemPrompt}\n\nReturn ONLY a valid JSON object inside your final answer.` : systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            ...(isGemini35Plus ? {} : { temperature }),
            maxOutputTokens: Math.max(maxTokens, 2048),
            // Gemini rejects responseMimeType: application/json when combined with google_search on some versions
            ...(withSearch ? {} : { responseMimeType: 'application/json' }),
          },
          ...(withSearch ? { tools: [{ google_search: {} }] } : {}),
        };
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(body),
        });
        if (!resp.ok) {
          const errBody = await resp.text();
          const err = new Error(`Gemini API ${resp.status}: ${errBody.slice(0, 260)}`);
          err.status = resp.status;
          throw err;
        }
        return resp.json();
      };

      let lastGeminiErr = null;
      let succeeded = false;

      for (let i = 0; i < candidateModels.length; i += 1) {
        const targetModel = candidateModels[i];
        try {
          if (useWebSearch && i === 0) {
            try {
              const groundedData = await sendGemini(targetModel, true);
              parsed = extractJson(extractGeminiText(groundedData));
              usedWebSearch = true;
              groundingSources = extractGeminiGroundingSources(groundedData);
              succeeded = true;
              break;
            } catch (searchErr) {
              // If the model itself is overloaded (503/429) or missing (404), skip straight to next model
              if (isTransientError(searchErr) || isMissingModelError(searchErr)) {
                throw searchErr;
              }
              // Otherwise retry this same model in strict JSON mode (e.g. free-tier key lacks google_search or returned non-JSON prose)
              const fallbackData = await sendGemini(targetModel, false);
              parsed = extractJson(extractGeminiText(fallbackData));
              succeeded = true;
              break;
            }
          } else {
            const data = await sendGemini(targetModel, false);
            parsed = extractJson(extractGeminiText(data));
            succeeded = true;
            break;
          }
        } catch (err) {
          lastGeminiErr = err;
          if (!isTransientError(err) && !isMissingModelError(err)) {
            throw err;
          }
          // Continue to next Gemini fallback model
        }
      }

      if (!succeeded) {
        throw lastGeminiErr || new Error('All Gemini models are temporarily unavailable. Please try again in a moment.');
      }
    } else if (provider === 'openai') {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!resp.ok) {
        const errBody = await resp.text();
        throw new Error(`OpenAI API ${resp.status}: ${errBody.slice(0, 260)}`);
      }
      const data = await resp.json();
      parsed = extractJson(data?.choices?.[0]?.message?.content || '');
    } else if (provider === 'anthropic') {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: maxTokens,
          system: `${systemPrompt}\n\nRespond strictly with valid JSON and no surrounding commentary.`,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (!resp.ok) {
        const errBody = await resp.text();
        throw new Error(`Anthropic API ${resp.status}: ${errBody.slice(0, 260)}`);
      }
      const data = await resp.json();
      parsed = extractJson(data?.content?.map((c) => c.text || '').join('') || '');
    } else {
      throw new Error(`Unsupported LLM provider: ${provider}`);
    }

    if (returnMeta) {
      return { data: parsed, groundingSources, usedWebSearch };
    }
    return parsed;
  } finally {
    clearTimeout(timeoutId);
  }
}
