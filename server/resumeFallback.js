/**
 * Deterministic senior-engineer heuristic resume reviewer used when no Live AI API key
 * is configured (or if a Live AI request fails). Always labeled engine: "rubric-fallback".
 */

const DOMAIN_SKILLS = {
  sde: ['data structures', 'algorithms', 'java', 'c++', 'python', 'javascript', 'typescript', 'go', 'sql', 'git', 'api', 'rest', 'oop', 'system design', 'docker', 'testing', 'redis', 'linux'],
  frontend: ['react', 'next.js', 'nextjs', 'typescript', 'javascript', 'html', 'css', 'tailwind', 'redux', 'vite', 'webpack', 'accessibility', 'a11y', 'core web vitals', 'lighthouse', 'playwright', 'jest', 'cypress', 'graphql', 'ssr', 'performance'],
  backend: ['node.js', 'nodejs', 'java', 'spring', 'go', 'python', 'django', 'fastapi', 'postgres', 'postgresql', 'mysql', 'mongodb', 'redis', 'kafka', 'rabbitmq', 'grpc', 'rest', 'microservices', 'docker', 'kubernetes', 'distributed', 'caching', 'sql', 'observability', 'prometheus'],
  fullstack: ['react', 'next.js', 'typescript', 'javascript', 'node.js', 'express', 'python', 'postgres', 'postgresql', 'mongodb', 'redis', 'rest', 'graphql', 'auth', 'oauth', 'jwt', 'docker', 'aws', 'ci/cd', 'testing', 'tailwind'],
  ml: ['python', 'pytorch', 'tensorflow', 'scikit-learn', 'sklearn', 'numpy', 'pandas', 'llm', 'rag', 'transformer', 'hugging face', 'langchain', 'embeddings', 'vector', 'fine-tuning', 'evaluation', 'inference', 'cuda', 'mlops', 'feature', 'pipeline', 'sql'],
  devops: ['linux', 'docker', 'kubernetes', 'terraform', 'iac', 'aws', 'gcp', 'azure', 'ci/cd', 'github actions', 'jenkins', 'prometheus', 'grafana', 'opentelemetry', 'slo', 'sli', 'alerting', 'networking', 'dns', 'nginx', 'incident', 'bash', 'python', 'go'],
};

const ROLE_EXPECTATIONS = {
  intern: {
    idealPages: [1, 1],
    minWords: 180,
    maxWords: 680,
    minMetrics: 2,
    needsArchitecture: false,
    needsLeadership: false,
    signals: ['project', 'github', 'dsa', 'leetcode', 'cgpa', 'gpa', 'coursework', 'operating systems', 'dbms', 'hackathon', 'intern'],
    label: 'SWE Intern',
  },
  entry: {
    idealPages: [1, 1],
    minWords: 220,
    maxWords: 750,
    minMetrics: 3,
    needsArchitecture: false,
    needsLeadership: false,
    signals: ['intern', 'project', 'deployed', 'github', 'api', 'database', 'test', 'dsa', 'hackathon', 'open source'],
    label: 'Entry-Level / New Grad',
  },
  sde1: {
    idealPages: [1, 1],
    minWords: 250,
    maxWords: 800,
    minMetrics: 4,
    needsArchitecture: false,
    needsLeadership: false,
    signals: ['production', 'api', 'latency', 'bug', 'test', 'ci/cd', 'deploy', 'monitor', 'database', 'feature', 'on-call'],
    label: 'SDE-1',
  },
  sde2: {
    idealPages: [1, 2],
    minWords: 320,
    maxWords: 1050,
    minMetrics: 6,
    needsArchitecture: true,
    needsLeadership: false,
    signals: ['owned', 'designed', 'architected', 'scaled', 'migration', 'throughput', 'p99', 'p95', 'reliability', 'trade-off', 'mentor', 'rfc'],
    label: 'SDE-2',
  },
  sde3: {
    idealPages: [1, 2],
    minWords: 360,
    maxWords: 1200,
    minMetrics: 7,
    needsArchitecture: true,
    needsLeadership: true,
    signals: ['architected', 'led', 'cross-team', 'sla', 'slo', 'multi-region', 'distributed', 'cost', 'mentor', 'roadmap', 'rfc', 'platform', 'incident'],
    label: 'SDE-3 / Senior Engineer',
  },
  staff: {
    idealPages: [2, 2],
    minWords: 400,
    maxWords: 1350,
    minMetrics: 8,
    needsArchitecture: true,
    needsLeadership: true,
    signals: ['org-wide', 'strategy', 'multi-year', 'principal', 'staff', 'executive', 'cost savings', 'platform', 'reliability', 'mentored', 'architecture', 'RFC', 'cross-org'],
    label: 'Staff / Principal Engineer',
  },
};

const STRONG_VERBS = ['built', 'engineered', 'designed', 'architected', 'implemented', 'reduced', 'improved', 'scaled', 'migrated', 'automated', 'optimized', 'launched', 'led', 'owned', 'shipped', 'eliminated', 'refactored', 'deployed', 'instrumented', 'accelerated', 'cut', 'increased', 'delivered', 'authored'];
const WEAK_PHRASES = ['worked on', 'responsible for', 'helped with', 'assisted in', 'involved in', 'tasked with', 'duties included', 'familiar with', 'knowledge of', 'passionate about', 'hardworking', 'team player', 'self-motivated', 'detail-oriented'];

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function verdictFromScore(score) {
  if (score >= 8.4) return 'Strong Shortlist';
  if (score >= 7.0) return 'Shortlist';
  if (score >= 5.6) return 'Borderline';
  if (score >= 4.0) return 'Needs Rework';
  return 'Reject at Screen';
}

export function fallbackReviewResume({
  resumeText = '',
  extractedLinks = [],
  fileName = '',
  pageCount = null,
  role,
  yoe = 0,
  domain,
  companyTrack,
  companyName = '',
}) {
  const text = String(resumeText || '').trim();
  const lower = text.toLowerCase();
  const linksBlob = Array.isArray(extractedLinks) ? extractedLinks.join(' ').toLowerCase() : '';
  const combinedForLinks = `${lower} ${linksBlob}`;
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const lines = text ? text.split('\n').map((l) => l.trim()).filter(Boolean) : [];
  const roleId = role?.id || 'sde1';
  const domainId = domain?.id || 'sde';
  const exp = ROLE_EXPECTATIONS[roleId] || ROLE_EXPECTATIONS.sde1;

  // Section detection
  const hasExperience = /(experience|employment|work history|internship)/i.test(text);
  const hasProjects = /(projects?|personal work|academic projects?|open[- ]source)/i.test(text);
  const hasSkills = /(skills?|technologies|tech stack|languages|tools)/i.test(text);
  const hasEducation = /(education|b\.?tech|b\.?e\.?|b\.?s\.?|m\.?s\.?|m\.?tech|university|college|institute|cgpa|gpa)/i.test(text);
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(combinedForLinks);
  const hasGithub = /(github\.com\/|gitlab\.com\/|github)/i.test(combinedForLinks);
  const hasLinkedin = /linkedin/i.test(combinedForLinks);
  const hasLiveLink = /(https?:\/\/|vercel\.app|netlify\.app|render\.com|portfolio|demo)/i.test(combinedForLinks);

  // Metrics & numbers (%, x, ms, req/s, users, $, INR, saved, reduced by)
  const metricMatches = text.match(/(\b\d+(?:\.\d+)?\s*%|\b\d+(?:\.\d+)?\s*[x×]\b|\b\d+(?:,\d{3})+\+?|\b\d+\s*(?:ms|sec|s|k|m|b|qps|rps|req\/s|users|requests|services|apis|hrs?|hours?|days?|gb|tb|mb)\b|\$\s*\d[\d,.]*[kmb]?|₹\s*\d[\d,.]*)/gi) || [];
  const uniqueMetricCount = new Set(metricMatches.map((m) => m.toLowerCase().trim())).size;

  // Verbs & weak clichés
  const strongVerbHits = STRONG_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(text));
  const weakPhraseHits = WEAK_PHRASES.filter((p) => lower.includes(p));

  // Domain skill match
  const domainSkillList = DOMAIN_SKILLS[domainId] || DOMAIN_SKILLS.sde;
  const matchedSkills = domainSkillList.filter((sk) => {
    const escaped = sk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(lower);
  });
  const missingSkills = domainSkillList.filter((sk) => !matchedSkills.includes(sk));
  const skillRatio = matchedSkills.length / Math.max(1, Math.min(8, domainSkillList.length));

  // Role signal match
  const roleSignalHits = exp.signals.filter((s) => lower.includes(s.toLowerCase()));
  const roleSignalRatio = roleSignalHits.length / Math.max(1, Math.min(5, exp.signals.length));

  // Detect testing / reliability / prod polish
  const hasTesting = /(unit test|integration test|e2e|jest|pytest|junit|cypress|playwright|tdd|coverage)/i.test(lower);
  const hasScale = /(scale|qps|rps|p95|p99|throughput|latency|million|concurrent|distributed|sharding|caching|redis|kafka|cdn)/i.test(lower);

  // Dimension scores (0–10)
  const impactScore = clamp(
    2.4 + Math.min(4.6, (uniqueMetricCount / Math.max(1, exp.minMetrics)) * 4.2) + Math.min(2.0, strongVerbHits.length * 0.35) - Math.min(2.2, weakPhraseHits.length * 0.55),
    1.5,
    9.6
  );

  const techScore = clamp(
    2.5 + Math.min(5.2, skillRatio * 5.0) + (hasTesting ? 0.8 : 0) + (hasScale && exp.needsArchitecture ? 0.8 : 0.3),
    1.5,
    9.6
  );

  let levelScore = 2.8 + Math.min(4.2, roleSignalRatio * 4.2);
  if (exp.needsArchitecture && hasScale) levelScore += 1.1;
  if (exp.needsArchitecture && !hasScale) levelScore -= 0.8;
  if (exp.needsLeadership && /(led|mentor|cross-team|org-wide|roadmap|rfc|staff|principal)/i.test(lower)) levelScore += 1.1;
  if (exp.needsLeadership && !/(led|mentor|cross-team|org-wide|roadmap|rfc)/i.test(lower)) levelScore -= 1.2;
  if ((roleId === 'intern' || roleId === 'entry') && hasProjects) levelScore += 0.9;
  if (yoe >= 2 && !hasExperience) levelScore -= 1.8;
  levelScore = clamp(levelScore, 1.5, 9.6);

  const projectScore = clamp(
    2.2 + (hasProjects ? 2.2 : 0) + (hasExperience ? 2.2 : 0) + (hasLiveLink ? 1.0 : 0) + (hasScale ? 1.1 : 0) + (hasTesting ? 0.7 : 0),
    1.5,
    9.6
  );

  const sectionCount = [hasExperience, hasProjects, hasSkills, hasEducation].filter(Boolean).length;
  let structureScore = 3.0 + sectionCount * 1.3;
  if (words < exp.minWords) structureScore -= 1.6;
  if (words > exp.maxWords) structureScore -= 1.3;
  if (pageCount && pageCount > exp.idealPages[1]) structureScore -= 1.2;
  const veryLongLines = lines.filter((l) => l.length > 180).length;
  if (veryLongLines >= 4) structureScore -= 0.9;
  structureScore = clamp(structureScore, 1.5, 9.6);

  const proofScore = clamp(
    2.0 + (hasEmail ? 1.5 : 0) + (hasGithub ? 2.4 : 0) + (hasLinkedin ? 1.3 : 0) + (hasLiveLink ? 1.8 : 0) + (uniqueMetricCount >= 2 ? 0.6 : 0),
    1.5,
    9.6
  );

  const weighted =
    impactScore * 0.25 +
    techScore * 0.20 +
    levelScore * 0.20 +
    projectScore * 0.15 +
    structureScore * 0.10 +
    proofScore * 0.10;

  const overallScore = Number(clamp(weighted, 1.5, 9.6).toFixed(1));
  const verdict = verdictFromScore(overallScore);

  const rubricBreakdown = [
    {
      key: 'impact',
      label: 'Impact & Metrics',
      weight: 25,
      score: Number(impactScore.toFixed(1)),
      note:
        uniqueMetricCount >= exp.minMetrics
          ? `Found ${uniqueMetricCount} quantified metrics (target ${exp.minMetrics}+ for ${exp.label}).`
          : `Only ${uniqueMetricCount} quantified metric${uniqueMetricCount === 1 ? '' : 's'} detected — senior reviewers expect ${exp.minMetrics}+ measurable outcomes.`,
    },
    {
      key: 'tech_depth',
      label: `${domain?.shortLabel || 'Domain'} Stack & Depth`,
      weight: 20,
      score: Number(techScore.toFixed(1)),
      note: `Matched ${matchedSkills.length} relevant ${domain?.label || 'engineering'} keywords${hasTesting ? ' + testing signals' : ''}.`,
    },
    {
      key: 'role_fit',
      label: `${exp.label} Level Calibration`,
      weight: 20,
      score: Number(levelScore.toFixed(1)),
      note:
        levelScore >= 7.0
          ? `Ownership and scope signals align well with ${exp.label} (${yoe} YoE).`
          : `Signals feel slightly under-calibrated for ${exp.label} (${yoe} YoE) expectations.`,
    },
    {
      key: 'projects',
      label: 'Projects & Production Signal',
      weight: 15,
      score: Number(projectScore.toFixed(1)),
      note: `${hasExperience ? 'Experience' : 'No experience'}${hasProjects ? ' + projects' : ' (no projects section)'}${hasScale ? ' + scale details' : ''}.`,
    },
    {
      key: 'structure',
      label: 'Structure, Scannability & ATS',
      weight: 10,
      score: Number(structureScore.toFixed(1)),
      note: `${words} words${pageCount ? ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : ''} · ${sectionCount}/4 core sections detected.`,
    },
    {
      key: 'proof',
      label: 'Proof & Links (GitHub / Live)',
      weight: 10,
      score: Number(proofScore.toFixed(1)),
      note: `${[hasEmail && 'Email', hasGithub && 'GitHub', hasLinkedin && 'LinkedIn', hasLiveLink && 'Live/Portfolio link'].filter(Boolean).join(', ') || 'Missing contact & proof links'}.`,
    },
  ];

  // Strengths
  const strengths = [];
  if (uniqueMetricCount >= exp.minMetrics) {
    strengths.push(`Strong quantification: spotted ${uniqueMetricCount} concrete metrics/numbers backing your claims.`);
  }
  if (matchedSkills.length >= 5) {
    strengths.push(`Relevant ${domain?.shortLabel || 'SWE'} stack clearly visible: ${matchedSkills.slice(0, 6).join(', ')}.`);
  }
  if (strongVerbHits.length >= 4) {
    strengths.push(`Crisp ownership verbs (${strongVerbHits.slice(0, 5).join(', ')}) make bullets easy to scan.`);
  }
  if (hasGithub && hasLiveLink) {
    strengths.push('Includes both GitHub and live/portfolio links — makes it easy for a senior engineer to verify your work.');
  } else if (hasGithub) {
    strengths.push('Includes a GitHub link so reviewers can inspect real code.');
  }
  if (hasTesting) {
    strengths.push('Mentions automated testing/quality practices — strong signal many resumes miss.');
  }
  if (hasScale && exp.needsArchitecture) {
    strengths.push('Calls out scale/reliability details (latency, caching, queues, or distributed systems) matching senior bars.');
  }
  if (!strengths.length) {
    strengths.push('Readable baseline structure with core resume information present.');
  }

  // Red flags / honest senior-dev critique
  const redFlags = [];
  if (uniqueMetricCount < exp.minMetrics) {
    redFlags.push(`Too few numbers (${uniqueMetricCount} found, aim for ${exp.minMetrics}+): without latency, users, throughput, or % gains, bullets read like job descriptions.`);
  }
  if (weakPhraseHits.length > 0) {
    redFlags.push(`Passive / filler phrasing detected: "${weakPhraseHits.slice(0, 3).join('", "')}". Replace with concrete actions you personally owned.`);
  }
  if (!hasGithub && !hasLiveLink) {
    redFlags.push('No GitHub, portfolio, or deployed demo link found — critical proof missing, especially for Intern/Entry/SDE-1 screening.');
  }
  if (exp.needsArchitecture && !hasScale) {
    redFlags.push(`For ${exp.label}, senior reviewers expect scale, latency, throughput, or reliability trade-offs — none stood out clearly.`);
  }
  if (exp.needsLeadership && !/(led|mentor|cross-team|org-wide|roadmap|rfc)/i.test(lower)) {
    redFlags.push(`Missing ${exp.label} scope signals (mentoring, cross-team alignment, RFCs, or org-level reliability/cost impact).`);
  }
  if (pageCount && pageCount > exp.idealPages[1]) {
    redFlags.push(`Resume is ${pageCount} pages — for ${exp.label}, trim tightly to ${exp.idealPages[1]} crisp ${exp.idealPages[1] === 1 ? 'page' : 'pages'}.`);
  } else if (words > exp.maxWords) {
    redFlags.push(`Dense wall of text (${words} words). Senior devs spend ~20–30 seconds on a first pass — cut filler by ~25%.`);
  } else if (words < exp.minWords) {
    redFlags.push(`Resume looks thin (${words} words). Expand your top 2–3 projects/roles with problem, tech choices, and measured result.`);
  }
  if (!hasSkills || !hasEducation || (!hasExperience && !hasProjects)) {
    redFlags.push('Missing one or more standard ATS sections (Experience/Projects, Skills, or Education).');
  }
  if (veryLongLines >= 4) {
    redFlags.push('Several bullets read like paragraphs — cap each bullet at 1–2 lines so recruiters can scan metrics fast.');
  }

  // Actionable improvements & example rewrites
  const improvements = [
    {
      priority: 'High',
      title: 'Rewrite top bullets using Action + System + Metric',
      detail: 'Start with a strong verb, name the exact technical decision/tool, and close with a real outcome (e.g., latency cut, users, error rate, cost, or test speed).',
      exampleBefore: weakPhraseHits[0]
        ? `"${weakPhraseHits[0]} a backend API for user orders"`
        : '"Built a REST API and connected it to PostgreSQL"',
      exampleAfter: '"Designed an idempotent order API (Node + PostgreSQL + Redis), cutting duplicate writes to 0 and p95 latency from 420ms to 110ms."',
    },
    {
      priority: 'High',
      title: `Close ${domain?.shortLabel || 'domain'} & ${exp.label} signal gaps`,
      detail: missingSkills.length
        ? `If you actually have experience with any of these, surface them inside project bullets (not just a keyword dump): ${missingSkills.slice(0, 6).join(', ')}.`
        : `Go deeper on why you chose specific architectures, failure modes handled, and measurable trade-offs.`,
    },
    {
      priority: 'Medium',
      title: hasGithub && hasLiveLink ? 'Make proof links frictionless' : 'Add verifiable proof links right in the header',
      detail: hasGithub && hasLiveLink
        ? 'Ensure your top 2 pinned GitHub repos have a crisp README, architecture diagram, and working demo link.'
        : 'Add a GitHub URL, LinkedIn, and at least 1 live deployed project link so reviewers can validate your engineering craft in 10 seconds.',
    },
    {
      priority: 'Medium',
      title: exp.needsArchitecture ? 'Show production ownership & trade-offs' : 'Highlight CS fundamentals & real deployment',
      detail: exp.needsArchitecture
        ? 'Explain one hard trade-off per major role/project (consistency vs latency, caching invalidation, retries/DLQ, or rollout safety) and any mentoring/RFC impact.'
        : 'Mention real edge cases handled (auth, pagination, validation, indexing, caching) plus clean automated tests and deployment.',
    },
  ];

  const targetCompanyNote = companyName?.trim()
    ? ` tailored for ${companyName.trim()}`
    : companyTrack?.shortLabel
    ? ` for ${companyTrack.shortLabel} hiring bars`
    : '';

  const seniorTakeaway =
    overallScore >= 7.0
      ? `As a senior engineer doing a 30-second screen for ${exp.label} (${domain?.shortLabel || 'SWE'})${targetCompanyNote}, I'd shortlist this resume. Your stack and concrete signals come through clearly; tightening the items below will push it toward Strong Shortlist.`
      : overallScore >= 5.6
      ? `Borderline screen for ${exp.label} (${domain?.shortLabel || 'SWE'})${targetCompanyNote}. There's solid potential here, but it currently blends into the pile — sharper metrics, stronger proof links, and clearer ownership will make a big difference.`
      : `Honest take for ${exp.label} (${domain?.shortLabel || 'SWE'})${targetCompanyNote}: right now this would likely get filtered out in a fast senior-dev screen. Focus on the high-priority rewrites below — quantify real impact, cut passive phrasing, and highlight deeper technical ownership.`;

  return {
    overallScore,
    scoreOutOf100: Math.round(overallScore * 10),
    verdict,
    targetLabel: `${exp.label} · ${domain?.label || 'General SDE'} (${yoe} YoE)`,
    fileName: fileName || 'Pasted Resume',
    wordCount: words,
    pageCount,
    seniorTakeaway,
    rubricBreakdown,
    strengths: strengths.slice(0, 5),
    redFlags: redFlags.slice(0, 5),
    improvements: improvements.slice(0, 4),
    missingKeywords: missingSkills.slice(0, 8),
    matchedKeywords: matchedSkills.slice(0, 10),
    engine: 'rubric-fallback',
    notice: 'Reviewed locally with the built-in senior-dev rubric (no API key required). Connect a free Gemini, Groq, or OpenRouter key (or OpenAI/Claude) in AI Settings for a deep line-by-line AI critique with custom rewrites of your actual bullets.',
  };
}

const VERB_UPGRADES = [
  [/\bworked on\b/gi, 'Engineered'],
  [/\bresponsible for\b/gi, 'Owned and delivered'],
  [/\bhelped with\b/gi, 'Collaborated to build'],
  [/\bassisted in\b/gi, 'Contributed to implementing'],
  [/\binvolved in\b/gi, 'Implemented'],
  [/\btasked with\b/gi, 'Delivered'],
  [/\bduties included\b/gi, 'Executed'],
  [/\bfamiliar with\b/gi, 'Applied'],
];

const FLUFF_RE = /\b(team player|hardworking|self-motivated|detail-oriented|passionate about technology|go-getter|synergy|results-driven)\b[,.]?\s*/gi;
const METRIC_RE = /(\b\d+(?:\.\d+)?\s*%|\b\d+(?:\.\d+)?\s*[x×]\b|\b\d+(?:,\d{3})+\+?|\b\d+\s*(?:ms|sec|s|k|m|b|qps|rps|req\/s|users|requests|services|apis|hrs?|hours?|days?|gb|tb|mb|tests)\b|\$\s*\d[\d,.]*[kmb]?|₹\s*\d[\d,.]*)/i;

function improveBulletLine(raw = '', roleId = 'sde1') {
  let text = String(raw || '').replace(/^[-•*▪▸]\s*/, '').trim();
  if (!text) return { text: '', upgradedVerb: false, addedPlaceholder: false };

  let upgradedVerb = false;
  for (const [pattern, replacement] of VERB_UPGRADES) {
    if (pattern.test(text)) {
      text = text.replace(pattern, replacement);
      upgradedVerb = true;
    }
  }
  text = text.replace(FLUFF_RE, '').replace(/\s{2,}/g, ' ').trim();
  if (!text) return { text: '', upgradedVerb, addedPlaceholder: false };
  text = text[0].toUpperCase() + text.slice(1);
  if (!/[.!?]$/.test(text)) text += '.';

  let addedPlaceholder = false;
  if (text.split(/\s+/).length >= 5 && !METRIC_RE.test(text)) {
    const cue =
      roleId === 'intern' || roleId === 'entry'
        ? '[add real metric: e.g., X users, Y% faster, or Z tests]'
        : roleId === 'sde3' || roleId === 'staff'
        ? '[add impact: e.g., p95 -X%, $Y saved, or Z QPS]'
        : '[add metric: e.g., -X% latency, Y req/s, or Z% faster]';
    text = `${text.slice(0, -1)} — ${cue}.`;
    addedPlaceholder = true;
  }

  return { text, upgradedVerb, addedPlaceholder };
}

function parseResumeSections(rawText = '') {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n').map((l) => l.trim());
  const sections = { header: [], summary: [], experience: [], projects: [], skills: [], education: [], other: [] };
  let current = 'header';

  const detectSection = (line) => {
    const clean = line.replace(/[:\-_]+$/, '').trim();
    if (clean.length > 36) return null;
    if (/^(summary|profile|objective|about)$/i.test(clean)) return 'summary';
    if (/^(experience|work experience|employment|work history|internships?)$/i.test(clean)) return 'experience';
    if (/^(projects?|personal projects?|academic projects?|key projects?|open[- ]source)$/i.test(clean)) return 'projects';
    if (/^(skills?|technical skills?|technologies|tech stack|tools & technologies)$/i.test(clean)) return 'skills';
    if (/^(education|academics?)$/i.test(clean)) return 'education';
    if (/^(links?|profiles?|certifications?|achievements?|awards?|publications?|honors?)$/i.test(clean)) return 'other';
    return null;
  };

  for (const line of lines) {
    if (!line) continue;
    const hit = detectSection(line);
    if (hit) {
      current = hit;
      continue;
    }
    sections[current].push(line);
  }
  return sections;
}

function buildRoleSummary({ role, yoe, domain, matchedSkills, companyName, companyTrack }) {
  const exp = ROLE_EXPECTATIONS[role?.id || 'sde1'] || ROLE_EXPECTATIONS.sde1;
  const topStack = matchedSkills.slice(0, 5).join(', ');
  const target = companyName?.trim() || companyTrack?.shortLabel || 'high-bar engineering teams';
  const focus =
    role?.id === 'intern' || role?.id === 'entry'
      ? `hands-on projects, strong CS fundamentals, and reliable shipped code`
      : role?.id === 'sde2'
      ? `scalable production systems, measurable performance wins, and end-to-end ownership`
      : role?.id === 'sde3' || role?.id === 'staff'
      ? `distributed architecture, technical leadership, reliability, and high-leverage engineering outcomes`
      : `production APIs/features, clean testing practices, and measurable delivery`;
  return `${exp.label} (${yoe === 0 ? 'Student / New Grad' : `${yoe}+ yrs`}) focused on ${domain?.label || 'Software Engineering'} — bringing ${focus}${topStack ? ` with ${topStack}` : ''}. Tailored for ${target}.`;
}

function groupLinesIntoEntries(lines = [], roleId = 'sde1') {
  const entries = [];
  let current = null;
  let upgradedCount = 0;
  let placeholderCount = 0;

  for (const line of lines) {
    const isBullet = /^[-•*▪▸]\s+/.test(line);
    if (!isBullet && (!current || current.bullets.length > 0 || line.includes('|') || line.includes('—') || line.length < 78)) {
      if (current && (current.bullets.length > 0 || !line.startsWith('('))) {
        entries.push(current);
        current = null;
      }
      if (!current) {
        current = { heading: line, bullets: [] };
        continue;
      }
    }
    if (!current) current = { heading: 'Engineering Impact', bullets: [] };
    const up = improveBulletLine(line, roleId);
    if (up.text) {
      current.bullets.push(up.text);
      if (up.upgradedVerb) upgradedCount += 1;
      if (up.addedPlaceholder) placeholderCount += 1;
    }
  }
  if (current) entries.push(current);
  return { entries, upgradedCount, placeholderCount };
}

function collectAllUniqueLinks(resumeText = '', extractedLinks = []) {
  const rawList = [...(Array.isArray(extractedLinks) ? extractedLinks : [])];
  const fullUrlRe = /(?:https?:\/\/|mailto:)[^\s|)>"'\]]+/gi;
  const bareDomainRe = /(?:^|[\s|,(])((?:www\.)?(?:github\.com|linkedin\.com|leetcode\.com|codeforces\.com|codechef\.com|hackerrank\.com|medium\.com|gitlab\.com|kaggle\.com|huggingface\.co)\/[A-Za-z0-9._~:/?#[\]@!$&'*+,;=-]+)/gi;

  for (const m of String(resumeText || '').matchAll(fullUrlRe)) rawList.push(m[0]);
  for (const m of String(resumeText || '').matchAll(bareDomainRe)) rawList.push(m[1]);

  const seen = new Set();
  const out = [];
  for (const raw of rawList) {
    const cleaned = String(raw || '').replace(/^mailto:/i, '').trim().replace(/[),.;]+$/, '');
    if (!cleaned || /^tel:/i.test(cleaned)) continue;
    const key = cleaned.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

export function fallbackImproveResume({
  resumeText = '',
  extractedLinks = [],
  fileName = '',
  pageCount = null,
  role,
  yoe = 0,
  domain,
  companyTrack,
  companyName = '',
}) {
  const beforeReview = fallbackReviewResume({ resumeText, extractedLinks, fileName, pageCount, role, yoe, domain, companyTrack, companyName });
  const sections = parseResumeSections(resumeText);
  const roleId = role?.id || 'sde1';
  const rawLower = String(resumeText || '').toLowerCase();

  // Header extraction — preserve ALL real links verbatim!
  const emailMatch = resumeText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = resumeText.match(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{3,5}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  const allFoundLinks = collectAllUniqueLinks(resumeText, extractedLinks).filter(
    (l) => !emailMatch || l.toLowerCase() !== emailMatch[0].toLowerCase()
  );

  const firstHeaderLine = sections.header[0] || '';
  const guessedName = firstHeaderLine.split('|')[0].replace(/[<>,]+$/g, '').trim();
  const cleanName = guessedName && guessedName.length <= 44 && !guessedName.includes('@') ? guessedName : '[Your Full Name]';

  const contactBits = [
    emailMatch?.[0] || '[email@domain.com]',
    phoneMatch?.[0] || '',
  ].filter(Boolean);

  // Keep every existing link verbatim (never replace real links with placeholders!)
  const links = [...allFoundLinks];
  const placeholdersToFill = [];
  const hasGithub = links.some((l) => /github\.com|gitlab\.com/i.test(l));
  const hasLinkedin = links.some((l) => /linkedin\.com/i.test(l));
  if (!hasGithub) {
    links.push('[github.com/yourusername]');
    placeholdersToFill.push('Add your GitHub URL in the header so senior reviewers can verify code.');
  }
  if (!hasLinkedin) {
    links.push('[linkedin.com/in/yourprofile]');
    placeholdersToFill.push('Add your LinkedIn profile URL in the header.');
  }

  // Experience & Projects restructuring
  const expParsed = groupLinesIntoEntries(sections.experience, roleId);
  const projParsed = groupLinesIntoEntries(sections.projects, roleId);

  const experience = expParsed.entries.map((entry) => {
    const parts = entry.heading.split('|').map((p) => p.trim());
    const roleAndComp = parts[0].split(/[-—–@]/).map((p) => p.trim());
    return {
      role: roleAndComp[0] || 'Software Engineer',
      company: roleAndComp[1] || '',
      dates: parts.find((p) => /\b20\d{2}\b|\bpresent\b|\bcurrent\b/i.test(p)) || '',
      location: parts.length > 2 ? parts[parts.length - 1] : '',
      bullets: entry.bullets,
    };
  });

  const projects = projParsed.entries.map((entry) => {
    const paren = entry.heading.match(/\(([^)]+)\)/);
    const nameClean = entry.heading.replace(/\([^)]+\)/, '').split(/[—–|]/)[0].replace(/^[-•*]\s*/, '').trim();
    const linkInLine = entry.heading.match(/(?:https?:\/\/|github\.com\/)[^\s|)]+/i);
    return {
      name: nameClean || 'Technical Project',
      techStack: paren ? paren[1].trim() : '',
      link: linkInLine ? linkInLine[0] : '',
      bullets: entry.bullets,
    };
  });

  // If user pasted unstructured text with no section headings, turn lines into a crisp Experience/Projects block
  let fallbackBulletsCount = 0;
  if (experience.length === 0 && projects.length === 0 && sections.header.length > 1) {
    const bodyLines = sections.header.slice(1).filter((l) => l.length > 18);
    const parsedBody = groupLinesIntoEntries(bodyLines, roleId);
    parsedBody.entries.forEach((entry) => {
      projects.push({
        name: 'Key Engineering Work',
        techStack: beforeReview.matchedKeywords.slice(0, 4).join(', '),
        link: '',
        bullets: entry.bullets,
      });
    });
    fallbackBulletsCount = parsedBody.placeholderCount;
  }

  // Skills grouping
  const rawSkillsText = sections.skills.join(', ').replace(/^skills?:?\s*/i, '').trim();
  const detectedSkills = beforeReview.matchedKeywords || [];
  const skills = [];
  if (rawSkillsText) {
    skills.push({ category: 'Core Stack', items: rawSkillsText.split(/[,;|•]+/).map((s) => s.trim()).filter(Boolean).slice(0, 22) });
  } else if (detectedSkills.length) {
    skills.push({ category: 'Detected Skills', items: detectedSkills });
  }
  const missingHighlight = (beforeReview.missingKeywords || []).slice(0, 6);

  // Education
  const education = sections.education.length
    ? [{
        school: sections.education[0].split('|')[0].trim(),
        degree: '',
        dates: (sections.education.join(' ').match(/\b20\d{2}(?:\s*[-–]\s*(?:20\d{2}|present))?\b/i) || [''])[0],
        details: sections.education.slice(1).join(' | ').trim() || sections.education[0].split('|').slice(1).join(' | ').trim(),
      }]
    : [{
        school: '[University / Institute Name]',
        degree: '[Degree, e.g., B.Tech Computer Science]',
        dates: '[Grad Year]',
        details: '[GPA / Relevant Coursework: DSA, OS, DBMS, Networks]',
      }];

  if (!sections.education.length) {
    placeholdersToFill.push('Fill in your real Education details (degree, school, graduation year).');
  }

  const totalUpgraded = expParsed.upgradedCount + projParsed.upgradedCount;
  const totalPlaceholders = expParsed.placeholderCount + projParsed.placeholderCount + fallbackBulletsCount;
  if (totalPlaceholders > 0) {
    placeholdersToFill.unshift(`Replace the ${totalPlaceholders} [bracketed metric] prompt${totalPlaceholders === 1 ? '' : 's'} with your real numbers (never fabricate metrics).`);
  }
  if (missingHighlight.length) {
    placeholdersToFill.push(`Only add these ${domain?.shortLabel || 'domain'} keywords if you truly used them: ${missingHighlight.join(', ')}.`);
  }

  const structured = {
    header: {
      name: cleanName,
      contactLine: contactBits.join(' | '),
      links,
    },
    summary: buildRoleSummary({ role, yoe, domain, matchedSkills: detectedSkills, companyName, companyTrack }),
    skills,
    experience,
    projects,
    education,
  };

  // Re-build plain text representation for score estimate & editing (keeping ALL links verbatim!)
  const textParts = [
    structured.header.name,
    [structured.header.contactLine, ...structured.header.links].filter(Boolean).join(' | '),
    '',
    'SUMMARY',
    structured.summary,
    '',
    ...(structured.skills.length
      ? ['SKILLS', ...structured.skills.map((g) => `${g.category}: ${g.items.join(', ')}`), '']
      : []),
    ...(structured.experience.length
      ? ['EXPERIENCE', ...structured.experience.flatMap((e) => [`${e.role}${e.company ? ` — ${e.company}` : ''}${e.dates ? ` | ${e.dates}` : ''}`, ...e.bullets.map((b) => `- ${b}`), ''])]
      : []),
    ...(structured.projects.length
      ? ['PROJECTS', ...structured.projects.flatMap((p) => [`${p.name}${p.techStack ? ` (${p.techStack})` : ''}${p.link ? ` | ${p.link}` : ''}`, ...p.bullets.map((b) => `- ${b}`), ''])]
      : []),
    'EDUCATION',
    ...structured.education.map((ed) => [ed.school, ed.degree, ed.dates, ed.details].filter(Boolean).join(' | ')),
  ];
  const improvedText = textParts.join('\n').trim();
  const afterReview = fallbackReviewResume({
    resumeText: improvedText,
    extractedLinks: allFoundLinks,
    fileName,
    pageCount: 1,
    role,
    yoe,
    domain,
    companyTrack,
    companyName,
  });

  const changesApplied = [
    'Reformatted into a clean single-column, ATS-parseable engineering layout (Summary → Skills → Experience → Projects → Education).',
    `Preserved ${allFoundLinks.length} original link${allFoundLinks.length === 1 ? '' : 's'} verbatim as clickable hyperlinks in the exported PDF.`,
    `Added a crisp 2-line summary calibrated specifically for ${role?.label || 'SWE'} (${yoe} YoE) · ${domain?.shortLabel || 'Engineering'}.`,
    totalUpgraded > 0
      ? `Upgraded ${totalUpgraded} weak passive phrase${totalUpgraded === 1 ? '' : 's'} (e.g., "worked on" / "responsible for") to strong ownership verbs.`
      : 'Tightened bullet phrasing and stripped fluff buzzwords for faster 30-second senior-dev scanning.',
    totalPlaceholders > 0
      ? `Inserted ${totalPlaceholders} [metric] prompt${totalPlaceholders === 1 ? '' : 's'} on unquantified bullets so you can plug in real impact stats.`
      : 'Preserved all your existing real metrics and technical stack details.',
  ];
  if (rawLower.includes('team player') || rawLower.includes('hardworking')) {
    changesApplied.push('Removed generic soft-skill clichés in favor of concrete technical signal.');
  }

  return {
    structured,
    plainText: improvedText,
    changesApplied,
    placeholdersToFill,
    beforeScore: beforeReview.scoreOutOf100,
    afterScore: Math.max(beforeReview.scoreOutOf100, afterReview.scoreOutOf100),
    targetScoreNote: 'Replace any [bracketed] prompts with your true metrics, links, and project outcomes, then click Re-rate to reach 95–100/100.',
    engine: 'rubric-fallback',
    notice: 'Optimized locally with the built-in ATS & senior-dev rewriter (no API key required). Connect a free Gemini, Groq, or OpenRouter key (or OpenAI/Claude) in AI Settings for deep custom AI rewriting of every bullet.',
  };
}

