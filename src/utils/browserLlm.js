/**
 * Direct browser-to-LLM adapter used automatically when PrepLoop runs on static hosting
 * (such as GitHub Pages, which returns HTTP 405 for POST /api/*) and the user supplies
 * their own API key in AI Settings (kept privately in browser localStorage, or tab-only sessionStorage).
 */

import { isOffTopicNonSweText, OFF_TOPIC_REFUSAL_MSG } from './explainScopeGuard.js';

export const DEFAULT_MODELS = {
  gemini: 'gemini-3.5-flash-lite',
  groq: 'openai/gpt-oss-120b',
  openrouter: 'openrouter/free',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-sonnet-latest',
};

const GROQ_FALLBACK_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
];

const OPENROUTER_FALLBACK_MODELS = [
  'openrouter/free',
  'z-ai/glm-5.3:free',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
];

export function detectProviderFromKey(apiKey = '') {
  const key = String(apiKey || '').trim();
  if (!key) return '';
  if (key.startsWith('sk-ant-')) return 'anthropic';
  if (key.startsWith('sk-or-')) return 'openrouter';
  if (key.startsWith('gsk_')) return 'groq';
  if (key.startsWith('sk-')) return 'openai';
  return 'gemini';
}

function resolveClientConfig(llmConfig = {}) {
  const apiKey = (llmConfig?.apiKey || '').trim();
  const rawProvider = llmConfig?.provider || 'auto';
  let provider = rawProvider;

  if (provider === 'auto') {
    provider = detectProviderFromKey(apiKey) || 'gemini';
  }

  return {
    provider,
    apiKey,
    model: (llmConfig?.model || '').trim() || DEFAULT_MODELS[provider] || DEFAULT_MODELS.gemini,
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

function extractJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('The AI service returned an empty response. Please try again.');
  }
  const trimmed = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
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

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((p) => !p?.thought && typeof p?.text === 'string')
    .map((p) => p.text)
    .join('');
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
      else if (lower.includes('ambitionbox')) platform = 'AmbitionBox';
      else if (lower.includes('takeuforward') || lower.includes('striver')) platform = 'TakeUForward (Striver)';
      else if (lower.includes('interviewbit')) platform = 'InterviewBit';
      else if (lower.includes('workat.tech') || lower.includes('workattech')) platform = 'WorkAt.Tech';
      else if (lower.includes('glassdoor')) platform = 'Glassdoor';
      else if (lower.includes('blind') || lower.includes('teamblind')) platform = 'TeamBlind';
      else if (lower.includes('reddit')) platform = 'Reddit / r/developersIndia';
      else if (lower.includes('hellointerview') || lower.includes('bytebytego')) platform = 'HelloInterview / ByteByteGo';
      else if (lower.includes('greatfrontend') || lower.includes('bigfrontend') || lower.includes('bfe.dev')) platform = 'GreatFrontEnd / BigFrontEnd';
      else if (lower.includes('prepinsta')) platform = 'PrepInsta';
      else if (lower.includes('medium')) platform = 'Medium';
      sources.push({ platform, label: title || uri, url: uri });
    }
  }
  return sources.slice(0, 6);
}

async function callBrowserLLMJson({
  llmConfig,
  systemPrompt,
  userPrompt,
  temperature = 0.3,
  maxTokens = 2200,
  useWebSearch = false,
  returnMeta = false,
}) {
  const { provider, apiKey, model } = resolveClientConfig(llmConfig);
  if (!apiKey) {
    throw new Error('Enter your Gemini, Groq, OpenRouter, OpenAI, or Anthropic API key in AI Settings first.');
  }

  let parsed = null;
  let groundingSources = [];
  let usedWebSearch = false;
  let usedModel = model;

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
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 50000);
      try {
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: withSearch
                    ? `${systemPrompt}\n\nReturn ONLY a valid JSON object inside your final answer.`
                    : systemPrompt,
                },
              ],
            },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              ...(isGemini35Plus ? {} : { temperature }),
              maxOutputTokens: Math.max(maxTokens, 2048),
              ...(withSearch ? {} : { responseMimeType: 'application/json' }),
            },
            ...(withSearch ? { tools: [{ google_search: {} }] } : {}),
          }),
        });
        if (!resp.ok) {
          const errBody = await resp.text();
          throw new Error(`Gemini API ${resp.status}: ${errBody.slice(0, 260)}`);
        }
        return resp.json();
      } finally {
        clearTimeout(timeoutId);
      }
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
            usedModel = targetModel;
            succeeded = true;
            break;
          } catch (searchErr) {
            if (isTransientError(searchErr) || isMissingModelError(searchErr)) {
              throw searchErr;
            }
            const fallbackData = await sendGemini(targetModel, false);
            parsed = extractJson(extractGeminiText(fallbackData));
            usedModel = targetModel;
            succeeded = true;
            break;
          }
        } else {
          const data = await sendGemini(targetModel, false);
          parsed = extractJson(extractGeminiText(data));
          usedModel = targetModel;
          succeeded = true;
          break;
        }
      } catch (err) {
        lastGeminiErr = err;
        if (!isTransientError(err) && !isMissingModelError(err)) {
          throw err;
        }
      }
    }

    if (!succeeded) {
      throw lastGeminiErr || new Error('All Gemini models are temporarily unavailable. Please try again in a moment.');
    }
  } else if (provider === 'groq' || provider === 'openrouter') {
    const isGroq = provider === 'groq';
    const endpoint = isGroq
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';
    const label = isGroq ? 'Groq API' : 'OpenRouter API';
    const fallbackList = isGroq ? GROQ_FALLBACK_MODELS : OPENROUTER_FALLBACK_MODELS;
    const candidateModels = Array.from(new Set([model, ...fallbackList].filter(Boolean)));
    const extraHeaders = isGroq
      ? {}
      : {
          ...(typeof window !== 'undefined' && window.location?.origin
            ? { 'HTTP-Referer': window.location.origin }
            : {}),
          'X-Title': 'PrepLoop',
        };

    const isFallbackWorthy = (err) => {
      const status = Number(err?.status || 0);
      if ([404, 429, 500, 502, 503, 504].includes(status)) return true;
      const msg = String(err?.message || '');
      return /rate.?limit|overloaded|unavailable|high demand|no endpoints found|model.*not found/i.test(msg);
    };

    const sendOpenAiCompat = async (targetModel, useJsonFormat) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 50000);
      try {
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            ...extraHeaders,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: targetModel,
            temperature,
            max_tokens: Math.max(maxTokens, 512),
            ...(useJsonFormat ? { response_format: { type: 'json_object' } } : {}),
            messages: [
              {
                role: 'system',
                content: `${systemPrompt}\n\nRespond strictly with valid JSON and no surrounding commentary.`,
              },
              { role: 'user', content: userPrompt },
            ],
          }),
        });
        if (!resp.ok) {
          const errBody = await resp.text();
          const err = new Error(`${label} ${resp.status}: ${errBody.slice(0, 260)}`);
          err.status = resp.status;
          throw err;
        }
        return resp.json();
      } finally {
        clearTimeout(timeoutId);
      }
    };

    let lastErr = null;
    let succeeded = false;

    for (let i = 0; i < candidateModels.length; i += 1) {
      const targetModel = candidateModels[i];
      try {
        let data;
        try {
          data = await sendOpenAiCompat(targetModel, true);
        } catch (fmtErr) {
          if (fmtErr?.status === 400) {
            data = await sendOpenAiCompat(targetModel, false);
          } else {
            throw fmtErr;
          }
        }
        parsed = extractJson(data?.choices?.[0]?.message?.content || '');
        usedModel = targetModel;
        succeeded = true;
        break;
      } catch (err) {
        lastErr = err;
        const isAuthOrBilling = [401, 402, 403].includes(Number(err?.status || 0));
        const isParseErr = /unexpectedly formatted|empty response/i.test(String(err?.message || ''));
        if (isAuthOrBilling || (!isFallbackWorthy(err) && !isParseErr) || i === candidateModels.length - 1) {
          throw err;
        }
      }
    }

    if (!succeeded) {
      throw lastErr || new Error(`All ${isGroq ? 'Groq' : 'OpenRouter'} free models are temporarily unavailable. Please try again in a moment.`);
    }
  } else if (provider === 'openai') {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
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
        'anthropic-dangerous-direct-browser-access': 'true',
      },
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
    return { data: parsed, provider, model: usedModel, groundingSources, usedWebSearch };
  }
  return { data: parsed, provider, model: usedModel };
}

export async function browserTestLlm(llmConfig) {
  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt: 'Respond with a tiny JSON confirmation object.',
    userPrompt: 'Return {"ok": true, "greeting": "connected"}.',
    temperature: 0,
    maxTokens: 120,
  });
  return { ok: true, provider, model, source: 'direct-browser', result: data };
}

export async function browserGenerateLoop({ role, yoe, domain, companyTrack, companyName, llmConfig }) {
  const targetLabel = companyName?.trim() || companyTrack?.label || 'Top Product Tech Company';
  const isHldReq = ['sde1', 'sde2', 'sde3'].includes(role?.id);
  const allSourcesList = 'LeetCode Discuss, GeeksforGeeks, Coding Ninjas / Naukri Code360, AmbitionBox, TakeUForward (Striver), InterviewBit, WorkAt.Tech, Glassdoor, TeamBlind, Reddit (r/developersIndia / r/cscareerquestions), HelloInterview / ByteByteGo, GreatFrontEnd / BigFrontEnd, and Medium';

  const systemPrompt = `You are a Staff Engineer and Recruiting Researcher. Search recent publicly reported candidate interview experiences from ${allSourcesList} for 2025–2026.
Return STRICT JSON matching this schema exactly:
{
  "company": "${targetLabel}",
  "reportedWindow": "2025–2026 Reports",
  "summary": "2 concise sentences describing the actual reported interview pattern and what rounds emphasize.",
  "rounds": [
    {
      "roundNumber": 1,
      "type": "dsa | practical_coding | lld | system_design | domain_deep_dive | behavioral",
      "label": "Round 1 · Exact realistic round name",
      "durationMin": 45,
      "note": "Specific question types or topics people recently reported in this round"
    }
  ],
  "sources": [
    { "platform": "LeetCode Discuss | GeeksforGeeks | Coding Ninjas / Code360 | AmbitionBox | TakeUForward (Striver) | InterviewBit | WorkAt.Tech | Glassdoor | TeamBlind | Reddit / r/developersIndia | HelloInterview / ByteByteGo | GreatFrontEnd / BigFrontEnd | Medium", "label": "Short title", "url": "https://..." }
  ]
}
Provide 3 to 5 rounds matching ${role?.label} (${yoe} YoE) and domain (${domain?.label}).${isHldReq ? ' MUST include at least one High-Level Design (system_design) round because HLD is included in every SDE-1 to SDE-3 loop.' : ''} Never invent fake URLs — leave url empty if unverified.`;

  const userPrompt = `Find the real reported interview round structure for:
- Company: ${targetLabel}
- Style Track: ${companyTrack?.label} (${companyTrack?.examples})
- Role: ${role?.label} (${yoe} years experience)
- Domain: ${domain?.label} (${domain?.tagline})
Search across ${allSourcesList} for recent 2025–2026 reports.`;

  const { data, provider, model, groundingSources, usedWebSearch } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.3,
    maxTokens: 1600,
    useWebSearch: true,
    returnMeta: true,
  });

  let finalRounds = Array.isArray(data.rounds) ? [...data.rounds] : [];
  if (isHldReq && !finalRounds.some((r) => r.type === 'system_design')) {
    const insertAt = Math.max(0, finalRounds.findIndex((r) => r.type === 'behavioral'));
    const hldRound = {
      roundNumber: 0,
      type: 'system_design',
      label: 'High-Level Design (HLD)',
      durationMin: 50,
      note: 'Included HLD round for SDE-1 to SDE-3.',
    };
    finalRounds = insertAt > 0
      ? [...finalRounds.slice(0, insertAt), hldRound, ...finalRounds.slice(insertAt)]
      : [...finalRounds, hldRound];
    finalRounds = finalRounds.map((r, idx) => ({
      ...r,
      roundNumber: idx + 1,
      label: r.roundNumber === 0 ? `Round ${idx + 1} · High-Level Design (HLD)` : r.label,
    }));
  }

  return {
    ok: true,
    engine: `${provider}:${model}`,
    usedWebSearch,
    blueprint: {
      ...data,
      rounds: finalRounds,
      company: data.company || targetLabel,
      sources: groundingSources.length > 0 ? groundingSources : (data.sources || []).filter((s) => s.url),
      generatedByAi: true,
    },
  };
}

export async function browserGenerateQuestion({ role, yoe, domain, companyTrack, companyName, round, usedTitles = [], llmConfig }) {
  const targetCompany = companyName?.trim() || '';
  const allSourcesList = 'LeetCode Discuss, GeeksforGeeks, Coding Ninjas / Naukri Code360, AmbitionBox, TakeUForward (Striver), InterviewBit, WorkAt.Tech, Glassdoor, TeamBlind, Reddit (r/developersIndia / r/cscareerquestions), HelloInterview / ByteByteGo, GreatFrontEnd / BigFrontEnd, and Medium';
  const systemPrompt = `You are a Staff Software Engineer designing realistic mock interview questions modeled on ACTUAL recently reported 2025–2026 interview experiences from ${allSourcesList}.
Return STRICT JSON matching this schema exactly:
{
  "id": "string-slug",
  "type": "${round?.type || 'dsa'}",
  "title": "Concise realistic title",
  "difficulty": "Easy-Medium | Medium | Medium-Hard | Hard",
  "recency": "2025–2026 Reported Pattern",
  "reportedCompany": "${targetCompany || companyTrack?.label}",
  "askedInCompanies": ["Company1", "Company2"],
  "sourcePlatform": "LeetCode Discuss | GeeksforGeeks | Coding Ninjas / Code360 | AmbitionBox | TakeUForward (Striver) | InterviewBit | WorkAt.Tech | Glassdoor | TeamBlind | Reddit / r/developersIndia | HelloInterview / ByteByteGo | GreatFrontEnd / BigFrontEnd | Medium",
  "sourceNote": "1 concise sentence describing which recent interview pattern/report inspired this prompt",
  "companiesHint": "Relevant companies matching the chosen style track",
  "tags": ["Tag1", "Tag2", "Tag3"],
  "prompt": "Full markdown-formatted problem statement with clear requirements",
  "constraints": ["constraint 1", "constraint 2", "constraint 3"],
  "examples": [{"input": "...", "output": "..."}],
  "hints": ["progressive hint 1", "progressive hint 2"],
  "starterCode": {"javascript": "...", "python": "..."},
  "followUps": ["probing follow-up 1", "probing follow-up 2"],
  "referenceApproach": "Detailed ideal approach and complexity / trade-offs",
  "expectedKeywords": ["kw1", "kw2", "kw3", "kw4", "kw5"]
}`;

  const userPrompt = `Craft ONE complete interview question based on recent reports from ${allSourcesList} for:
- Target Company: ${targetCompany || `Any company in ${companyTrack?.label} (${companyTrack?.examples})`}
- Target Role: ${role?.label} (${yoe} years experience)
- Domain Track: ${domain?.label} (${domain?.tagline})
- Round: ${round?.label} (type: ${round?.type}, target ${round?.durationMin} min)${round?.note ? `\n- Round Hint: ${round.note}` : ''}
- Avoid repeating titles: ${usedTitles.join(', ') || 'None'}`;

  const { data, provider, model, groundingSources, usedWebSearch } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.5,
    maxTokens: 4096,
    useWebSearch: true,
    returnMeta: true,
  });

  const primarySource = groundingSources[0];
  return {
    ok: true,
    engine: `${provider}:${model}`,
    usedWebSearch,
    question: {
      ...data,
      id: data.id || `ai-${Date.now()}`,
      type: round?.type || data.type || 'dsa',
      recency: usedWebSearch ? 'Live Web-Grounded' : '2026 Live AI',
      sourcePlatform: primarySource?.platform || data.sourcePlatform || 'AI Synthesized Report',
      sourceUrl: primarySource?.url || '',
      groundingSources,
      generatedByAi: true,
    },
  };
}

export async function browserGeneratePracticeQuestion({
  topic,
  subTopic,
  difficulty = 'Medium',
  existingTitles = [],
  llmConfig,
}) {
  const validDiffs = ['Beginner', 'Easy', 'Medium', 'Hard'];
  const targetDiff = validDiffs.includes(difficulty) ? difficulty : 'Medium';
  const topicLabel = topic?.fullLabel || topic?.label || 'Software Engineering';
  const targetSubTopic = String(subTopic || '').trim() || 'Core Interview Patterns';

  const systemPrompt = `You are a Staff Software Engineer writing ONE real-world interview practice question modeled on actual 2025–2026 interviews reported on LeetCode Discuss, GeeksforGeeks, Striver/TUF, HelloInterview, ByteByteGo, WorkAt.Tech, AmbitionBox, Glassdoor, TeamBlind, and Reddit.
Return STRICT JSON matching this exact schema:
{
  "title": "Concise crisp interview question title",
  "subTopic": "${targetSubTopic}",
  "difficulty": "${targetDiff}",
  "askedIn": ["Company1", "Company2", "Company3"],
  "sourcePlatform": "LeetCode Discuss | GeeksforGeeks | HelloInterview / ByteByteGo | WorkAt.Tech | TakeUForward (Striver) | InterviewBit | AmbitionBox | Stackademic | Medium",
  "prompt": "Clear markdown problem/concept question (1-3 tight paragraphs, use **bold** and \`code\`)",
  "hint": "1 short interviewer nudge without giving away the entire answer",
  "expectedKeywords": ["kw1", "kw2", "kw3", "kw4", "kw5", "kw6"],
  "modelAnswer": "Crisp, interview-ready answer explaining intuition, trade-offs, and complexity/edge cases",
  "codeSnippet": "Optional short idiomatic code/SQL/Java/JS snippet (empty string if pure conceptual)",
  "followUp": "1 sharp follow-up question interviewers ask next"
}`;

  const userPrompt = `Create ONE high-signal **${targetDiff}** practice question for:
- Topic: ${topicLabel} (${topic?.id || 'dsa'})
- Sub-Topic: ${targetSubTopic}
- Avoid repeating these titles: ${(existingTitles || []).slice(0, 25).join(', ') || 'None'}`;

  const { data, provider, model, groundingSources, usedWebSearch } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.65,
    maxTokens: 2048,
    useWebSearch: true,
    returnMeta: true,
  });

  const primarySource = groundingSources[0];
  return {
    ok: true,
    engine: `${provider}:${model}`,
    usedWebSearch,
    question: {
      id: `p-ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      topic: topic?.id || 'dsa',
      subTopic: String(data.subTopic || targetSubTopic).trim(),
      difficulty: validDiffs.includes(data.difficulty) ? data.difficulty : targetDiff,
      title: String(data.title || `${targetSubTopic} (${targetDiff}) Practice`).trim(),
      prompt: String(data.prompt || '').trim(),
      askedIn: Array.isArray(data.askedIn) && data.askedIn.length ? data.askedIn.slice(0, 5) : ['Top Product Companies'],
      sourcePlatform: primarySource?.platform || data.sourcePlatform || (usedWebSearch ? 'Live Web Search' : 'Live AI'),
      sourceUrl: primarySource?.url || '',
      hint: String(data.hint || '').trim(),
      expectedKeywords: Array.isArray(data.expectedKeywords) ? data.expectedKeywords.slice(0, 8) : [],
      modelAnswer: String(data.modelAnswer || '').trim(),
      codeSnippet: String(data.codeSnippet || '').trim() || undefined,
      followUp: String(data.followUp || '').trim(),
      generatedByAi: true,
    },
  };
}

export async function browserExplainTopic({ topic, depth = 'deep', llmConfig }) {
  const cleanTopic = String(topic || '').trim();
  if (isOffTopicNonSweText(cleanTopic)) {
    throw new Error(OFF_TOPIC_REFUSAL_MSG);
  }
  const systemPrompt = `You are the world's clearest, warmest Staff Software Engineer teacher inside PrepLoop (a STRICTLY software-engineering interview prep platform).

STRICT SCOPE RULE (MUST CHECK FIRST):
- ONLY explain topics directly related to Software Engineering, Computer Science, DSA, Algorithms, System Design (HLD/LLD), Databases, Operating Systems, Computer Networks, Distributed Systems, Backend/Frontend/Full-Stack Engineering, DevOps/Cloud, Security, Programming Languages, Frameworks, or ML/AI Engineering.
- If the user asks about ANY non-software-engineering topic (medical, health, sexual/adult, relationships, politics, religion, finance/investing, sports, entertainment, cooking, travel, general life advice), DO NOT explain it at all! Immediately return ONLY:
  {"offTopic": true, "reason": "PrepLoop Explain is strictly for software engineering and computer science topics. Try a topic like Consistent Hashing, Database Indexing, Kafka, or Virtual Threads."}

Otherwise, teach the SWE topic in VERY simple, plain English — like explaining to a smart beginner — while delivering rich interview depth (${depth}).
Return STRICT JSON matching this exact schema (do NOT wrap inside "guide" or "data"):
{
  "title": "Clean topic title",
  "category": "e.g. System Design · Backend | DSA | Java | Spring Boot",
  "simpleSummary": "2-3 ultra-simple plain English sentences with ZERO jargon",
  "analogy": {
    "title": "Short vivid analogy title",
    "story": "4-6 sentence everyday real-world story that makes the concept instantly click"
  },
  "corePrinciples": ["Key principle 1 (plain English)", "Key principle 2", "Key principle 3"],
  "mentalModel": ["Step 1: how to think about it", "Step 2: ...", "Step 3: ..."],
  "visualSteps": [
    {
      "title": "1. Step name",
      "caption": "Clear plain English narration of what happens in this animated frame",
      "badge": "Short tag",
      "nodes": [
        { "id": "n1", "label": "Short label", "sub": "Short subtext", "state": "active" },
        { "id": "n2", "label": "Short label", "sub": "Short subtext", "state": "ok" },
        { "id": "n3", "label": "Short label", "sub": "Short subtext", "state": "idle" },
        { "id": "n4", "label": "Short label", "sub": "Short subtext", "state": "idle" }
      ],
      "activeEdge": ["n1", "n2"]
    }
  ],
  "deepDive": [
    { "heading": "How it really works under the hood", "body": "Rich clear explanation (use **bold** and \`code\`)" },
    { "heading": "Key trade-offs & performance", "body": "Concrete numbers, pros, cons, and scaling limits" },
    { "heading": "Real-world architecture & failure modes", "body": "How companies actually deploy this and what breaks" }
  ],
  "realWorldUses": ["Real product/system example 1", "Real product/system example 2", "Real product/system example 3"],
  "traps": ["Common interview mistake 1", "Common mistake 2", "Common mistake 3"],
  "followUps": ["Likely interviewer follow-up 1 + crisp answer", "Likely follow-up 2 + crisp answer"],
  "whenToAvoid": "2 concise sentences explaining when NOT to use this and what to pick instead",
  "code": {
    "pseudocode": "Clear readable pseudocode",
    "cpp": "Short idiomatic C++ example",
    "java": "Short idiomatic Java example",
    "python": "Short idiomatic Python example",
    "javascript": "Short idiomatic JavaScript example",
    "go": "Short idiomatic Go example"
  }
}
Provide 5 to 6 visualSteps (each with 3-4 concise nodes) so the animation tells a complete story.`;

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt: `Teach me this topic deeply in very simple plain English with a real-world analogy, mental model, step-by-step animated diagram, deep breakdown, interview traps, follow-ups, and multi-language code:\n\nTopic: ${cleanTopic}`,
    temperature: 0.35,
    maxTokens: 6000,
    returnMeta: true,
  });

  if (data?.offTopic === true) {
    throw new Error(
      data.reason ||
        'PrepLoop Explain is strictly for software engineering topics (DSA, System Design, LLD, Java, Spring Boot, Backend, Frontend, Databases, OS, Networking, DevOps, ML/AI).'
    );
  }

  const unwrapped = data?.guide || data?.topicGuide || data?.data || data?.result || data || {};
  return {
    ok: true,
    engine: `${provider}:${model}`,
    guide: { id: `ai-topic-${Date.now()}`, ...unwrapped, title: unwrapped.title || cleanTopic, generatedByAi: true },
  };
}

export async function browserExplainDsa({ question, focusApproach = '', extraExample = false, customInput = '', llmConfig }) {
  const cleanQ = String(question || '').trim();
  if (isOffTopicNonSweText(cleanQ)) {
    throw new Error(OFF_TOPIC_REFUSAL_MSG);
  }
  const cleanFocus = String(focusApproach || '').trim();
  const cleanCustomInput = String(customInput || '').trim();
  let systemPrompt;
  let userPrompt;
  let maxTokens = 7500;

  if (cleanFocus && extraExample) {
    maxTokens = 4500;
    systemPrompt = `You are a master DSA visual teacher. Trace the specified algorithm accurately by hand and generate ONE exact dry-run example.
Return STRICT JSON: { "example": { "label": "Example", "inputText": "...", "outputText": "...", "visualType": "array | linkedlist", "array": [1,2,3], "steps": [{ "actionTitle": "Short title", "line": { "pseudocode": 1, "cpp": 2, "java": 2, "python": 2, "javascript": 2, "go": 2 }, "narration": "...", "pointers": { "i": 0 }, "states": { "0": "active" }, "vars": { "i": 0 }, "auxTitle": "State", "auxItems": ["item"] }] } }
Provide 6-10 accurate steps. Every variable and pointer MUST match the narration. Use ONLY states: "active", "visited", "match", "discard".`;
    userPrompt = cleanCustomInput
      ? `Problem: ${cleanQ}\nApproach: ${cleanFocus}\nUser Custom Input: ${cleanCustomInput}\n\nTrace this EXACT custom input step-by-step with 6-10 accurate frames.`
      : `Problem: ${cleanQ}\nApproach: ${cleanFocus}\n\nGenerate one new distinct edge-case dry-run example with 6-9 detailed steps.`;
  } else if (cleanFocus) {
    maxTokens = 6500;
    systemPrompt = `You are a master DSA visual teacher. Produce a DEEP explanation, 6-language code, and 2 animated dry-run examples for ONE specific approach.
Return STRICT JSON: { "approach": { "name": "${cleanFocus}", "tier": "brute | better | optimal", "time": "O(...)", "space": "O(...)", "intuition": "...", "howItWorks": ["..."], "whyItWorks": "...", "tradeoffs": "...", "code": { "pseudocode": "...", "cpp": "...", "java": "...", "python": "...", "javascript": "...", "go": "..." }, "examples": [{ "label": "Example 1: Standard", "inputText": "...", "outputText": "...", "visualType": "array | linkedlist", "array": [2,7,11], "steps": [{ "line": { "pseudocode": 1, "cpp": 2, "java": 2, "python": 2, "javascript": 2, "go": 2 }, "narration": "...", "pointers": { "i": 0 }, "states": { "0": "active" }, "vars": { "i": 0 }, "auxTitle": "State", "auxItems": ["item"] }] }] } }
Produce 2 examples with 6-9 detailed steps each.`;
    userPrompt = `Problem: ${cleanQ}\nFocus Approach: ${cleanFocus}\n\nProvide complete theory, 6-language code, and 2 detailed animated dry-run examples for "${cleanFocus}".`;
  } else {
    systemPrompt = `You are a master DSA visual teacher inside PrepLoop (a STRICTLY software-engineering interview prep platform).

STRICT SCOPE RULE (MUST CHECK FIRST):
- ONLY explain DSA, algorithms, data structures, or coding interview problems.
- If the user asks about ANY non-software-engineering topic (medical, health, sexual/adult, relationships, politics, religion, finance, sports, entertainment, cooking, trivia), DO NOT explain it! Immediately return ONLY:
  {"offTopic": true, "reason": "PrepLoop DSA Animator is strictly for coding and algorithm problems. Try a problem like Container With Most Water, Two Sum, or Reverse Linked List."}

Otherwise produce RICH theory, multiple selectable approaches (Brute Force -> Optimal), where EVERY approach has its OWN 6-language code and animated dry-run examples!
Return STRICT JSON with this exact structure (do NOT wrap inside "lesson" or "data"):
{
  "title": "Concise problem title",
  "difficulty": "Easy | Medium | Hard",
  "pattern": "e.g. Two Pointers · Linked List",
  "plainEnglish": "Clear 2-4 sentence plain-English breakdown",
  "realWorldAnalogy": "Vivid 3-4 sentence everyday analogy",
  "keyInsight": "The single Aha! insight (2-3 sentences)",
  "mentalModel": ["Step 1", "Step 2", "Step 3", "Step 4"],
  "constraints": ["constraint 1", "constraint 2"],
  "edgeCases": ["edge case 1", "edge case 2", "edge case 3"],
  "complexityNotes": "Why Brute Force vs Optimal Time & Space complexities hold",
  "interviewTips": ["tip 1", "tip 2"],
  "followUps": ["follow-up + answer"],
  "approaches": [
    {
      "name": "Brute Force",
      "tier": "brute",
      "time": "O(M * N)",
      "space": "O(1)",
      "intuition": "Clear 2-3 sentence idea",
      "howItWorks": ["Step 1", "Step 2", "Step 3"],
      "whyItWorks": "Short correctness invariant",
      "tradeoffs": "Pros & cons",
      "code": { "pseudocode": "...", "cpp": "...", "java": "...", "python": "...", "javascript": "...", "go": "..." },
      "examples": [{ "label": "Example 1: Brute Force Trace", "inputText": "...", "outputText": "...", "visualType": "array | linkedlist", "array": [2,7,11], "steps": [{ "line": { "pseudocode": 1, "cpp": 2, "java": 2, "python": 2, "javascript": 2, "go": 2 }, "narration": "...", "pointers": { "i": 0 }, "states": { "0": "active" }, "vars": { "i": 0 }, "auxTitle": "Check", "auxItems": ["comparing"] }] }]
    },
    {
      "name": "Optimal",
      "tier": "optimal",
      "time": "O(M + N)",
      "space": "O(1)",
      "intuition": "Clear 2-3 sentence idea",
      "howItWorks": ["Step 1", "Step 2", "Step 3"],
      "whyItWorks": "Proof / invariant",
      "tradeoffs": "Pros & cons",
      "code": { "pseudocode": "...", "cpp": "...", "java": "...", "python": "...", "javascript": "...", "go": "..." },
      "examples": [{ "label": "Example 1: Standard", "inputText": "...", "outputText": "...", "visualType": "array | linkedlist", "array": [2,7,11], "steps": [] }, { "label": "Example 2: Edge Case", "inputText": "...", "outputText": "...", "visualType": "array | linkedlist", "array": [1,2], "steps": [] }]
    }
  ]
}
Include AT LEAST Brute Force + Optimal (and Better if applicable). Give EVERY approach its OWN code (6 languages) AND examples with 5-7 steps. For linked lists set visualType="linkedlist" and cell labels <= 7 chars.`;
    userPrompt = `Explain deeply in plain English with rich theory, selectable Brute Force -> Optimal approaches (each with its OWN 6-language code & animated dry-run steps!) for this DSA problem:\n\n${cleanQ}`;
  }

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.3,
    maxTokens,
    returnMeta: true,
  });

  if (data?.offTopic === true) {
    throw new Error(
      data.reason ||
        'PrepLoop DSA Animator is strictly for software engineering, coding, and algorithm problems.'
    );
  }

  if (cleanFocus && extraExample) {
    return { ok: true, engine: `${provider}:${model}`, example: data?.example || data?.data?.example || data };
  }
  if (cleanFocus) {
    return { ok: true, engine: `${provider}:${model}`, approach: data?.approach || data?.data?.approach || data };
  }

  const unwrapped = data?.lesson || data?.dsaLesson || data?.data || data?.result || data || {};
  return {
    ok: true,
    engine: `${provider}:${model}`,
    lesson: { id: `ai-dsa-${Date.now()}`, ...unwrapped, title: unwrapped.title || unwrapped.name || cleanQ.slice(0, 70), generatedByAi: true },
  };
}

export async function browserGenerateSolution({ question, language = 'javascript', role, domain, llmConfig }) {
  const systemPrompt = `You are a Staff Software Engineer writing a clean, optimal, interview-ready complete solution.
Return STRICT JSON matching this exact schema:
{
  "timeComplexity": "e.g. O(N log N) or p95 < 150ms",
  "spaceComplexity": "e.g. O(N) or Redis + Postgres",
  "summary": "2-3 sentence intuition and optimal approach explanation",
  "code": "COMPLETE working, idiomatic, bug-free solution in ${language} (or crisp architecture blueprint if HLD/behavioral)",
  "edgeCases": ["edge case 1", "edge case 2", "edge case 3"],
  "followUpAnswers": ["concise answer to likely interviewer follow-up 1", "follow-up 2"]
}`;

  const userPrompt = `Role: ${role?.label || 'Software Engineer'} | Domain: ${domain?.label || 'Engineering'}
Target Language: ${language}
Question: ${question?.title}
${question?.prompt}
Constraints: ${(question?.constraints || []).join('; ')}
Follow-ups: ${(question?.followUps || []).join('; ')}`;

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.2,
    maxTokens: 2400,
    returnMeta: true,
  });

  return { ok: true, engine: `${provider}:${model}`, language, solution: data };
}

export async function browserFollowUp({ role, yoe, domain, companyTrack, round, question, writtenAnswer, code, language, followUpHistory = [], llmConfig }) {
  const systemPrompt = `You are a sharp, fair senior interviewer conducting a written + code mock interview for a software engineer.
Inspect the candidate's actual written answer and code carefully. Ask ONE high-signal, concise follow-up question probing a bug, edge case, complexity issue, or scaling trade-off. Do NOT give away the solution.
Return STRICT JSON:
{
  "question": "Single focused interviewer follow-up question",
  "focusArea": "2-4 word focus tag",
  "rationale": "1 sentence on what you noticed in their submission"
}`;

  const priorThread = followUpHistory
    .map((f, i) => `Follow-up ${i + 1}: ${f.question}\nCandidate: ${f.answer}`)
    .join('\n\n');

  const userPrompt = `Role: ${role?.label} (${yoe} yrs) | Domain: ${domain?.label} | Style: ${companyTrack?.label}
Round: ${round?.label}
Problem: ${question?.title}
${question?.prompt}

Candidate Written Answer:
${writtenAnswer || '(empty)'}

Candidate Code (${language || 'unspecified'}):
${code || '(empty)'}

Previous Follow-ups:
${priorThread || '(none yet)'}`;

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.4,
    maxTokens: 500,
    returnMeta: true,
  });

  return {
    question: data.question,
    focusArea: data.focusArea || 'Deep-Dive Probe',
    rationale: data.rationale || '',
    engine: `${provider}:${model}`,
  };
}

export async function browserCheckApproach({ role, yoe, domain, round, question, approach = '', llmConfig }) {
  const systemPrompt = `You are a sharp, encouraging senior software engineering interviewer reviewing a candidate's PLANNED APPROACH.
In modern interviews, strong engineering reasoning matters far more than typing boilerplate syntax. If the approach covers the majority of core invariants, complexity, edge cases, and trade-offs, mark it "solid" with label "Solid Approach — Enough to Pass" and reassure them that coding is optional.
Be honest and specific: point out wrong complexity, missing invariants, or unhandled edge cases WITHOUT spoiling the complete solution code.
Return STRICT JSON:
{
  "verdict": "solid | partial | needs_work",
  "label": "Solid Approach — Enough to Pass | Getting Close | Needs More Detail",
  "summary": "1-2 concise sentences evaluating whether their approach covers enough to pass on its own",
  "goodPoints": ["specific strength 1", "strength 2"],
  "missingPoints": ["specific gap/risk 1", "gap 2"],
  "hint": "1 concise non-spoiling nudge (or note they can finish without coding if solid)"
}`;

  const userPrompt = `Role: ${role?.label || 'SDE'} (${yoe || 2} YoE) | Domain: ${domain?.label || 'Engineering'}
Round: ${round?.label || round?.type || 'Coding'}
Problem: ${question?.title}
${question?.prompt}
Constraints: ${(question?.constraints || []).join('; ')}

Candidate Planned Approach:
${approach || '(empty)'}`;

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.25,
    maxTokens: 700,
    returnMeta: true,
  });

  return {
    verdict: ['solid', 'partial', 'needs_work'].includes(data.verdict) ? data.verdict : 'partial',
    label: data.label || 'Approach Reviewed',
    summary: data.summary || '',
    goodPoints: Array.isArray(data.goodPoints) ? data.goodPoints.slice(0, 3) : [],
    missingPoints: Array.isArray(data.missingPoints) ? data.missingPoints.slice(0, 3) : [],
    hint: data.hint || '',
    engine: `${provider}:${model}`,
  };
}

export async function browserEvaluateRound({
  role,
  yoe,
  domain,
  companyTrack,
  round,
  rubricWeights = [],
  question,
  writtenAnswer,
  code,
  language,
  diagramNotes,
  followUpHistory = [],
  hintsUsed = 0,
  elapsedSeconds = 0,
  llmConfig,
}) {
  const rubricList = rubricWeights.map((w) => `- ${w.key} (${w.label}, weight ${w.weight}%)`).join('\n');
  const systemPrompt = `You are a calibrated hiring-committee interviewer judging a modern software engineering mock interview round.
Use APPROACH-FIRST grading (matching modern AI-era interviews): engineering reasoning, invariants, complexity, trade-offs, and edge cases carry the highest weight — typing full boilerplate code is OPTIONAL.
- If the candidate explains a sound approach covering the majority of core concepts, complexity, and edge cases — even with minimal, partial, or NO code — award a passing score (Hire / Strong Hire, 7.2–9.0+) and do NOT penalize them for skipping syntax/code.
- If they did write code, review it for bugs as bonus verification signal.
- Only score low (1–4) when the core approach/reasoning itself is missing, thin, or fundamentally flawed. Do NOT inflate genuinely weak answers.

Return STRICT JSON matching this exact schema:
{
  "overallScore": 7.4,
  "verdict": "Strong Hire | Hire | Lean Hire | Lean No Hire | No Hire",
  "summary": "2-3 sentence calibrated assessment explaining the score",
  "rubricBreakdown": [
    { "key": "matching_key", "label": "matching label", "weight": 30, "score": 7.5, "note": "Specific evidence from candidate answer" }
  ],
  "strengths": ["specific strength 1", "specific strength 2"],
  "gaps": ["specific gap / bug 1", "specific gap 2"],
  "improvements": ["concrete actionable improvement 1", "improvement 2", "improvement 3"],
  "codeReview": "Specific review of bugs, edge cases, complexity, and idiomatic quality (or design notes review)",
  "followUpPerformance": "How well the candidate handled the interviewer's follow-up probes",
  "referenceApproach": "Crisp optimal solution / architecture blueprint"
}`;

  const thread = followUpHistory.map((f, i) => `Q${i + 1}: ${f.question}\nA${i + 1}: ${f.answer}`).join('\n\n');
  const userPrompt = `Role: ${role?.label} (${yoe} YoE)
Domain: ${domain?.label}
Company Track: ${companyTrack?.label}
Round: ${round?.label} (type: ${round?.type})
Elapsed: ${Math.round(elapsedSeconds / 60)} min / Target ${round?.durationMin} min
Hints Used: ${hintsUsed}

Rubric Dimensions (0.0–10.0 each, keep exact keys/labels/weights):
${rubricList}

Question: ${question?.title}
${question?.prompt}

=== CANDIDATE WRITTEN ANSWER ===
${writtenAnswer || '(empty)'}

=== CANDIDATE CODE (${language || 'unspecified'}) ===
${code || '(empty)'}

=== ARCHITECTURE / DIAGRAM SCRATCHPAD ===
${diagramNotes || '(none)'}

=== FOLLOW-UP Q&A ===
${thread || '(none)'}`;

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.25,
    maxTokens: 2200,
    returnMeta: true,
  });

  return { ...data, engine: `${provider}:${model}` };
}

export async function browserEvaluateFinal({ session, roundEvaluations = [], llmConfig }) {
  const systemPrompt = `You are the Hiring Committee Chair reviewing a completed multi-round software engineering interview loop.
Return STRICT JSON matching this exact schema:
{
  "overallScore": 74,
  "scoreOutOf10": 7.4,
  "verdict": "Strong Hire | Hire | Lean Hire | Lean No Hire | No Hire",
  "calibratedLevel": "e.g. Meets SDE-2 Hiring Bar / Performing at SDE-1 Bar",
  "executiveSummary": "3-4 sentence hiring committee debrief",
  "topStrengths": ["strength 1", "strength 2", "strength 3"],
  "criticalGaps": ["gap 1", "gap 2", "gap 3"],
  "competencyScores": [{"label": "Dimension", "score": 7.5}],
  "sevenDayPlan": [
    {"day": "Day 1–2", "focus": "Focus area", "action": "Concrete exercise"}
  ]
}`;

  const roundsSummary = roundEvaluations
    .map(
      (r) =>
        `Round ${r.roundNumber}: ${r.roundLabel} — Score: ${r.overallScore}/10 (${r.verdict})\nSummary: ${r.summary}\nStrengths: ${(r.strengths || []).join('; ')}\nGaps: ${(r.gaps || []).join('; ')}`
    )
    .join('\n\n');

  const userPrompt = `Candidate Target: ${session?.roleLabel} (${session?.yoe} YoE)
Domain: ${session?.domainLabel}
Company Track: ${session?.companyTrackLabel}

Round Results:
${roundsSummary}`;

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.3,
    maxTokens: 1600,
    returnMeta: true,
  });

  return { ...data, engine: `${provider}:${model}` };
}

export async function browserReviewResume({
  resumeText = '',
  extractedLinks = [],
  fileName = '',
  pageCount = null,
  role,
  yoe = 0,
  domain,
  companyTrack,
  companyName = '',
  jdText = '',
  llmConfig,
}) {
  const targetCompany = companyName?.trim() || companyTrack?.label || 'Top Product Tech';
  const linksNote = Array.isArray(extractedLinks) && extractedLinks.length
    ? `\n\n=== EXTRACTED EMBEDDED LINKS (DO NOT TREAT AS MISSING!) ===\n${extractedLinks.join('\n')}`
    : '';
  const jdNote = String(jdText || '').trim()
    ? `\n\n=== TARGET JOB DESCRIPTION (CALIBRATE KEYWORDS & FIT AGAINST THIS) ===\n${String(jdText).trim().slice(0, 6000)}`
    : '';
  const systemPrompt = `You are a Principal / Staff Software Engineer reviewing a candidate's resume in a real hiring screen.
Be candid, sharp, calibrated, and genuinely helpful — just like a senior developer giving honest feedback to a mentee.
Calibrate strictly for ${role?.label || 'SDE'} (${yoe} YoE), Domain: ${domain?.label || 'General SDE'}, Target: ${targetCompany}.
- For SWE Intern / Entry-Level: care about real built projects, CS fundamentals, GitHub/live demos, clarity, and ownership (do NOT expect multi-team architecture).
- For SDE-1: care about production delivery, clean code/testing, debugging, APIs, and measurable outcomes.
- For SDE-2 / SDE-3 / Staff+: care about system design, scale/latency/reliability metrics, trade-offs, technical leadership, RFCs, mentoring, and cost/business impact.

Return STRICT JSON matching this exact schema:
{
  "overallScore": 7.2,
  "scoreOutOf100": 72,
  "verdict": "Strong Shortlist | Shortlist | Borderline | Needs Rework | Reject at Screen",
  "targetLabel": "${role?.label || 'SDE'} · ${domain?.label || 'General SDE'} (${yoe} YoE)",
  "seniorTakeaway": "2-3 candid sentences as a senior engineer doing a 30-second screen",
  "rubricBreakdown": [
    { "key": "impact", "label": "Impact & Metrics", "weight": 25, "score": 7.0, "note": "Specific evidence from resume" },
    { "key": "tech_depth", "label": "${domain?.shortLabel || 'Domain'} Stack & Depth", "weight": 20, "score": 7.5, "note": "Specific evidence" },
    { "key": "role_fit", "label": "${role?.shortLabel || 'Role'} Level Calibration", "weight": 20, "score": 7.0, "note": "Specific evidence" },
    { "key": "projects", "label": "Projects & Production Signal", "weight": 15, "score": 7.0, "note": "Specific evidence" },
    { "key": "structure", "label": "Structure, Scannability & ATS", "weight": 10, "score": 7.5, "note": "Specific evidence" },
    { "key": "proof", "label": "Proof & Links (GitHub / Live)", "weight": 10, "score": 6.5, "note": "Specific evidence" }
  ],
  "strengths": ["specific strength referencing actual resume content", "strength 2", "strength 3"],
  "redFlags": ["honest red flag / weak bullet / missing signal", "red flag 2"],
  "improvements": [
    {
      "priority": "High",
      "title": "Concrete improvement title",
      "detail": "Actionable advice tailored to this candidate's actual resume",
      "exampleBefore": "Exact weak bullet quoted from resume (or empty string)",
      "exampleAfter": "Stronger senior-dev rewritten bullet with metric placeholder if needed"
    }
  ],
  "missingKeywords": ["high-value keyword 1", "keyword 2"],
  "matchedKeywords": ["detected strong skill 1", "skill 2"]
}`;

  const userPrompt = `Target Role: ${role?.label || 'SDE'} (${yoe} YoE)
Domain: ${domain?.label || 'General SDE'} (${domain?.tagline || ''})
Hiring Style / Company: ${targetCompany}
Resume File: ${fileName || 'Pasted Resume'}${pageCount ? ` (${pageCount} pages)` : ''}

=== RESUME TEXT ===
${String(resumeText || '').slice(0, 18000)}${linksNote}${jdNote}`;

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.25,
    maxTokens: 2400,
    returnMeta: true,
  });

  return {
    ...data,
    fileName: fileName || 'Pasted Resume',
    pageCount,
    engine: `${provider}:${model}`,
  };
}

export async function browserImproveResume({
  resumeText = '',
  extractedLinks = [],
  fileName = '',
  pageCount = null,
  role,
  yoe = 0,
  domain,
  companyTrack,
  companyName = '',
  jdText = '',
  llmConfig,
}) {
  const targetCompany = companyName?.trim() || companyTrack?.label || 'Top Product Tech';
  const linksNote = Array.isArray(extractedLinks) && extractedLinks.length
    ? `\n\n=== EXTRACTED EMBEDDED LINKS (KEEP ALL OF THESE VERBATIM!) ===\n${extractedLinks.join('\n')}`
    : '';
  const jdNote = String(jdText || '').trim()
    ? `\n\n=== TARGET JOB DESCRIPTION (PRIORITIZE RELEVANT EXPERIENCE & KEYWORDS WITHOUT FABRICATING!) ===\n${String(jdText).trim().slice(0, 6000)}`
    : '';
  const systemPrompt = `You are a Principal Software Engineer & elite resume editor rewriting a candidate's resume to score as close to 100/100 as possible for ${role?.label || 'SDE'} (${yoe} YoE), Domain: ${domain?.label || 'General SDE'}, Target: ${targetCompany}.
CRITICAL RULES:
1. NEVER remove, drop, or replace ANY existing URL/link (GitHub, LinkedIn, Portfolio, LeetCode, Codeforces, project demos, email, etc.)! Copy EVERY link verbatim into header.links (or projects[].link for project-specific URLs).
2. NEVER fabricate fake employers, degrees, projects, skills, or numbers!
3. Rewrite every weak bullet into crisp Action + Technical Detail + Outcome format. Where a real number/metric is missing, insert a clear bracketed placeholder like [add metric: e.g., -X% latency] so the user fills in their true stat.
4. Strip passive phrases ("worked on", "responsible for", "helped with") and fluff buzzwords.
5. Format cleanly into standard ATS single-column sections.

Return STRICT JSON matching this exact schema:
{
  "structured": {
    "header": { "name": "Candidate Name", "contactLine": "email | phone", "links": ["preserve EVERY original URL verbatim"] },
    "summary": "Crisp 2-line senior-calibrated summary matching target role & domain",
    "skills": [
      { "category": "Languages", "items": ["..."] },
      { "category": "Frameworks & Systems", "items": ["..."] },
      { "category": "Tools & Cloud", "items": ["..."] }
    ],
    "experience": [
      { "role": "Title", "company": "Company", "dates": "Dates", "location": "", "bullets": ["Strong action-verb bullet..."] }
    ],
    "projects": [
      { "name": "Project Name", "techStack": "Stack", "link": "original project URL if any", "bullets": ["Strong technical bullet..."] }
    ],
    "education": [
      { "school": "University", "degree": "Degree", "dates": "Dates", "details": "GPA / Coursework" }
    ]
  },
  "changesApplied": ["specific improvement 1", "improvement 2", "improvement 3"],
  "placeholdersToFill": ["specific [bracketed] item for user to confirm with real info"],
  "beforeScore": 62,
  "afterScore": 93,
  "targetScoreNote": "1 concise sentence explaining how filling any placeholders brings it to 98-100/100"
}`;

  const userPrompt = `Target Role: ${role?.label || 'SDE'} (${yoe} YoE)
Domain: ${domain?.label || 'General SDE'} (${domain?.tagline || ''})
Hiring Style / Company: ${targetCompany}
Resume File: ${fileName || 'Pasted Resume'}${pageCount ? ` (${pageCount} pages)` : ''}

=== ORIGINAL RESUME ===
${String(resumeText || '').slice(0, 18000)}${linksNote}${jdNote}`;

  const { data, provider, model } = await callBrowserLLMJson({
    llmConfig,
    systemPrompt,
    userPrompt,
    temperature: 0.25,
    maxTokens: 3200,
    returnMeta: true,
  });

  // Safety net: ensure ZERO extracted links were dropped by the model
  const outHeaderLinks = Array.isArray(data?.structured?.header?.links) ? [...data.structured.header.links] : [];
  const existingBlob = JSON.stringify(data?.structured || {}).toLowerCase();
  for (const link of extractedLinks || []) {
    const clean = String(link || '').replace(/^mailto:/i, '').trim();
    const norm = clean.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
    if (norm && !existingBlob.includes(norm)) {
      outHeaderLinks.push(clean);
    }
  }

  return {
    ...data,
    structured: {
      ...(data?.structured || {}),
      header: {
        ...(data?.structured?.header || {}),
        links: outHeaderLinks,
      },
    },
    engine: `${provider}:${model}`,
  };
}

