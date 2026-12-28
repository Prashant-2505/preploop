/**
 * Client-side resume text & hyperlink extractor for PDF, DOCX, TXT, and Markdown files.
 * Preserves ALL embedded hyperlinks (PDF annotations, DOCX <a href>, plain URLs/mailto)
 * so GitHub, LinkedIn, Portfolio, LeetCode, project demos, and emails are never lost.
 * Heavy parsers are dynamically imported only when a user uploads a PDF/DOCX.
 */

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
const SUPPORTED_EXTS = ['pdf', 'docx', 'txt', 'md'];

function cleanUrl(raw = '') {
  const trimmed = String(raw || '').trim().replace(/[),.;]+$/, '');
  if (!trimmed) return '';
  if (/^mailto:/i.test(trimmed)) return trimmed;
  if (/^tel:/i.test(trimmed)) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(?:www\.)?(?:github\.com|linkedin\.com|leetcode\.com|codeforces\.com|codechef\.com|hackerrank\.com|medium\.com|gitlab\.com|bitbucket\.org|kaggle\.com|huggingface\.co|dev\.to|hashnode\.dev)\/\S+/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function dedupeLinks(rawLinks = []) {
  const seen = new Set();
  const out = [];
  for (const raw of rawLinks) {
    const cleaned = cleanUrl(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

export function extractPlainUrls(text = '') {
  const found = [];
  const fullUrlRe = /(?:https?:\/\/|mailto:)[^\s|)>"'\]]+/gi;
  const bareDomainRe = /(?:^|[\s|,(])((?:www\.)?(?:github\.com|linkedin\.com|leetcode\.com|codeforces\.com|codechef\.com|hackerrank\.com|medium\.com|gitlab\.com|kaggle\.com|huggingface\.co)\/[A-Za-z0-9._~:/?#[\]@!$&'*+,;=-]+)/gi;

  for (const m of String(text || '').matchAll(fullUrlRe)) {
    found.push(m[0]);
  }
  for (const m of String(text || '').matchAll(bareDomainRe)) {
    found.push(m[1]);
  }
  return dedupeLinks(found);
}

function appendMissingLinks(text, links = []) {
  const lower = text.toLowerCase();
  const missing = links.filter((url) => {
    const normalized = url.replace(/^mailto:/i, '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '').toLowerCase();
    return normalized && !lower.includes(normalized);
  });
  if (!missing.length) return text;
  const formatted = missing.map((u) => u.replace(/^mailto:/i, ''));
  return `${text}\n\nLINKS\n${formatted.join(' | ')}`;
}

export async function extractResumeText(file) {
  if (!file) throw new Error('Please choose a resume file first.');
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('File is too large (max 8 MB). Please upload a smaller PDF, DOCX, or TXT file.');
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!SUPPORTED_EXTS.includes(ext)) {
    throw new Error('Unsupported file format. Upload a .pdf, .docx, .txt, or .md resume — or paste the text directly.');
  }

  if (ext === 'txt' || ext === 'md') {
    const raw = await file.text();
    const cleaned = normalizeResumeText(raw);
    if (cleaned.length < 30) {
      throw new Error('That file looks nearly empty. Please check the file or paste your resume text.');
    }
    const links = extractPlainUrls(cleaned);
    return { text: cleaned, links, fileName: file.name, pages: 1, fileType: ext.toUpperCase() };
  }

  if (ext === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    const mammothMod = await import('mammoth/mammoth.browser');
    const mammoth = mammothMod.default || mammothMod;

    // Extract HTML too so embedded <w:hyperlink> URLs are preserved (extractRawText drops them!)
    const [rawRes, htmlRes] = await Promise.all([
      mammoth.extractRawText({ arrayBuffer }),
      mammoth.convertToHtml({ arrayBuffer }).catch(() => ({ value: '' })),
    ]);

    const hrefMatches = [...String(htmlRes?.value || '').matchAll(/href=["']([^"']+)["']/gi)].map((m) => m[1]);
    let cleaned = normalizeResumeText(rawRes?.value || '');
    const allLinks = dedupeLinks([...hrefMatches, ...extractPlainUrls(cleaned)]);
    cleaned = appendMissingLinks(cleaned, allLinks);

    if (cleaned.length < 30) {
      throw new Error('Could not extract readable text from this DOCX file. Try saving as PDF or pasting the text.');
    }
    return { text: cleaned, links: allLinks, fileName: file.name, pages: null, fileType: 'DOCX' };
  }

  // PDF extraction via pdfjs-dist with bundled Vite worker URL + link annotations!
  const arrayBuffer = await file.arrayBuffer();
  const [pdfjsLib, workerUrlMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrlMod.default;

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pageTexts = [];
  const pdfAnnotationLinks = [];

  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const [content, annotations] = await Promise.all([
      page.getTextContent(),
      page.getAnnotations({ intent: 'display' }).catch(() => []),
    ]);

    // Collect every clickable link embedded in the PDF (GitHub, LinkedIn, Portfolio, Demos, mailto, etc.)
    for (const ann of annotations || []) {
      const targetUrl = ann?.url || ann?.unsafeUrl || '';
      if (targetUrl) pdfAnnotationLinks.push(targetUrl);
    }

    let lastY = null;
    const lines = [];
    let current = [];
    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (current.length) lines.push(current.join(' ').trim());
        current = [];
      }
      if (item.str.trim()) current.push(item.str.trim());
      if (y !== null) lastY = y;
    }
    if (current.length) lines.push(current.join(' ').trim());
    pageTexts.push(lines.filter(Boolean).join('\n'));
  }

  let cleaned = normalizeResumeText(pageTexts.join('\n\n'));
  const allLinks = dedupeLinks([...pdfAnnotationLinks, ...extractPlainUrls(cleaned)]);
  cleaned = appendMissingLinks(cleaned, allLinks);

  if (cleaned.length < 40) {
    throw new Error('This PDF looks scanned/image-only (no selectable text). Export as a text PDF, DOCX, or paste your resume text.');
  }
  return { text: cleaned, links: allLinks, fileName: file.name, pages: pdf.numPages, fileType: 'PDF' };
}

function normalizeResumeText(raw = '') {
  return String(raw)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
