/**
 * Pure client-side helpers for:
 * 1) Job Description (JD) keyword extraction & resume-vs-JD match scoring.
 * 2) Resume project/experience extraction for personalized Behavioral / HM rounds.
 * 3) STAR (Situation, Task, Action, Result) structure checking.
 */

const TECH_TERMS = [
  'javascript', 'typescript', 'react', 'next.js', 'nextjs', 'vue', 'angular', 'node.js', 'nodejs',
  'express', 'python', 'django', 'fastapi', 'flask', 'java', 'spring boot', 'spring', 'kotlin',
  'go', 'golang', 'rust', 'c++', 'c#', '.net', 'ruby', 'rails', 'php', 'sql', 'postgresql',
  'postgres', 'mysql', 'mongodb', 'redis', 'kafka', 'rabbitmq', 'sqs', 'grpc', 'graphql', 'rest',
  'api', 'microservices', 'distributed systems', 'system design', 'docker', 'kubernetes', 'k8s',
  'terraform', 'aws', 'gcp', 'azure', 'ci/cd', 'github actions', 'jenkins', 'linux', 'nginx',
  'prometheus', 'grafana', 'datadog', 'opentelemetry', 'elasticsearch', 'opensearch', 'spark',
  'airflow', 'snowflake', 'bigquery', 'dbt', 'pytorch', 'tensorflow', 'scikit-learn', 'llm',
  'rag', 'transformers', 'nlp', 'computer vision', 'cuda', 'mlops', 'tailwind', 'css', 'html',
  'webpack', 'vite', 'redux', 'zustand', 'playwright', 'cypress', 'jest', 'vitest', 'junit',
  'pytest', 'testing', 'unit tests', 'observability', 'caching', 'sharding', 'load balancing',
  'event-driven', 'websockets', 'oauth', 'jwt', 'security', 'accessibility', 'a11y', 'core web vitals',
  'performance', 'scalability', 'reliability', 'latency', 'throughput', 'idempotency',
];

const DISPLAY_MAP = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  react: 'React',
  'next.js': 'Next.js',
  nextjs: 'Next.js',
  'node.js': 'Node.js',
  nodejs: 'Node.js',
  'spring boot': 'Spring Boot',
  postgresql: 'PostgreSQL',
  postgres: 'PostgreSQL',
  mysql: 'MySQL',
  mongodb: 'MongoDB',
  redis: 'Redis',
  kafka: 'Kafka',
  rabbitmq: 'RabbitMQ',
  grpc: 'gRPC',
  graphql: 'GraphQL',
  rest: 'REST',
  api: 'APIs',
  sql: 'SQL',
  aws: 'AWS',
  gcp: 'GCP',
  azure: 'Azure',
  'ci/cd': 'CI/CD',
  k8s: 'Kubernetes',
  kubernetes: 'Kubernetes',
  docker: 'Docker',
  'c++': 'C++',
  'c#': 'C#',
  '.net': '.NET',
  llm: 'LLM',
  rag: 'RAG',
  nlp: 'NLP',
  cuda: 'CUDA',
  mlops: 'MLOps',
  oauth: 'OAuth',
  jwt: 'JWT',
  a11y: 'Accessibility',
};

function formatTerm(term) {
  if (DISPLAY_MAP[term]) return DISPLAY_MAP[term];
  return term
    .split(' ')
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ');
}

function escapeRe(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(textLower, term) {
  if (!textLower || !term) return false;
  if (/^[a-z0-9 ]+$/.test(term)) {
    const re = new RegExp(`(^|[^a-z0-9])${escapeRe(term)}([^a-z0-9]|$)`, 'i');
    return re.test(textLower);
  }
  return textLower.includes(term);
}

export function analyzeJobDescriptionMatch(jdText = '', resumeText = '') {
  const jdClean = String(jdText || '').trim();
  if (jdClean.length < 20) {
    return {
      hasJd: false,
      matchPercent: 0,
      matchedKeywords: [],
      missingKeywords: [],
      totalKeywords: 0,
      suggestedFocus: [],
    };
  }

  const jdLower = jdClean.toLowerCase();
  const resumeLower = String(resumeText || '').toLowerCase();

  const seenCanonical = new Set();
  const jdTerms = [];
  for (const term of TECH_TERMS) {
    if (!containsTerm(jdLower, term)) continue;
    const label = formatTerm(term);
    if (seenCanonical.has(label.toLowerCase())) continue;
    seenCanonical.add(label.toLowerCase());
    jdTerms.push({ term, label });
  }

  const matched = [];
  const missing = [];
  for (const item of jdTerms) {
    const hasExact = containsTerm(resumeLower, item.term);
    const hasLabel = containsTerm(resumeLower, item.label.toLowerCase());
    if (hasExact || hasLabel) matched.push(item.label);
    else missing.push(item.label);
  }

  const total = matched.length + missing.length;
  const matchPercent = total > 0 ? Math.round((matched.length / total) * 100) : 0;

  // Suggest interview focus tags based on JD
  const suggestedFocus = [];
  if (/(system design|distributed|scale|scalability|high availability|microservices)/i.test(jdClean)) {
    suggestedFocus.push('HLD / Distributed Systems');
  }
  if (/(algorithm|data structure|dsa|problem solving|leetcode)/i.test(jdClean)) {
    suggestedFocus.push('DSA');
  }
  if (/(react|frontend|ui|css|accessibility|web vitals|typescript)/i.test(jdClean)) {
    suggestedFocus.push('Frontend Deep-Dive');
  }
  if (/(machine learning|ml|ai|pytorch|llm|rag|nlp)/i.test(jdClean)) {
    suggestedFocus.push('ML / AI Systems');
  }
  if (/(ownership|cross-functional|mentor|lead|stakeholder|ambiguity)/i.test(jdClean)) {
    suggestedFocus.push('Behavioral / Leadership');
  }

  return {
    hasJd: true,
    matchPercent,
    matchedKeywords: matched.slice(0, 20),
    missingKeywords: missing.slice(0, 16),
    totalKeywords: total,
    suggestedFocus,
  };
}

export function extractResumeHighlights(resumeText = '') {
  const raw = String(resumeText || '').trim();
  if (raw.length < 40) {
    return { projects: [], roles: [], skills: [], quantifiedBullets: [] };
  }

  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const projects = [];
  const roles = [];
  const quantifiedBullets = [];
  let section = '';

  for (const line of lines) {
    const cleanHeader = line.replace(/[:\-_]+$/g, '').trim().toLowerCase();
    if (/^(projects?|personal projects?|selected projects?|academic projects?)$/.test(cleanHeader)) {
      section = 'projects';
      continue;
    }
    if (/^(experience|work experience|employment|internships?|professional experience)$/.test(cleanHeader)) {
      section = 'experience';
      continue;
    }
    if (/^(education|skills|technical skills|certifications?|awards?|links|achievements?)$/.test(cleanHeader)) {
      section = 'other';
      continue;
    }

    const isBullet = /^[-*•▪●]/.test(line);
    const cleanedLine = line.replace(/^[-*•▪●]\s*/, '').trim();

    if (isBullet && /\d+%|\$\d+|\d+x|\d+\s*(ms|s|sec|users|req|rps|qps|k|m|million|gb|tb)/i.test(cleanedLine)) {
      if (quantifiedBullets.length < 6) quantifiedBullets.push(cleanedLine.slice(0, 180));
    }

    if (section === 'projects' && !isBullet && cleanedLine.length >= 4 && cleanedLine.length <= 90) {
      const title = cleanedLine.split(/[|–—]| - /)[0].trim();
      if (title.length >= 3 && !projects.includes(title) && projects.length < 4) {
        projects.push(title);
      }
    }

    if (section === 'experience' && !isBullet && cleanedLine.length >= 4 && cleanedLine.length <= 100) {
      if (!/^(20\d\d|19\d\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(cleanedLine)) {
        const entry = cleanedLine.split(/\s{2,}|\t/)[0].trim();
        if (entry.length >= 4 && !roles.includes(entry) && roles.length < 4) {
          roles.push(entry);
        }
      }
    }
  }

  const lower = raw.toLowerCase();
  const skills = [];
  for (const term of TECH_TERMS) {
    if (containsTerm(lower, term)) {
      const label = formatTerm(term);
      if (!skills.includes(label)) skills.push(label);
    }
    if (skills.length >= 12) break;
  }

  return { projects, roles, skills, quantifiedBullets };
}

export function buildResumeBehavioralQuestion({ highlights, role, jdMatch }) {
  const project = highlights?.projects?.[0] || '';
  const experience = highlights?.roles?.[0] || '';
  const bullet = highlights?.quantifiedBullets?.[0] || '';
  const missingSkill = jdMatch?.missingKeywords?.[0] || '';
  const roleLabel = role?.label || 'Software Engineer';

  const anchor = project
    ? `your project **"${project}"**`
    : experience
      ? `your experience at **${experience}**`
      : 'your most technically challenging recent project';

  const metricClause = bullet
    ? `\n\n> Resume bullet noted: *"${bullet}"*`
    : '';

  const jdClause = missingSkill
    ? `\n- How would you ramp up or adapt this design if production requirements demanded **${missingSkill}**?`
    : '';

  return {
    id: `resume-beh-${Date.now()}`,
    type: 'behavioral',
    roundCategory: 'behavioral',
    title: project
      ? `Deep-Dive on "${project}" & Engineering Ownership`
      : experience
        ? `Technical Ownership & Trade-Offs at ${experience}`
        : 'Resume Deep-Dive: Hardest Technical Decision & Impact',
    difficulty: 'Medium',
    recency: 'Resume-Tailored HM Round',
    reportedCompany: 'Your Resume',
    askedInCompanies: ['Amazon', 'Google', 'Flipkart', 'Razorpay', 'Stripe'],
    sourcePlatform: 'Resume Deep-Dive',
    sourceNote: 'Generated directly from your uploaded resume highlights and target role.',
    companiesHint: 'Hiring Manager / Bar Raiser round based on your actual resume',
    tags: ['STAR Method', 'Resume Deep-Dive', 'Ownership', roleLabel],
    prompt: `Walk me through ${anchor} from problem statement to production outcome.${metricClause}

Answer using the **STAR method** (Situation, Task, Action, Result):
- What was the hardest technical trade-off or failure you faced, and what alternatives did you reject?
- What **exact part** did *you* own versus the rest of the team?
- If you had to ship this again at 10× scale, what would you change first?${jdClause}`,
    constraints: [
      'Structure your response with clear Situation, Task, Action, and Result sections',
      'Call out concrete metrics, latency/reliability numbers, or measurable outcomes',
      'Be explicit about personal ownership ("I" vs "we")',
    ],
    examples: [],
    hints: [
      'Spend ~15% on Situation/Task, ~60% on your specific Actions and trade-offs, and ~25% on measurable Results + learnings.',
      'Mention one mistake or constraint you hit and how you recovered — interviewers look for honest reflection.',
    ],
    starterCode: {},
    followUps: [
      'What metric would have told you early that this approach was failing in production?',
      'Describe a disagreement you had with a teammate or stakeholder during this project and how it resolved.',
      'Which technical shortcut did you intentionally take to ship faster, and what was the debt?',
    ],
    referenceApproach:
      'Strong answers open with a crisp 2-sentence Situation/Task, dedicate the bulk of detail to concrete personal Actions and trade-offs considered, quantify the Result (latency, revenue, bugs reduced, adoption), and close with a candid reflection on what to improve.',
    expectedKeywords: [
      'situation', 'task', 'action', 'result', 'trade-off', 'metric',
      'owned', 'impact', 'learned', 'scale', 'rollback', 'monitoring',
    ],
  };
}

export function checkStarStructure(text = '') {
  const s = String(text || '').toLowerCase();
  const hasSituation = /\b(situation|context|background|when i|at my|we had|problem was|facing|during)\b/.test(s);
  const hasTask = /\b(task|goal|responsibility|assigned|objective|needed to|had to|asked to|my role)\b/.test(s);
  const hasAction = /\b(i built|i designed|i implemented|i led|i refactored|i migrated|i debugged|i wrote|i added|i introduced|i profiled|action|approach|decided to|trade-off)\b/.test(s);
  const hasResult = /\b(result|outcome|impact|reduced|improved|increased|saved|shipped|launched|achieved|learned|latency|\d+%|\d+x|\d+\s*(ms|users|req|rps))\b/.test(s);

  const count = [hasSituation, hasTask, hasAction, hasResult].filter(Boolean).length;
  const wordCount = s.trim() ? s.trim().split(/\s+/).length : 0;

  let summary = 'Start describing a real project or conflict using Situation, Task, Action, and Result.';
  if (wordCount >= 15) {
    if (count === 4) summary = 'Strong STAR coverage — all four elements detected.';
    else if (count >= 2) summary = 'Good start — add the missing STAR pieces below for a tighter HM answer.';
    else summary = 'Needs clearer structure — explicitly state the context, your own actions, and measurable results.';
  }

  return {
    situation: hasSituation,
    task: hasTask,
    action: hasAction,
    result: hasResult,
    count,
    wordCount,
    summary,
  };
}
