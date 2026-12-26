# PrepLoop — Software Engineering Mock Interview Studio

A full-stack mock interview platform built exclusively for **software engineers**, featuring role/experience/domain-matched multi-round loops, real reported questions from **LeetCode Discuss**, **GeeksforGeeks**, and **Coding Ninjas / Code360**, written + code + voice dictation answers, complete solutions, and live AI judging.

## Features

- **Role, YoE & Domain Matrix**: SWE Intern, Entry-Level, SDE-1, SDE-2, SDE-3 / Senior, and Staff / Principal (0–15+ YoE) across General SDE, Frontend, Backend, Full-Stack, ML/AI, and DevOps/SRE.
- **Company Hiring Tracks**: Big Tech / FAANG-Style, High-Growth Startups, and Indian Product Companies — plus verified 2025–2026 reported loop blueprints for **Amazon, Google, Flipkart, Stripe, Microsoft, Razorpay, and Zomato** (and AI loop research for any custom company).
- **HLD Included in SDE-1 to SDE-3**: Every SDE-1, SDE-2, and SDE-3 loop includes a **High-Level Design (HLD)** round by default while still letting you freely skip or switch any round/question.
- **Dedicated `Rounds Bank`**: Browse 36 tagged real-reported questions across DSA, Machine Coding, LLD, HLD, Practical Coding, Domain Deep-Dive, and Behavioral/HM — filterable by company, source platform, and difficulty.
- **Written + Code + Voice Workspace**: Structured explanation editor, syntax-focused code editor (paste/write, line numbers, language selector, Tab indent), ASCII design scratchpad, and Web Speech API voice dictation.
- **Complete `Solution` Tab (36/36 Covered)**: Anti-spoiler gate, time/space complexity, step-by-step walkthrough, multi-language working code with `Copy` and `Load to Editor`, edge cases, follow-up answers, and on-demand AI generation in any language.
- **Live AI Judging & Rubric Fallback**: Express backend supports **Google Gemini** (with live Google Search grounding for recent interview reports), **OpenAI**, and **Anthropic Claude** — plus a transparent local rubric evaluator when no API key is configured.
- **Scorecards & History**: Per-round rubric ratings, strengths/gaps, code review, final hiring committee debrief with 7-day prep roadmap, Markdown export, and saved history.

## Local Development

```bash
npm install
cp .env.example .env   # Optional: add GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY
npm run dev            # Runs Express API (:3001) + Vite frontend (:5173)
```

### Production Build

```bash
npm run build
npm start              # Serves built dist/ + /api/* on PORT (default 3001)
```

## Live Deployment

- **GitHub Pages (Frontend + Rubric Engine)**: Automatically deploys via `.github/workflows/deploy-pages.yml` on push to `main`.
- **Full-Stack (Express API + Live AI Judging)**: Deploy with the included `Dockerfile` to **Google Cloud Run**, **Render**, or **Railway**, setting any one of `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_API_KEY`.
