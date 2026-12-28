/**
 * Client-side resume text extractor for PDF, DOCX, TXT, and Markdown files.
 * Heavy parsers are dynamically imported only when a user uploads a PDF/DOCX so
 * initial page load stays fast and all parsing happens privately in the browser.
 */

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
const SUPPORTED_EXTS = ['pdf', 'docx', 'txt', 'md'];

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
    return { text: cleaned, fileName: file.name, pages: 1, fileType: ext.toUpperCase() };
  }

  if (ext === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    const mammothMod = await import('mammoth/mammoth.browser');
    const mammoth = mammothMod.default || mammothMod;
    const result = await mammoth.extractRawText({ arrayBuffer });
    const cleaned = normalizeResumeText(result?.value || '');
    if (cleaned.length < 30) {
      throw new Error('Could not extract readable text from this DOCX file. Try saving as PDF or pasting the text.');
    }
    return { text: cleaned, fileName: file.name, pages: null, fileType: 'DOCX' };
  }

  // PDF extraction via pdfjs-dist with bundled Vite worker URL
  const arrayBuffer = await file.arrayBuffer();
  const [pdfjsLib, workerUrlMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrlMod.default;

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pageTexts = [];

  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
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

  const cleaned = normalizeResumeText(pageTexts.join('\n\n'));
  if (cleaned.length < 40) {
    throw new Error('This PDF looks scanned/image-only (no selectable text). Export as a text PDF, DOCX, or paste your resume text.');
  }
  return { text: cleaned, fileName: file.name, pages: pdf.numPages, fileType: 'PDF' };
}

function normalizeResumeText(raw = '') {
  return String(raw)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
