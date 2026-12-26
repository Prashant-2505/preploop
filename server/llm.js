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
    if (env.gemini) provider = 'gemini';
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

export function extractJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('LLM returned an empty response');
  }
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch) {
      return JSON.parse(fenceMatch[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Could not parse structured JSON from LLM response');
  }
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
    let rawText = '';
    let groundingSources = [];
    let usedWebSearch = false;

    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const sendGemini = async (withSearch) => {
        const body = {
          systemInstruction: { parts: [{ text: withSearch ? `${systemPrompt}\n\nReturn ONLY a valid JSON object inside your final answer.` : systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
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
          throw new Error(`Gemini API ${resp.status}: ${errBody.slice(0, 260)}`);
        }
        return resp.json();
      };

      let data;
      if (useWebSearch) {
        try {
          data = await sendGemini(true);
          usedWebSearch = true;
          groundingSources = extractGeminiGroundingSources(data);
        } catch {
          // Safe fallback to non-grounded structured JSON mode if search tool isn't enabled on account/model
          data = await sendGemini(false);
        }
      } else {
        data = await sendGemini(false);
      }

      rawText = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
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
      rawText = data?.choices?.[0]?.message?.content || '';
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
      rawText = data?.content?.map((c) => c.text || '').join('') || '';
    } else {
      throw new Error(`Unsupported LLM provider: ${provider}`);
    }

    const parsed = extractJson(rawText);
    if (returnMeta) {
      return { data: parsed, groundingSources, usedWebSearch };
    }
    return parsed;
  } finally {
    clearTimeout(timeoutId);
  }
}
