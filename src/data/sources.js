/**
 * Unified directory of software engineering interview experience & question sources.
 * Includes live search URL builders so candidates can open real reported loops
 * for their target company directly from PrepLoop.
 */

const enc = (str) => encodeURIComponent(String(str || '').trim());

export const INTERVIEW_SOURCES = [
  {
    id: 'leetcode',
    platform: 'LeetCode Discuss',
    shortLabel: 'LeetCode',
    bestFor: 'DSA, Loops & Recent Compensation/Debriefs',
    region: 'Global + India',
    baseUrl: 'https://leetcode.com/discuss/interview-experience',
    buildSearchUrl: (q = '') =>
      q ? `https://leetcode.com/discuss/interview-experience?currentPage=1&orderBy=newest_to_oldest&query=${enc(q)}` : 'https://leetcode.com/discuss/interview-experience',
  },
  {
    id: 'gfg',
    platform: 'GeeksforGeeks',
    shortLabel: 'GFG',
    bestFor: 'Campus, SDE-1/2 & Full Round Logs',
    region: 'India',
    baseUrl: 'https://www.geeksforgeeks.org/interview-experiences/',
    buildSearchUrl: (q = '') =>
      q ? `https://www.geeksforgeeks.org/search/?q=${enc(`${q} interview experience`)}` : 'https://www.geeksforgeeks.org/interview-experiences/',
  },
  {
    id: 'code360',
    platform: 'Coding Ninjas / Code360',
    shortLabel: 'Code360',
    bestFor: 'Company-Wise OA & Tech Rounds',
    region: 'India',
    baseUrl: 'https://www.naukri.com/code360/interview-experiences',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`site:naukri.com/code360/interview-experiences ${q}`)}` : 'https://www.naukri.com/code360/interview-experiences',
  },
  {
    id: 'ambitionbox',
    platform: 'AmbitionBox',
    shortLabel: 'AmbitionBox',
    bestFor: 'India Product Tech & Service Round Lists',
    region: 'India',
    baseUrl: 'https://www.ambitionbox.com/interviews',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`site:ambitionbox.com/interviews ${q} software engineer`)}` : 'https://www.ambitionbox.com/interviews',
  },
  {
    id: 'takeuforward',
    platform: 'TakeUForward (Striver)',
    shortLabel: 'Striver / TUF',
    bestFor: 'Structured DSA Patterns & SDE Sheet',
    region: 'India + Global',
    baseUrl: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`site:takeuforward.org ${q} interview`)}` : 'https://takeuforward.org/interview-experience/',
  },
  {
    id: 'interviewbit',
    platform: 'InterviewBit',
    shortLabel: 'InterviewBit',
    bestFor: 'Company-Tagged DSA & System Design',
    region: 'India + Global',
    baseUrl: 'https://www.interviewbit.com/interview-questions/',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`site:interviewbit.com ${q} interview questions`)}` : 'https://www.interviewbit.com/interview-questions/',
  },
  {
    id: 'workattech',
    platform: 'WorkAt.Tech',
    shortLabel: 'WorkAt.Tech',
    bestFor: 'Machine Coding & LLD (Flipkart/PhonePe Style)',
    region: 'India',
    baseUrl: 'https://workat.tech/machine-coding/practice',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`site:workat.tech ${q}`)}` : 'https://workat.tech/machine-coding/practice',
  },
  {
    id: 'glassdoor',
    platform: 'Glassdoor',
    shortLabel: 'Glassdoor',
    bestFor: 'Candidate-Reported Questions & Hiring Bar',
    region: 'Global + India',
    baseUrl: 'https://www.glassdoor.co.in/Interview/index.htm',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`site:glassdoor.co.in/Interview ${q} software engineer`)}` : 'https://www.glassdoor.co.in/Interview/index.htm',
  },
  {
    id: 'teamblind',
    platform: 'TeamBlind',
    shortLabel: 'TeamBlind',
    bestFor: 'SDE-2 / SDE-3 / Staff+ Loops & Debriefs',
    region: 'Global',
    baseUrl: 'https://www.teamblind.com/',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`site:teamblind.com ${q} interview loop`)}` : 'https://www.teamblind.com/',
  },
  {
    id: 'reddit',
    platform: 'Reddit / r/developersIndia',
    shortLabel: 'Reddit',
    bestFor: 'Fresh Unfiltered 2025–2026 Loop Stories',
    region: 'India + Global',
    baseUrl: 'https://www.reddit.com/r/developersIndia/',
    buildSearchUrl: (q = '') =>
      q
        ? `https://www.reddit.com/search/?q=${enc(`${q} interview experience subreddit:developersIndia OR subreddit:cscareerquestions`)}`
        : 'https://www.reddit.com/r/developersIndia/search/?q=interview+experience&sort=new',
  },
  {
    id: 'hellointerview',
    platform: 'HelloInterview / ByteByteGo',
    shortLabel: 'HelloInterview',
    bestFor: 'Modern HLD & System Design Breakdowns',
    region: 'Global',
    baseUrl: 'https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`(site:hellointerview.com OR site:bytebytego.com) ${q}`)}` : 'https://www.hellointerview.com/learn/system-design/problem-breakdowns',
  },
  {
    id: 'greatfrontend',
    platform: 'GreatFrontEnd / BigFrontEnd',
    shortLabel: 'GreatFrontEnd',
    bestFor: 'Frontend JS, React & UI Machine Coding',
    region: 'Global',
    baseUrl: 'https://www.greatfrontend.com/questions',
    buildSearchUrl: (q = '') =>
      q ? `https://www.google.com/search?q=${enc(`(site:greatfrontend.com OR site:bigfrontend.dev) ${q}`)}` : 'https://www.greatfrontend.com/questions',
  },
  {
    id: 'medium',
    platform: 'Medium Engineering Blogs',
    shortLabel: 'Medium',
    bestFor: 'Deep-Dive Post-Interview Write-ups & HLD',
    region: 'Global + India',
    baseUrl: 'https://medium.com/tag/interview-experience',
    buildSearchUrl: (q = '') =>
      q ? `https://medium.com/search?q=${enc(`${q} interview experience`)}` : 'https://medium.com/tag/interview-experience',
  },
];

export const ALL_SOURCE_NAMES_INLINE =
  'LeetCode Discuss, GeeksforGeeks, Coding Ninjas / Code360, AmbitionBox, TakeUForward (Striver), InterviewBit, WorkAt.Tech, Glassdoor, TeamBlind, Reddit (r/developersIndia), HelloInterview / ByteByteGo, GreatFrontEnd / BigFrontEnd, and Medium';
