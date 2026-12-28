export const ROLES = [
  {
    id: 'intern',
    label: 'SWE Intern',
    shortLabel: 'Intern',
    yoeRange: [0, 0],
    defaultYoe: 0,
    levelTag: 'L2 · Intern',
    focus: 'Core DSA fundamentals, clean coding, CS basics, and learning agility.',
  },
  {
    id: 'entry',
    label: 'Entry-Level / New Grad',
    shortLabel: 'Entry-Level',
    yoeRange: [0, 1],
    defaultYoe: 0,
    levelTag: 'L3 · New Grad',
    focus: 'Problem solving, data structures, debugging, and project depth.',
  },
  {
    id: 'sde1',
    label: 'SDE-1',
    shortLabel: 'SDE-1',
    yoeRange: [1, 2],
    defaultYoe: 1,
    levelTag: 'L3 / L4 · Early Career',
    focus: 'Strong coding execution, practical APIs/UI, testing, and clear communication.',
  },
  {
    id: 'sde2',
    label: 'SDE-2',
    shortLabel: 'SDE-2',
    yoeRange: [2, 5],
    defaultYoe: 3,
    levelTag: 'L4 / L5 · Mid-Senior',
    focus: 'Complex coding, LLD/machine coding, scalable system design, and ownership.',
  },
  {
    id: 'sde3',
    label: 'SDE-3 / Senior Engineer',
    shortLabel: 'SDE-3',
    yoeRange: [5, 8],
    defaultYoe: 6,
    levelTag: 'L5 / L6 · Senior',
    focus: 'Ambiguous architecture, distributed trade-offs, technical leadership, and reliability.',
  },
  {
    id: 'staff',
    label: 'Staff / Principal Engineer',
    shortLabel: 'Staff+',
    yoeRange: [8, 15],
    defaultYoe: 10,
    levelTag: 'L6 / L7 · Staff+',
    focus: 'Org-wide architecture, cross-team technical strategy, performance at scale, and mentorship.',
  },
];

export const DOMAINS = [
  {
    id: 'sde',
    label: 'General SDE',
    shortLabel: 'SDE',
    tagline: 'DSA, LLD, System Design & Engineering Bar',
    skills: ['Algorithms', 'Object-Oriented Design', 'System Design', 'Concurrency', 'Behavioral'],
  },
  {
    id: 'frontend',
    label: 'Frontend Developer',
    shortLabel: 'Frontend',
    tagline: 'React, JS Internals, UI Architecture & Web Perf',
    skills: ['JavaScript/DOM', 'Machine Coding (UI)', 'Frontend Architecture', 'Performance & A11y', 'State'],
  },
  {
    id: 'backend',
    label: 'Backend Developer',
    shortLabel: 'Backend',
    tagline: 'APIs, Databases, Distributed Systems & Scale',
    skills: ['Data Modeling', 'Concurrency', 'API & Microservices', 'Distributed Systems', 'Observability'],
  },
  {
    id: 'fullstack',
    label: 'Full-Stack Developer',
    shortLabel: 'Full-Stack',
    tagline: 'End-to-End Product Engineering & Architecture',
    skills: ['API + Schema Design', 'UI State & Data Flow', 'Auth & Security', 'System Integration', 'Trade-offs'],
  },
  {
    id: 'ml',
    label: 'ML / AI Engineer',
    shortLabel: 'ML / AI',
    tagline: 'ML Systems, LLMs, RAG, Modeling & Inference',
    skills: ['ML Fundamentals', 'Python & Tensor Coding', 'LLM / RAG Systems', 'Model Serving & Eval', 'Data Pipelines'],
  },
  {
    id: 'devops',
    label: 'DevOps / SRE',
    shortLabel: 'DevOps / SRE',
    tagline: 'Reliability, Infra, CI/CD, Linux & Incident Response',
    skills: ['Networking & Linux', 'Reliability Design', 'Incident Debugging', 'IaC & Containers', 'SLOs'],
  },
];

export const COMPANY_TRACKS = [
  {
    id: 'faang',
    label: 'Big Tech / FAANG-Style',
    shortLabel: 'Big Tech',
    examples: 'Google, Meta, Amazon, Microsoft, Apple',
    styleSummary: 'High algorithmic rigor, optimal complexity proofs, large-scale distributed design, and structured behavioral leadership principles.',
    patternBadge: 'OA/DSA → Coding → Scale Design → Bar Raiser',
    rubricEmphasis: ['Optimal Time/Space Complexity', 'Clear Communication & Edge Cases', 'Global Scale & Fault Tolerance', 'Leadership Signal'],
  },
  {
    id: 'startup',
    label: 'High-Growth Startups',
    shortLabel: 'Startups',
    examples: 'Stripe, Linear, Airbnb, Datadog, Vercel, Razorpay',
    styleSummary: 'Practical real-world coding, bug hunting, API/product integration, pragmatic trade-offs, and fast high-ownership execution.',
    patternBadge: 'Practical Coding → Debugging/Feature → Product Design → Founder/Culture',
    rubricEmphasis: ['Working Maintainable Code', 'Pragmatic Trade-offs', 'Product & User Thinking', 'Ownership & Velocity'],
  },
  {
    id: 'indian_product',
    label: 'Indian Product Companies',
    shortLabel: 'India Product',
    examples: 'Flipkart, Swiggy, Zomato, PhonePe, CRED, Atlassian India, Uber India',
    styleSummary: 'Balanced DSA speed combined with dedicated Machine Coding / Low-Level Design (LLD) rounds, High-Level Design (HLD), and Hiring Manager deep-dives.',
    patternBadge: 'PS/DS → Machine Coding (LLD) → HLD System Design → Hiring Manager',
    rubricEmphasis: ['Clean Extensible LLD', 'End-to-End Correctness', 'Peak Traffic Resilience', 'Real-World Execution'],
  },
];

export const ROUND_TYPES = {
  dsa: {
    id: 'dsa',
    label: 'DSA & Problem Solving',
    shortLabel: 'DSA',
    durationMin: 45,
    description: 'Algorithmic coding, complexity analysis, dry-run, and edge case handling.',
    rubricWeights: [
      { key: 'correctness', label: 'Approach & Correctness', weight: 35 },
      { key: 'complexity', label: 'Time & Space Complexity', weight: 20 },
      { key: 'edge_cases', label: 'Edge Cases & Trade-offs', weight: 15 },
      { key: 'communication', label: 'Reasoning & Communication', weight: 20 },
      { key: 'code_quality', label: 'Code Execution (Optional)', weight: 10 },
    ],
  },
  practical_coding: {
    id: 'practical_coding',
    label: 'Practical Coding & Debugging',
    shortLabel: 'Practical Coding',
    durationMin: 50,
    description: 'Build or debug a realistic production-style module with clean interfaces and tests.',
    rubricWeights: [
      { key: 'correctness', label: 'Approach & Coverage', weight: 35 },
      { key: 'edge_cases', label: 'Error Handling & Edge Cases', weight: 20 },
      { key: 'complexity', label: 'Efficiency & Trade-offs', weight: 15 },
      { key: 'communication', label: 'Technical Clarity', weight: 20 },
      { key: 'code_quality', label: 'Code Syntax (Optional)', weight: 10 },
    ],
  },
  lld: {
    id: 'lld',
    label: 'Machine Coding & LLD',
    shortLabel: 'LLD / Machine Coding',
    durationMin: 60,
    description: 'Design extensible classes, interfaces, state models, and working core logic.',
    rubricWeights: [
      { key: 'design', label: 'Modularity & Extensibility', weight: 35 },
      { key: 'correctness', label: 'Requirement Coverage', weight: 25 },
      { key: 'communication', label: 'Schema & API Clarity', weight: 20 },
      { key: 'edge_cases', label: 'Concurrency & Edge Cases', weight: 10 },
      { key: 'code_quality', label: 'Code Craft (Optional)', weight: 10 },
    ],
  },
  system_design: {
    id: 'system_design',
    label: 'System Design (HLD)',
    shortLabel: 'System Design',
    durationMin: 50,
    description: 'Requirements, capacity estimates, architecture diagram, data model, and failure handling.',
    rubricWeights: [
      { key: 'requirements', label: 'Requirements & Scale Math', weight: 15 },
      { key: 'design', label: 'Architecture & Data Flow', weight: 30 },
      { key: 'data_model', label: 'Data Model & API Contracts', weight: 20 },
      { key: 'reliability', label: 'Bottlenecks & Fault Tolerance', weight: 20 },
      { key: 'communication', label: 'Trade-offs & Clarity', weight: 15 },
    ],
  },
  domain_deep_dive: {
    id: 'domain_deep_dive',
    label: 'Domain Deep-Dive',
    shortLabel: 'Domain Deep-Dive',
    durationMin: 45,
    description: 'Role-specific internals across Frontend, Backend, Full-Stack, ML/AI, or SRE.',
    rubricWeights: [
      { key: 'depth', label: 'Technical Depth & Internals', weight: 30 },
      { key: 'correctness', label: 'Accuracy & Best Practices', weight: 25 },
      { key: 'design', label: 'Practical Application', weight: 20 },
      { key: 'edge_cases', label: 'Failure Modes & Perf', weight: 10 },
      { key: 'communication', label: 'Structured Explanation', weight: 15 },
    ],
  },
  behavioral: {
    id: 'behavioral',
    label: 'Hiring Manager & Behavioral',
    shortLabel: 'Behavioral / HM',
    durationMin: 40,
    description: 'Past impact, conflict resolution, ownership, ambiguity, and engineering judgment.',
    rubricWeights: [
      { key: 'structure', label: 'STAR Structure & Clarity', weight: 20 },
      { key: 'impact', label: 'Ownership & Measurable Impact', weight: 30 },
      { key: 'depth', label: 'Technical Judgment', weight: 20 },
      { key: 'growth', label: 'Self-Awareness & Reflection', weight: 15 },
      { key: 'communication', label: 'Executive Communication', weight: 15 },
    ],
  },
};

export const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', ext: 'js' },
  { id: 'typescript', label: 'TypeScript', ext: 'ts' },
  { id: 'python', label: 'Python', ext: 'py' },
  { id: 'java', label: 'Java', ext: 'java' },
  { id: 'cpp', label: 'C++', ext: 'cpp' },
  { id: 'go', label: 'Go', ext: 'go' },
  { id: 'sql', label: 'SQL', ext: 'sql' },
  { id: 'pseudocode', label: 'Pseudocode / Design', ext: 'txt' },
];

export function isHldMandatoryRole(roleId) {
  return roleId === 'sde1' || roleId === 'sde2' || roleId === 'sde3';
}

/**
 * Generates a realistic multi-round company interview loop
 * matching Role × Domain × Company Track.
 * HLD (system_design) is mandatory for SDE-1, SDE-2, and SDE-3.
 */
export function buildInterviewLoop({ roleId, domainId, companyTrackId }) {
  const isJunior = roleId === 'intern' || roleId === 'entry';
  const isSde1 = roleId === 'sde1';
  const isSeniorPlus = roleId === 'sde3' || roleId === 'staff';

  let rounds;

  if (companyTrackId === 'indian_product') {
    if (isJunior) {
      rounds = [
        { roundNumber: 1, type: 'dsa', label: 'Round 1 · Online / PS-DS Screening', durationMin: 40 },
        { roundNumber: 2, type: 'practical_coding', label: 'Round 2 · Coding & CS Fundamentals', durationMin: 45 },
        { roundNumber: 3, type: 'behavioral', label: 'Round 3 · Hiring Manager & Culture', durationMin: 30 },
      ];
    } else if (isSde1) {
      rounds = [
        { roundNumber: 1, type: 'dsa', label: 'Round 1 · Problem Solving & DS', durationMin: 45 },
        { roundNumber: 2, type: 'lld', label: 'Round 2 · Machine Coding / LLD', durationMin: 60 },
        { roundNumber: 3, type: 'system_design', label: 'Round 3 · High-Level Design (HLD)', durationMin: 45 },
        { roundNumber: 4, type: 'domain_deep_dive', label: `Round 4 · ${getDomainShort(domainId)} Deep-Dive`, durationMin: 45 },
        { roundNumber: 5, type: 'behavioral', label: 'Round 5 · Hiring Manager', durationMin: 35 },
      ];
    } else if (isSeniorPlus) {
      rounds = [
        { roundNumber: 1, type: 'dsa', label: 'Round 1 · Algorithmic Problem Solving', durationMin: 45 },
        { roundNumber: 2, type: 'lld', label: 'Round 2 · Extensible LLD / Architecture', durationMin: 60 },
        { roundNumber: 3, type: 'system_design', label: 'Round 3 · High-Level System Design (HLD)', durationMin: 55 },
        { roundNumber: 4, type: 'domain_deep_dive', label: `Round 4 · ${getDomainShort(domainId)} Craft & Scale`, durationMin: 45 },
        { roundNumber: 5, type: 'behavioral', label: 'Round 5 · VP / Hiring Manager Bar', durationMin: 40 },
      ];
    } else {
      rounds = [
        { roundNumber: 1, type: 'dsa', label: 'Round 1 · PS/DS Coding', durationMin: 45 },
        { roundNumber: 2, type: 'lld', label: 'Round 2 · Machine Coding (LLD)', durationMin: 60 },
        { roundNumber: 3, type: 'system_design', label: 'Round 3 · High-Level Design (HLD)', durationMin: 50 },
        { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Hiring Manager & Projects', durationMin: 40 },
      ];
    }
  } else if (companyTrackId === 'startup') {
    if (isJunior) {
      rounds = [
        { roundNumber: 1, type: 'practical_coding', label: 'Round 1 · Practical Coding Screen', durationMin: 45 },
        { roundNumber: 2, type: 'domain_deep_dive', label: `Round 2 · ${getDomainShort(domainId)} Pairing & APIs`, durationMin: 45 },
        { roundNumber: 3, type: 'behavioral', label: 'Round 3 · Founder / Team Fit', durationMin: 30 },
      ];
    } else if (isSde1) {
      rounds = [
        { roundNumber: 1, type: 'practical_coding', label: 'Round 1 · Real-World Feature Coding', durationMin: 50 },
        { roundNumber: 2, type: 'domain_deep_dive', label: `Round 2 · ${getDomainShort(domainId)} Debugging & Craft`, durationMin: 45 },
        { roundNumber: 3, type: 'system_design', label: 'Round 3 · High-Level Design (HLD)', durationMin: 45 },
        { roundNumber: 4, type: 'lld', label: 'Round 4 · Pragmatic Design & Schema', durationMin: 45 },
        { roundNumber: 5, type: 'behavioral', label: 'Round 5 · Ownership & Product Fit', durationMin: 35 },
      ];
    } else {
      rounds = [
        { roundNumber: 1, type: 'practical_coding', label: 'Round 1 · Integration & Refactoring', durationMin: 50 },
        { roundNumber: 2, type: 'system_design', label: 'Round 2 · High-Level Architecture (HLD)', durationMin: 50 },
        { roundNumber: 3, type: 'domain_deep_dive', label: `Round 3 · ${getDomainShort(domainId)} Deep-Dive`, durationMin: 45 },
        { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Founder / Engineering Manager', durationMin: 40 },
      ];
    }
  } else {
    // Default: Big Tech / FAANG-Style
    if (isJunior) {
      rounds = [
        { roundNumber: 1, type: 'dsa', label: 'Round 1 · Technical Phone Screen (DSA)', durationMin: 45 },
        { roundNumber: 2, type: 'dsa', label: 'Round 2 · Coding & Problem Solving', durationMin: 45 },
        { roundNumber: 3, type: 'behavioral', label: 'Round 3 · Behavioral & Fundamentals', durationMin: 35 },
      ];
    } else if (isSde1) {
      rounds = [
        { roundNumber: 1, type: 'dsa', label: 'Round 1 · Coding Screen (DSA)', durationMin: 45 },
        { roundNumber: 2, type: 'dsa', label: 'Round 2 · Algorithms & Data Structures', durationMin: 45 },
        { roundNumber: 3, type: 'system_design', label: 'Round 3 · High-Level Design (HLD)', durationMin: 45 },
        { roundNumber: 4, type: 'domain_deep_dive', label: `Round 4 · ${getDomainShort(domainId)} & Object Design`, durationMin: 45 },
        { roundNumber: 5, type: 'behavioral', label: 'Round 5 · Leadership Principles', durationMin: 35 },
      ];
    } else if (isSeniorPlus) {
      rounds = [
        { roundNumber: 1, type: 'dsa', label: 'Round 1 · Algorithmic Coding', durationMin: 45 },
        { roundNumber: 2, type: 'system_design', label: 'Round 2 · Distributed Systems Design (HLD)', durationMin: 55 },
        { roundNumber: 3, type: 'domain_deep_dive', label: `Round 3 · ${getDomainShort(domainId)} Architecture`, durationMin: 50 },
        { roundNumber: 4, type: 'lld', label: 'Round 4 · Low-Level Design & Code Craft', durationMin: 50 },
        { roundNumber: 5, type: 'behavioral', label: 'Round 5 · Bar Raiser / Staff Leadership', durationMin: 45 },
      ];
    } else {
      rounds = [
        { roundNumber: 1, type: 'dsa', label: 'Round 1 · Coding & Algorithms', durationMin: 45 },
        { roundNumber: 2, type: 'domain_deep_dive', label: `Round 2 · ${getDomainShort(domainId)} Coding & Depth`, durationMin: 45 },
        { roundNumber: 3, type: 'system_design', label: 'Round 3 · Large-Scale System Design (HLD)', durationMin: 50 },
        { roundNumber: 4, type: 'behavioral', label: 'Round 4 · Bar Raiser / Leadership', durationMin: 40 },
      ];
    }
  }

  return rounds;
}

function getDomainShort(domainId) {
  return DOMAINS.find((d) => d.id === domainId)?.shortLabel || 'Engineering';
}

export function getRoleById(id) {
  return ROLES.find((r) => r.id === id) || ROLES[3];
}

export function getDomainById(id) {
  return DOMAINS.find((d) => d.id === id) || DOMAINS[0];
}

export function getTrackById(id) {
  return COMPANY_TRACKS.find((t) => t.id === id) || COMPANY_TRACKS[0];
}
