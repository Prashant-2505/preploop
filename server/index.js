import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { callLLMJson, DEFAULT_MODELS, getEnvProviders, resolveLLMConfig } from './llm.js';
import { fallbackCheckApproach, fallbackEvaluateFinal, fallbackEvaluateRound, fallbackFollowUp } from './evaluatorFallback.js';
import { fallbackImproveResume, fallbackReviewResume } from './resumeFallback.js';
import { isOffTopicNonSweText, OFF_TOPIC_REFUSAL_MSG } from '../src/utils/explainScopeGuard.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const DIST_DIR = path.join(__dirname, '..', 'dist');

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.use(cors());
app.use(express.json({ limit: '2mb' }));

async function readSessions() {
  try {
    const raw = await fs.readFile(SESSIONS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeSessions(sessions) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2), 'utf8');
}

// Health + available server-side LLM providers (never exposes keys)
app.get('/api/health', (_req, res) => {
  const envProviders = getEnvProviders();
  res.json({
    ok: true,
    envProviders,
    defaultModels: DEFAULT_MODELS,
    liveEnvAvailable: Object.values(envProviders).some(Boolean),
  });
});

// Test user-supplied or env LLM configuration
app.post('/api/test-llm', async (req, res) => {
  const config = resolveLLMConfig(req.body?.llmConfig);
  if (config.provider === 'demo') {
    return res.status(400).json({
      ok: false,
      error: 'No API key found for the selected provider. Enter a key or set GEMINI_API_KEY / OPENAI_API_KEY / ANTHROPIC_API_KEY.',
    });
  }
  try {
    const result = await callLLMJson({
      config,
      systemPrompt: 'Respond with a tiny JSON confirmation object.',
      userPrompt: 'Return {"ok": true, "greeting": "connected"}.',
      temperature: 0,
      maxTokens: 120,
    });
    res.json({ ok: true, provider: config.provider, model: config.model, source: config.source, result });
  } catch (err) {
    res.status(502).json({ ok: false, provider: config.provider, error: err.message });
  }
});

// Research and build a company-specific multi-round interview loop using AI + live web search grounding
app.post('/api/interview/generate-loop', async (req, res) => {
  const { role, yoe, domain, companyTrack, companyName, llmConfig } = req.body || {};
  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.status(400).json({
      ok: false,
      error: 'Live AI API key is required to research custom company interview loops.',
    });
  }

  try {
    const targetLabel = companyName?.trim() || companyTrack?.label || 'Top Product Tech Company';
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
Provide 3 to 5 rounds matching the role level (${role?.label}, ${yoe} YoE) and domain (${domain?.label}).${['sde1', 'sde2', 'sde3'].includes(role?.id) ? ' MUST include at least one High-Level Design (system_design) round because HLD is mandatory for SDE-1, SDE-2, and SDE-3.' : ''} Never invent fake URLs — leave url empty string if you don't have a verified URL.`;

    const userPrompt = `Find the real reported interview round structure (Round 1, Round 2, Round 3, etc.) for:
- Company: ${targetLabel}
- Style Track: ${companyTrack?.label} (${companyTrack?.examples})
- Role: ${role?.label} (${yoe} years experience)
- Domain: ${domain?.label} (${domain?.tagline})

Search across ${allSourcesList} for recent 2025–2026 reports.`;

    const { data, groundingSources, usedWebSearch } = await callLLMJson({
      config,
      systemPrompt,
      userPrompt,
      temperature: 0.3,
      maxTokens: 1600,
      useWebSearch: true,
      returnMeta: true,
    });

    const isHldReq = ['sde1', 'sde2', 'sde3'].includes(role?.id);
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

    const mergedSources = groundingSources.length > 0 ? groundingSources : (data.sources || []).filter((s) => s.url);

    res.json({
      ok: true,
      engine: `${config.provider}:${config.model}`,
      usedWebSearch,
      blueprint: {
        ...data,
        rounds: finalRounds,
        company: data.company || targetLabel,
        sources: mergedSources,
        generatedByAi: true,
      },
    });
  } catch (err) {
    console.error(`[generate-loop] ${config.provider}:${config.model} failed:`, err.message);
    res.status(502).json({ ok: false, error: err.message });
  }
});

// Generate a fresh, source-grounded real-world style question using Live AI (+ Gemini web search when available)
app.post('/api/interview/generate-question', async (req, res) => {
  const { role, yoe, domain, companyTrack, companyName, round, usedTitles = [], llmConfig } = req.body || {};
  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.status(400).json({
      ok: false,
      error: 'Live AI API key is required to generate fresh custom questions.',
    });
  }

  try {
    const targetCompany = companyName?.trim() || '';
    const allSourcesList = 'LeetCode Discuss, GeeksforGeeks, Coding Ninjas / Naukri Code360, AmbitionBox, TakeUForward (Striver), InterviewBit, WorkAt.Tech, Glassdoor, TeamBlind, Reddit (r/developersIndia / r/cscareerquestions), HelloInterview / ByteByteGo, GreatFrontEnd / BigFrontEnd, and Medium';
    const systemPrompt = `You are a Staff Software Engineer designing realistic mock interview questions modeled on ACTUAL recently reported 2025–2026 interview experiences from ${allSourcesList}.
Paraphrase and write a complete, crisp, ready-to-solve prompt inspired by real reported questions (never copy huge walls of copyrighted text verbatim).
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

    const userPrompt = `Search recent real reported interview questions from ${allSourcesList}, then craft ONE complete interview question for:
- Target Company: ${targetCompany || `Any company in ${companyTrack?.label} (${companyTrack?.examples})`}
- Target Role: ${role?.label} (${yoe} years experience)
- Domain Track: ${domain?.label} (${domain?.tagline})
- Round: ${round?.label} (type: ${round?.type}, target ${round?.durationMin} min)${round?.note ? `\n- Round Hint from Reported Loop: ${round.note}` : ''}
- Avoid repeating these titles: ${usedTitles.join(', ') || 'None'}`;

    const { data: generated, groundingSources, usedWebSearch } = await callLLMJson({
      config,
      systemPrompt,
      userPrompt,
      temperature: 0.5,
      maxTokens: 4096,
      useWebSearch: true,
      returnMeta: true,
    });

    const primarySource = groundingSources[0];
    res.json({
      ok: true,
      engine: `${config.provider}:${config.model}`,
      usedWebSearch,
      question: {
        ...generated,
        id: generated.id || `ai-${Date.now()}`,
        type: round?.type || generated.type || 'dsa',
        askedInCompanies: Array.isArray(generated.askedInCompanies) && generated.askedInCompanies.length > 0
          ? generated.askedInCompanies
          : targetCompany ? [targetCompany] : [],
        recency: usedWebSearch ? 'Live Web-Grounded' : '2026 Live AI',
        sourcePlatform: primarySource?.platform || generated.sourcePlatform || 'AI Synthesized Report',
        sourceUrl: primarySource?.url || '',
        groundingSources,
        generatedByAi: true,
      },
    });
  } catch (err) {
    console.error(`[generate-question] ${config.provider}:${config.model} failed:`, err.message);
    res.status(502).json({ ok: false, error: err.message });
  }
});

// Generate a topic/sub-topic/difficulty-specific practice question via Live AI
app.post('/api/practice/generate-question', async (req, res) => {
  const { topic, subTopic, difficulty = 'Medium', existingTitles = [], llmConfig } = req.body || {};
  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.status(400).json({
      ok: false,
      error: 'Connect a free Gemini, Groq, OpenRouter, OpenAI, or Claude API key in AI Settings to generate custom practice questions.',
    });
  }

  const validDiffs = ['Beginner', 'Easy', 'Medium', 'Hard'];
  const targetDiff = validDiffs.includes(difficulty) ? difficulty : 'Medium';
  const topicLabel = topic?.fullLabel || topic?.label || 'Software Engineering';
  const targetSubTopic = String(subTopic || '').trim() || 'Core Interview Patterns';

  try {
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

    const { data: generated, groundingSources, usedWebSearch } = await callLLMJson({
      config,
      systemPrompt,
      userPrompt,
      temperature: 0.65,
      maxTokens: 2048,
      useWebSearch: true,
      returnMeta: true,
    });

    const primarySource = groundingSources[0];
    res.json({
      ok: true,
      engine: `${config.provider}:${config.model}`,
      usedWebSearch,
      question: {
        id: `p-ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        topic: topic?.id || 'dsa',
        subTopic: String(generated.subTopic || targetSubTopic).trim(),
        difficulty: validDiffs.includes(generated.difficulty) ? generated.difficulty : targetDiff,
        title: String(generated.title || `${targetSubTopic} (${targetDiff}) Practice`).trim(),
        prompt: String(generated.prompt || '').trim(),
        askedIn: Array.isArray(generated.askedIn) && generated.askedIn.length ? generated.askedIn.slice(0, 5) : ['Top Product Companies'],
        sourcePlatform: primarySource?.platform || generated.sourcePlatform || (usedWebSearch ? 'Live Web Search' : 'Live AI'),
        sourceUrl: primarySource?.url || '',
        hint: String(generated.hint || '').trim(),
        expectedKeywords: Array.isArray(generated.expectedKeywords) ? generated.expectedKeywords.slice(0, 8) : [],
        modelAnswer: String(generated.modelAnswer || '').trim(),
        codeSnippet: String(generated.codeSnippet || '').trim() || undefined,
        followUp: String(generated.followUp || '').trim(),
        generatedByAi: true,
      },
    });
  } catch (err) {
    console.error(`[practice/generate-question] ${config.provider}:${config.model} failed:`, err.message);
    res.status(502).json({ ok: false, error: err.message });
  }
});

// Explain any SWE / CS / System Design topic in plain English with real-world analogy, animated visual steps & multi-language code
app.post('/api/explain/topic', async (req, res) => {
  const { topic, depth = 'deep', llmConfig } = req.body || {};
  const cleanTopic = String(topic || '').trim();
  if (!cleanTopic) return res.status(400).json({ ok: false, error: 'Please enter a software engineering topic to explain.' });
  if (isOffTopicNonSweText(cleanTopic)) {
    return res.status(400).json({ ok: false, offTopic: true, error: OFF_TOPIC_REFUSAL_MSG });
  }
  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.status(400).json({
      ok: false,
      error: 'Connect a free Gemini, Groq, OpenRouter, OpenAI, or Claude API key in AI Settings to explain any custom topic live.',
    });
  }

  try {
    const systemPrompt = `You are the world's clearest, warmest Staff Software Engineer teacher inside PrepLoop (a STRICTLY software-engineering interview prep platform).

STRICT SCOPE RULE (MUST CHECK FIRST):
- ONLY explain topics directly related to Software Engineering, Computer Science, DSA, Algorithms, System Design (HLD/LLD), Databases, Operating Systems, Computer Networks, Distributed Systems, Backend/Frontend/Full-Stack Engineering, DevOps/Cloud, Security, Programming Languages, Frameworks, or ML/AI Engineering.
- If the user asks about ANY non-software-engineering topic (medical, health, sexual/adult, relationships, politics, religion, finance/investing, sports, entertainment, cooking, travel, general life advice, homework outside CS), DO NOT explain it at all! Immediately return ONLY:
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
        { "id": "n1", "label": "Short label", "sub": "Short subtext", "state": "active | ok | warn | idle" },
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

    const data = await callLLMJson({
      config,
      systemPrompt,
      userPrompt: `Teach me this topic deeply in very simple plain English with a real-world analogy, mental model, step-by-step animated diagram, deep breakdown, interview traps, follow-ups, and multi-language code:\n\nTopic: ${cleanTopic}`,
      temperature: 0.35,
      maxTokens: 6000,
    });

    if (data?.offTopic === true) {
      return res.status(400).json({
        ok: false,
        offTopic: true,
        error:
          data.reason ||
          'PrepLoop Explain is strictly for software engineering topics (DSA, System Design, LLD, Java, Spring Boot, Backend, Frontend, Databases, OS, Networking, DevOps, ML/AI). Please enter a technical engineering topic!',
      });
    }

    const unwrapped = data?.guide || data?.topicGuide || data?.data || data?.result || data || {};
    res.json({
      ok: true,
      engine: `${config.provider}:${config.model}`,
      guide: {
        id: `ai-topic-${Date.now()}`,
        ...unwrapped,
        title: unwrapped.title || cleanTopic,
        generatedByAi: true,
      },
    });
  } catch (err) {
    console.error(`[explain/topic] ${config.provider}:${config.model} failed:`, err.message);
    res.status(502).json({ ok: false, error: err.message });
  }
});

// Explain any DSA question with deep theory, selectable Brute Force -> Optimal approaches, multi-language code & animated dry runs
app.post('/api/explain/dsa', async (req, res) => {
  const { question, focusApproach = '', extraExample = false, customInput = '', llmConfig } = req.body || {};
  const cleanQ = String(question || '').trim();
  if (!cleanQ) return res.status(400).json({ ok: false, error: 'Please paste or describe a DSA question.' });
  if (isOffTopicNonSweText(cleanQ)) {
    return res.status(400).json({ ok: false, offTopic: true, error: OFF_TOPIC_REFUSAL_MSG });
  }
  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.status(400).json({
      ok: false,
      error: 'Connect a free Gemini, Groq, OpenRouter, OpenAI, or Claude API key in AI Settings to animate any custom DSA problem live.',
    });
  }

  try {
    const cleanFocus = String(focusApproach || '').trim();
    const cleanCustomInput = String(customInput || '').trim();
    let systemPrompt;
    let userPrompt;
    let maxTokens = 7500;

    if (cleanFocus && extraExample) {
      maxTokens = 4500;
      systemPrompt = `You are a master DSA visual teacher. Execute the specified algorithm carefully by hand and generate ONE exact dry-run example.
Return STRICT JSON matching this exact object:
{
  "example": {
    "label": "${cleanCustomInput ? `Custom: ${cleanCustomInput.slice(0, 32).replace(/"/g, "'")}` : 'Example: Edge Case Name'}",
    "inputText": "${cleanCustomInput ? cleanCustomInput.slice(0, 120).replace(/"/g, "'") : 'Compact human-readable input'}",
    "outputText": "Exact expected output",
    "visualType": "array | linkedlist",
    "array": ["compact node labels <= 6 chars or numbers, 3-8 items"],
    "steps": [
      {
        "actionTitle": "Short 3-5 word step title",
        "line": { "pseudocode": 1, "cpp": 2, "java": 2, "python": 2, "javascript": 2, "go": 2 },
        "narration": "Clear plain-English explanation of WHAT happens and WHY using exact live values",
        "pointers": { "i": 0 },
        "states": { "0": "active" },
        "vars": { "step": "value" },
        "auxTitle": "HashMap / Stack / Note",
        "auxItems": ["entry"]
      }
    ]
  }
}
Provide 6-10 accurate steps. Every variable and pointer MUST match the narration strictly. Use ONLY states: "active", "visited", "match", "discard". Use pointer value "null" if a pointer hit null/end.`;
      userPrompt = cleanCustomInput
        ? `Problem: ${cleanQ}\nApproach: ${cleanFocus}\nUser Custom Input: ${cleanCustomInput}\n\nTrace this EXACT custom input step-by-step with 6-10 accurate frames.`
        : `Problem: ${cleanQ}\nApproach: ${cleanFocus}\n\nGenerate one new distinct edge-case dry-run example with 6-9 detailed steps.`;
    } else if (cleanFocus) {
      maxTokens = 6500;
      systemPrompt = `You are a master DSA visual teacher. Produce a DEEP, complete explanation, 6-language code, and 2 animated dry-run examples for ONE specific approach to a DSA problem.
Return STRICT JSON with this EXACT structure (do NOT wrap inside "lesson" or "data"):
{
  "approach": {
    "name": "${cleanFocus}",
    "tier": "brute | better | optimal",
    "time": "O(...)",
    "space": "O(...)",
    "intuition": "Clear 2-3 sentence intuition",
    "howItWorks": ["Step 1 plain English", "Step 2 ...", "Step 3 ...", "Step 4 ..."],
    "whyItWorks": "Short proof/invariant explaining why this approach is always correct",
    "tradeoffs": "Pros, cons, and when to mention it in an interview",
    "code": {
      "pseudocode": "Clean numbered 6-12 line pseudocode",
      "cpp": "Clean idiomatic C++ function",
      "java": "Clean idiomatic Java method",
      "python": "Clean idiomatic Python function",
      "javascript": "Clean idiomatic JS function",
      "go": "Clean idiomatic Go function"
    },
    "examples": [
      {
        "label": "Example 1: Standard",
        "inputText": "Compact input description",
        "outputText": "Expected output",
        "visualType": "array | linkedlist",
        "array": [2, 7, 11, 15],
        "steps": [
          {
            "line": { "pseudocode": 1, "cpp": 2, "java": 2, "python": 2, "javascript": 2, "go": 2 },
            "narration": "Detailed plain-English step explanation (what changed & why)",
            "pointers": { "i": 0 },
            "states": { "0": "active" },
            "vars": { "i": 0 },
            "auxTitle": "State / Map / Stack",
            "auxItems": ["item"]
          }
        ]
      }
    ]
  }
}
For linked list problems set "visualType": "linkedlist" and use short node labels like "A1(4)", "C1(8)", "B1(5)" (<= 7 chars). Keep arrays 3-7 items, produce 2 distinct examples (Standard + Edge Case), 6-9 detailed steps per example, and line numbers strictly matching the code lines.`;
      userPrompt = `Problem: ${cleanQ}\nFocus Approach: ${cleanFocus}\n\nProvide complete step-by-step theory, why it works, 6-language code, and 2 detailed animated dry-run examples specifically for "${cleanFocus}".`;
    } else {
      systemPrompt = `You are a master DSA visual teacher inside PrepLoop (a STRICTLY software-engineering interview prep platform).

STRICT SCOPE RULE (MUST CHECK FIRST):
- ONLY explain DSA, algorithms, data structures, competitive programming, or coding interview problems.
- If the user asks about ANY non-software-engineering topic (medical, health, sexual/adult, relationships, politics, religion, finance, sports, entertainment, cooking, trivia), DO NOT explain it at all! Immediately return ONLY:
  {"offTopic": true, "reason": "PrepLoop DSA Animator is strictly for coding and algorithm problems. Try a problem like Container With Most Water, Two Sum, or Reverse Linked List."}

Otherwise produce RICH theory, multiple selectable approaches (Brute Force -> Optimal), where EVERY approach has its OWN code and dry-run animation!
Return STRICT JSON with this EXACT top-level structure (do NOT wrap inside "lesson" or "data"):
{
  "title": "Concise problem title",
  "difficulty": "Easy | Medium | Hard",
  "pattern": "e.g. Two Pointers · Linked List | HashMap | Sliding Window",
  "plainEnglish": "Clear 2-4 sentence plain-English breakdown of what the question asks, with zero jargon.",
  "realWorldAnalogy": "Vivid 3-4 sentence everyday analogy that makes the trick click instantly.",
  "keyInsight": "The single 'Aha!' moment interviewers look for (2-3 sentences).",
  "mentalModel": [
    "Step 1: What to clarify first (inputs, duplicates, empty/null)",
    "Step 2: Naive baseline to guarantee correctness",
    "Step 3: Spot the repeated work / bottleneck",
    "Step 4: Key invariant that unlocks the optimal solution"
  ],
  "constraints": ["e.g. 0 <= n <= 10^5", "Do not modify inputs in-place"],
  "edgeCases": ["Empty / null input", "No answer / no intersection", "Single element or identical inputs"],
  "complexityNotes": "Clear derivation explaining why Brute Force vs Optimal Time & Space complexities hold.",
  "interviewTips": ["Practical tip 1 to narrate out loud", "Tip 2 common bug to avoid"],
  "followUps": ["Likely interviewer follow-up question + crisp answer"],
  "approaches": [
    {
      "name": "Brute Force",
      "tier": "brute",
      "time": "O(M * N)",
      "space": "O(1)",
      "intuition": "Clear 2-3 sentence idea for Brute Force",
      "howItWorks": ["Step 1", "Step 2", "Step 3"],
      "whyItWorks": "Short correctness invariant",
      "tradeoffs": "Simple baseline, too slow for large inputs",
      "code": {
        "pseudocode": "Compact numbered pseudocode (5-10 lines)",
        "cpp": "Compact C++ function",
        "java": "Compact Java method",
        "python": "Compact Python function",
        "javascript": "Compact JS function",
        "go": "Compact Go function"
      },
      "examples": [
        {
          "label": "Example 1: Brute Force Trace",
          "inputText": "Compact input",
          "outputText": "Output",
          "visualType": "array | linkedlist",
          "array": [2, 7, 11],
          "steps": [
            {
              "line": { "pseudocode": 1, "cpp": 2, "java": 2, "python": 2, "javascript": 2, "go": 2 },
              "narration": "Plain-English narration of what this step checks and why",
              "pointers": { "i": 0 },
              "states": { "0": "active" },
              "vars": { "i": 0 },
              "auxTitle": "Check",
              "auxItems": ["comparing"]
            }
          ]
        }
      ]
    },
    {
      "name": "Optimal",
      "tier": "optimal",
      "time": "O(M + N)",
      "space": "O(1)",
      "intuition": "Clear 2-3 sentence idea for Optimal",
      "howItWorks": ["Step 1", "Step 2", "Step 3"],
      "whyItWorks": "Short proof / invariant",
      "tradeoffs": "Optimal time & space",
      "code": { "pseudocode": "...", "cpp": "...", "java": "...", "python": "...", "javascript": "...", "go": "..." },
      "examples": [
        {
          "label": "Example 1: Standard",
          "inputText": "...",
          "outputText": "...",
          "visualType": "array | linkedlist",
          "array": [2, 7, 11],
          "steps": []
        },
        {
          "label": "Example 2: Edge Case",
          "inputText": "...",
          "outputText": "...",
          "visualType": "array | linkedlist",
          "array": [1, 2],
          "steps": []
        }
      ]
    }
  ]
}
RULES:
- Include AT LEAST 2 approaches: "Brute Force" (tier "brute") and "Optimal" (tier "optimal"). Add a 3rd "Better" (tier "better") approach if there is a classic middle step (e.g. HashSet between Brute Force and Two Pointers).
- Give EVERY approach its OWN "code" (all 6 languages) AND its OWN "examples" with 5-7 accurate dry-run steps so switching approaches updates BOTH code AND animation!
- For linked lists set "visualType": "linkedlist" and keep cell labels <= 7 chars (e.g. "A1(4)", "C1(8)").
- Keep arrays 3-6 elements. States ONLY from: "active", "visited", "match", "discard". Use pointer value "null" when a pointer hits null/end.`;
      userPrompt = `Explain deeply in plain English with rich theory, selectable Brute Force -> Optimal approaches (each with its OWN 6-language code & animated dry-run steps!) for this DSA problem:\n\n${cleanQ}`;
    }

    const data = await callLLMJson({
      config,
      systemPrompt,
      userPrompt,
      temperature: 0.3,
      maxTokens,
    });

    if (data?.offTopic === true) {
      return res.status(400).json({
        ok: false,
        offTopic: true,
        error:
          data.reason ||
          'PrepLoop DSA Animator is strictly for software engineering, coding, and algorithm problems.',
      });
    }

    if (cleanFocus && extraExample) {
      const ex = data?.example || data?.data?.example || data;
      console.log(`[explain/dsa:extraExample] ${config.provider}:${config.model} ok focus=${cleanFocus}`);
      return res.json({ ok: true, engine: `${config.provider}:${config.model}`, example: ex });
    }
    if (cleanFocus) {
      const ap = data?.approach || data?.data?.approach || data;
      console.log(`[explain/dsa:focus] ${config.provider}:${config.model} ok focus=${cleanFocus}`);
      return res.json({ ok: true, engine: `${config.provider}:${config.model}`, approach: ap });
    }

    const unwrapped = data?.lesson || data?.dsaLesson || data?.data || data?.result || data || {};
    console.log(`[explain/dsa] ${config.provider}:${config.model} ok keys=${Object.keys(unwrapped).join(',')}`);
    res.json({
      ok: true,
      engine: `${config.provider}:${config.model}`,
      lesson: {
        id: `ai-dsa-${Date.now()}`,
        ...unwrapped,
        title: unwrapped.title || unwrapped.name || cleanQ.slice(0, 70),
        generatedByAi: true,
      },
    });
  } catch (err) {
    console.error(`[explain/dsa] ${config.provider}:${config.model} failed:`, err.message);
    res.status(502).json({ ok: false, error: err.message });
  }
});

// Generate a complete solution in any target programming language via Live AI
app.post('/api/interview/solution', async (req, res) => {
  const { question, language = 'javascript', role, domain, llmConfig } = req.body || {};
  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.status(400).json({
      ok: false,
      error: 'Connect a free Gemini, Groq, OpenRouter, OpenAI, or Claude API key in AI Settings to generate custom-language solutions.',
    });
  }

  try {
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

    const data = await callLLMJson({ config, systemPrompt, userPrompt, temperature: 0.2, maxTokens: 2400 });
    res.json({
      ok: true,
      engine: `${config.provider}:${config.model}`,
      language,
      solution: data,
    });
  } catch (err) {
    res.status(502).json({ ok: false, error: err.message });
  }
});

// Generate a dynamic probing follow-up question tailored to candidate's actual answer + code
app.post('/api/interview/followup', async (req, res) => {
  const { role, yoe, domain, companyTrack, round, question, writtenAnswer, code, language, followUpHistory = [], llmConfig } = req.body || {};
  const config = resolveLLMConfig(llmConfig);

  if (config.provider === 'demo') {
    return res.json(fallbackFollowUp({ question, writtenAnswer, code, followUpHistory }));
  }

  try {
    const systemPrompt = `You are a sharp, fair senior interviewer conducting a written + code mock interview for a software engineer.
Inspect the candidate's actual written answer and code carefully. Ask ONE high-signal, concise follow-up question that probes:
- A real bug, edge case, race condition, or suboptimal complexity in their code/design if you spot one, OR
- A deeper scaling / trade-off / production extension appropriate for their target role & years of experience.
Do NOT give away the solution. Do NOT flatter excessively. Keep it realistic and crisp.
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

    const out = await callLLMJson({ config, systemPrompt, userPrompt, temperature: 0.4, maxTokens: 500 });
    res.json({
      question: out.question,
      focusArea: out.focusArea || 'Deep-Dive Probe',
      rationale: out.rationale || '',
      engine: `${config.provider}:${config.model}`,
    });
  } catch (err) {
    console.error(`[followup] ${config.provider}:${config.model} failed:`, err.message);
    const fb = fallbackFollowUp({ question, writtenAnswer, code, followUpHistory });
    res.json({ ...fb, notice: 'Live AI was unavailable — used a standard follow-up question instead.' });
  }
});

// Check candidate's written approach BEFORE coding/submitting (works with Live AI or zero-key rubric fallback)
app.post('/api/interview/check-approach', async (req, res) => {
  const { role, yoe, domain, round, question, approach = '', llmConfig } = req.body || {};
  const config = resolveLLMConfig(llmConfig);

  if (config.provider === 'demo') {
    return res.json(fallbackCheckApproach({ question, roundType: round?.type, approach }));
  }

  try {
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

    const out = await callLLMJson({ config, systemPrompt, userPrompt, temperature: 0.25, maxTokens: 700 });
    res.json({
      verdict: ['solid', 'partial', 'needs_work'].includes(out.verdict) ? out.verdict : 'partial',
      label: out.label || 'Approach Reviewed',
      summary: out.summary || '',
      goodPoints: Array.isArray(out.goodPoints) ? out.goodPoints.slice(0, 3) : [],
      missingPoints: Array.isArray(out.missingPoints) ? out.missingPoints.slice(0, 3) : [],
      hint: out.hint || '',
      engine: `${config.provider}:${config.model}`,
    });
  } catch (err) {
    console.error(`[check-approach] ${config.provider}:${config.model} failed:`, err.message);
    const fb = fallbackCheckApproach({ question, roundType: round?.type, approach });
    res.json({ ...fb, notice: 'Live AI was unavailable — checked using the built-in rubric engine.' });
  }
});

// Evaluate a completed round with Live AI judging (or transparent rubric fallback)
app.post('/api/interview/evaluate-round', async (req, res) => {
  const {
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
    testResults = null,
    llmConfig,
  } = req.body || {};

  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.json(
      fallbackEvaluateRound({
        question,
        roundType: round?.type,
        role,
        rubricWeights,
        writtenAnswer,
        code,
        followUpHistory,
        hintsUsed,
        testResults,
      })
    );
  }

  try {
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

    const thread = followUpHistory
      .map((f, i) => `Q${i + 1}: ${f.question}\nA${i + 1}: ${f.answer}`)
      .join('\n\n');

    const userPrompt = `Role: ${role?.label} (${yoe} YoE)
Domain: ${domain?.label}
Company Track: ${companyTrack?.label} (${companyTrack?.examples})
Round: ${round?.label} (type: ${round?.type})
Elapsed: ${Math.round(elapsedSeconds / 60)} min / Target ${round?.durationMin} min
Hints Used: ${hintsUsed}

Rubric Dimensions to Score (0.0–10.0 each, keeping exact keys/labels/weights):
${rubricList}

Question: ${question?.title}
${question?.prompt}

Constraints: ${(question?.constraints || []).join('; ')}
Reference Notes: ${question?.referenceApproach || 'N/A'}

=== CANDIDATE WRITTEN ANSWER ===
${writtenAnswer || '(empty)'}

=== CANDIDATE CODE (${language || 'unspecified'}) ===
${code || '(empty)'}

=== ARCHITECTURE / DIAGRAM SCRATCHPAD ===
${diagramNotes || '(none)'}

=== FOLLOW-UP Q&A ===
${thread || '(none)'}`;

    const evaluation = await callLLMJson({ config, systemPrompt, userPrompt, temperature: 0.25, maxTokens: 2200 });
    res.json({
      ...evaluation,
      engine: `${config.provider}:${config.model}`,
    });
  } catch (err) {
    console.error(`[evaluate-round] ${config.provider}:${config.model} failed:`, err.message);
    const fb = fallbackEvaluateRound({
      question,
      roundType: round?.type,
      role,
      rubricWeights,
      writtenAnswer,
      code,
      followUpHistory,
      hintsUsed,
      testResults,
    });
    res.json({ ...fb, notice: 'Live AI grading was temporarily unavailable — scored with the built-in rubric engine instead.' });
  }
});

// Synthesize final hiring committee report across all rounds
app.post('/api/interview/evaluate-final', async (req, res) => {
  const { session, roundEvaluations = [], llmConfig } = req.body || {};
  const config = resolveLLMConfig(llmConfig);

  if (config.provider === 'demo') {
    return res.json(fallbackEvaluateFinal({ session, roundEvaluations }));
  }

  try {
    const systemPrompt = `You are the Hiring Committee Chair reviewing a completed multi-round software engineering interview loop.
Synthesize an honest, calibrated final hiring decision and concrete 7-day preparation roadmap.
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

    const report = await callLLMJson({ config, systemPrompt, userPrompt, temperature: 0.3, maxTokens: 1600 });
    res.json({ ...report, engine: `${config.provider}:${config.model}` });
  } catch (err) {
    console.error(`[evaluate-final] ${config.provider}:${config.model} failed:`, err.message);
    const fb = fallbackEvaluateFinal({ session, roundEvaluations });
    res.json({ ...fb, notice: 'Live AI summary was temporarily unavailable — generated your scorecard with the built-in rubric engine.' });
  }
});

// Senior-developer resume review calibrated for target role, YoE, domain, and company
app.post('/api/resume/review', async (req, res) => {
  const {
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
  } = req.body || {};

  if (!String(resumeText || '').trim()) {
    return res.status(400).json({ ok: false, error: 'Resume text is empty. Upload a PDF/DOCX/TXT file or paste your resume first.' });
  }

  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.json(fallbackReviewResume({ resumeText, extractedLinks, fileName, pageCount, role, yoe, domain, companyTrack, companyName }));
  }

  try {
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

    const review = await callLLMJson({ config, systemPrompt, userPrompt, temperature: 0.25, maxTokens: 2400 });
    res.json({
      ...review,
      fileName: fileName || 'Pasted Resume',
      pageCount,
      engine: `${config.provider}:${config.model}`,
    });
  } catch (err) {
    console.error(`[resume-review] ${config.provider}:${config.model} failed:`, err.message);
    const fb = fallbackReviewResume({ resumeText, extractedLinks, fileName, pageCount, role, yoe, domain, companyTrack, companyName });
    res.json({ ...fb, notice: 'Live AI was temporarily unavailable — reviewed with the built-in senior-dev rubric instead.' });
  }
});

// Improve resume toward 100/100 into a clean ATS-friendly structure ready for PDF export
app.post('/api/resume/improve', async (req, res) => {
  const {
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
  } = req.body || {};

  if (!String(resumeText || '').trim()) {
    return res.status(400).json({ ok: false, error: 'Resume text is empty. Upload or paste your resume first.' });
  }

  const config = resolveLLMConfig(llmConfig);
  if (config.provider === 'demo') {
    return res.json(fallbackImproveResume({ resumeText, extractedLinks, fileName, pageCount, role, yoe, domain, companyTrack, companyName }));
  }

  try {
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

    const out = await callLLMJson({ config, systemPrompt, userPrompt, temperature: 0.25, maxTokens: 3200 });
    // Safety net: ensure ZERO extracted links were dropped by the model
    const outHeaderLinks = Array.isArray(out?.structured?.header?.links) ? [...out.structured.header.links] : [];
    const existingBlob = JSON.stringify(out?.structured || {}).toLowerCase();
    for (const link of extractedLinks || []) {
      const clean = String(link || '').replace(/^mailto:/i, '').trim();
      const norm = clean.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
      if (norm && !existingBlob.includes(norm)) {
        outHeaderLinks.push(clean);
      }
    }

    res.json({
      ...out,
      structured: {
        ...(out?.structured || {}),
        header: {
          ...(out?.structured?.header || {}),
          links: outHeaderLinks,
        },
      },
      engine: `${config.provider}:${config.model}`,
    });
  } catch (err) {
    console.error(`[resume-improve] ${config.provider}:${config.model} failed:`, err.message);
    const fb = fallbackImproveResume({ resumeText, extractedLinks, fileName, pageCount, role, yoe, domain, companyTrack, companyName });
    res.json({ ...fb, notice: 'Live AI was temporarily unavailable — improved using the built-in ATS & senior-dev rewriter instead.' });
  }
});

// Persistent session history CRUD
app.get('/api/sessions', async (_req, res) => {
  const sessions = await readSessions();
  res.json(sessions.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)));
});

app.post('/api/sessions', async (req, res) => {
  const session = req.body;
  if (!session?.id) {
    return res.status(400).json({ error: 'Session id is required' });
  }
  const sessions = await readSessions();
  const idx = sessions.findIndex((s) => s.id === session.id);
  const stamped = { ...session, updatedAt: new Date().toISOString() };
  if (idx >= 0) sessions[idx] = stamped;
  else sessions.unshift(stamped);
  await writeSessions(sessions.slice(0, 100));
  res.json(stamped);
});

app.delete('/api/sessions/:id', async (req, res) => {
  const sessions = await readSessions();
  const filtered = sessions.filter((s) => s.id !== req.params.id);
  await writeSessions(filtered);
  res.json({ ok: true });
});

// Serve built frontend in production if dist/ exists
app.use(
  express.static(DIST_DIR, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  })
);
app.get('/{*splat}', async (_req, res, next) => {
  try {
    await fs.access(path.join(DIST_DIR, 'index.html'));
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  } catch {
    next();
  }
});

app.listen(PORT, HOST, () => {
  console.log(`PrepLoop API running on http://localhost:${PORT}`);
});
