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
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text);
  const hasGithub = /(github\.com\/|gitlab\.com\/|github)/i.test(lower);
  const hasLinkedin = /linkedin/i.test(lower);
  const hasLiveLink = /(https?:\/\/|vercel\.app|netlify\.app|render\.com|portfolio|demo)/i.test(lower);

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
    notice: 'Reviewed locally with the built-in senior-dev rubric (no API key required). Connect a Gemini, OpenAI, or Anthropic key in AI Settings for a deep line-by-line AI critique with custom rewrites of your actual bullets.',
  };
}
