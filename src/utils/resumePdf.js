/**
 * Client-side ATS-friendly resume PDF generator powered by jsPDF.
 * - Produces crisp, selectable text PDFs in a clean single-column engineering layout.
 * - Embeds REAL clickable PDF hyperlink annotations for every URL and email.
 * - Parses live-edited plain text back into structured resume sections so Preview & PDF always stay synced.
 */

export function structuredResumeToText(resume) {
  if (!resume) return '';
  if (typeof resume === 'string') return resume;

  const lines = [];
  const header = resume.header || {};
  if (header.name) lines.push(header.name.trim());
  const contactParts = [
    header.contactLine,
    ...(Array.isArray(header.links) ? header.links : []),
  ]
    .map((p) => String(p || '').trim())
    .filter(Boolean);
  if (contactParts.length) lines.push(contactParts.join(' | '));
  lines.push('');

  if (resume.summary?.trim()) {
    lines.push('SUMMARY');
    lines.push(resume.summary.trim());
    lines.push('');
  }

  if (Array.isArray(resume.skills) && resume.skills.length) {
    lines.push('SKILLS');
    resume.skills.forEach((group) => {
      if (typeof group === 'string') {
        lines.push(group.trim());
      } else if (group?.items) {
        const items = Array.isArray(group.items) ? group.items.join(', ') : String(group.items);
        lines.push(group.category ? `${group.category}: ${items}` : items);
      }
    });
    lines.push('');
  }

  if (Array.isArray(resume.experience) && resume.experience.length) {
    lines.push('EXPERIENCE');
    resume.experience.forEach((exp) => {
      const title = [exp.role, exp.company].filter(Boolean).join(' — ');
      const meta = [exp.dates, exp.location].filter(Boolean).join(' | ');
      if (title || meta) lines.push(meta ? `${title} | ${meta}` : title);
      (exp.bullets || []).forEach((b) => {
        const clean = String(b || '').replace(/^[-•*]\s*/, '').trim();
        if (clean) lines.push(`- ${clean}`);
      });
      lines.push('');
    });
  }

  if (Array.isArray(resume.projects) && resume.projects.length) {
    lines.push('PROJECTS');
    resume.projects.forEach((proj) => {
      const head = [
        proj.name,
        proj.techStack ? `(${proj.techStack})` : '',
        proj.link ? `| ${proj.link}` : '',
      ]
        .filter(Boolean)
        .join(' ');
      if (head) lines.push(head);
      (proj.bullets || []).forEach((b) => {
        const clean = String(b || '').replace(/^[-•*]\s*/, '').trim();
        if (clean) lines.push(`- ${clean}`);
      });
      lines.push('');
    });
  }

  if (Array.isArray(resume.education) && resume.education.length) {
    lines.push('EDUCATION');
    resume.education.forEach((edu) => {
      const head = [edu.school, edu.degree].filter(Boolean).join(' | ');
      const meta = [edu.dates, edu.details].filter(Boolean).join(' | ');
      const combined = [head, meta].filter(Boolean).join(' | ');
      if (combined) lines.push(combined);
      lines.push('');
    });
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Parses edited plain-text resume back into the structured schema so
 * the live ATS PDF Preview AND Download PDF always match user edits verbatim.
 */
export function parsePlainTextToStructuredResume(plainText = '', fallbackStructured = null) {
  const raw = String(plainText || '').replace(/\r\n/g, '\n').trim();
  if (!raw) return fallbackStructured;

  const lines = raw.split('\n').map((l) => l.trim());
  const sections = { header: [], summary: [], skills: [], experience: [], projects: [], education: [], other: [] };
  let current = 'header';

  const detectSection = (line) => {
    const clean = line.replace(/[:\-_]+$/, '').trim();
    if (clean.length > 36) return null;
    if (/^(summary|profile|objective|about)$/i.test(clean)) return 'summary';
    if (/^(skills?|technical skills?|technologies|tech stack)$/i.test(clean)) return 'skills';
    if (/^(experience|work experience|employment|work history|internships?)$/i.test(clean)) return 'experience';
    if (/^(projects?|personal projects?|academic projects?|key projects?|open[- ]source)$/i.test(clean)) return 'projects';
    if (/^(education|academics?)$/i.test(clean)) return 'education';
    if (/^(links?|profiles?|certifications?|achievements?|awards?)$/i.test(clean)) return 'other';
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

  const name = sections.header[0] || fallbackStructured?.header?.name || 'Candidate';
  const contactRaw = sections.header.slice(1).join(' | ');
  const contactParts = contactRaw
    .split(/\s*\|\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  const linkLike = [];
  const plainContact = [];
  contactParts.forEach((p) => {
    if (/^(?:https?:\/\/|www\.|github\.com|linkedin\.com|leetcode\.com|codeforces\.com|gitlab\.com|medium\.com|\[.*(?:github|linkedin|portfolio|demo|url))/i.test(p)) {
      linkLike.push(p);
    } else {
      plainContact.push(p);
    }
  });

  const skills = sections.skills.map((line) => {
    const idx = line.indexOf(':');
    if (idx > 0 && idx < 32) {
      return {
        category: line.slice(0, idx).trim(),
        items: line.slice(idx + 1).split(/[,;]+/).map((s) => s.trim()).filter(Boolean),
      };
    }
    return {
      category: '',
      items: line.split(/[,;]+/).map((s) => s.trim()).filter(Boolean),
    };
  }).filter((g) => g.items.length > 0);

  const groupBullets = (arr, kind) => {
    const out = [];
    let cur = null;
    for (const line of arr) {
      const isBullet = /^[-•*▪▸]\s+/.test(line);
      if (!isBullet) {
        if (cur) out.push(cur);
        if (kind === 'exp') {
          const parts = line.split(/\s*\|\s*/).map((p) => p.trim());
          const roleComp = parts[0].split(/\s*[—–-]\s*/).map((p) => p.trim());
          cur = {
            role: roleComp[0] || parts[0],
            company: roleComp.slice(1).join(' - '),
            dates: parts[1] || '',
            location: parts.slice(2).join(' | '),
            bullets: [],
          };
        } else {
          const linkMatch = line.match(/(?:https?:\/\/|www\.|github\.com\/)[^\s|)]+/i);
          const paren = line.match(/\(([^)]+)\)/);
          const cleanName = line
            .replace(/\([^)]+\)/, '')
            .replace(/(?:https?:\/\/|www\.|github\.com\/)[^\s|)]+/gi, '')
            .split('|')[0]
            .trim();
          cur = {
            name: cleanName || line,
            techStack: paren ? paren[1].trim() : '',
            link: linkMatch ? linkMatch[0] : '',
            bullets: [],
          };
        }
      } else {
        if (!cur) {
          cur = kind === 'exp'
            ? { role: 'Experience', company: '', dates: '', location: '', bullets: [] }
            : { name: 'Project', techStack: '', link: '', bullets: [] };
        }
        cur.bullets.push(line.replace(/^[-•*▪▸]\s+/, '').trim());
      }
    }
    if (cur) out.push(cur);
    return out;
  };

  const experience = groupBullets(sections.experience, 'exp');
  const projects = groupBullets(sections.projects, 'proj');
  const education = sections.education.map((line) => {
    const parts = line.split(/\s*\|\s*/).map((p) => p.trim()).filter(Boolean);
    const datesIdx = parts.findIndex((p) => /\b20\d{2}\b|\bpresent\b/i.test(p));
    const dates = datesIdx >= 0 ? parts[datesIdx] : '';
    const rest = parts.filter((_, i) => i !== datesIdx);
    return {
      school: rest[0] || '',
      degree: rest[1] || '',
      dates,
      details: rest.slice(2).join(' | '),
    };
  });

  return {
    header: {
      name,
      contactLine: plainContact.join(' | '),
      links: linkLike,
    },
    summary: sections.summary.join(' '),
    skills,
    experience,
    projects,
    education,
  };
}

export function buildResumePdfFilename(resume, roleLabel = 'SWE') {
  const rawName = (resume?.header?.name || 'Candidate')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'Candidate';
  const rawRole = String(roleLabel || 'SWE')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24) || 'SWE';
  return `${rawName}_${rawRole}_Resume.pdf`;
}

function sanitizePdfText(text = '') {
  return String(text || '')
    .replace(/[•●▪▸]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/×/g, 'x')
    .replace(/→/g, '->')
    .replace(/₹/g, 'INR ')
    .replace(/\u00a0/g, ' ');
}

function toClickableHref(raw = '') {
  const s = String(raw || '').trim();
  if (!s || s.startsWith('[')) return '';
  if (/^mailto:/i.test(s)) return s;
  if (/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(s)) return `mailto:${s}`;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^(?:www\.)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\/\S*$/i.test(s) || /^(?:github|linkedin|leetcode|codeforces|gitlab)\.com/i.test(s)) {
    return `https://${s.replace(/^www\./i, '')}`;
  }
  return '';
}

export async function downloadResumePdf({ structured, plainText, fileName = 'Resume_Improved.pdf' }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'letter', orientation: 'portrait' });
  const data = structured || parsePlainTextToStructuredResume(plainText);

  const pageWidth = doc.internal.pageSize.getWidth(); // 612
  const pageHeight = doc.internal.pageSize.getHeight(); // 792
  const marginX = 44;
  const marginTop = 40;
  const marginBottom = 38;
  const contentWidth = pageWidth - marginX * 2;
  let y = marginTop;

  const ensureSpace = (needed = 16) => {
    if (y + needed > pageHeight - marginBottom) {
      doc.addPage();
      y = marginTop;
    }
  };

  const drawRule = () => {
    doc.setDrawColor(45, 55, 72);
    doc.setLineWidth(0.75);
    doc.line(marginX, y + 2, pageWidth - marginX, y + 2);
    y += 10;
  };

  const drawSectionTitle = (title) => {
    ensureSpace(34);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 118, 110);
    doc.text(sanitizePdfText(title.toUpperCase()), marginX, y);
    y += 3;
    drawRule();
  };

  const drawWrapped = (text, { size = 9.5, style = 'normal', color = [30, 32, 36], lineHeight = 13, indent = 0 } = {}) => {
    if (!text) return;
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const wrapped = doc.splitTextToSize(sanitizePdfText(text), contentWidth - indent);
    wrapped.forEach((line) => {
      ensureSpace(lineHeight);
      doc.text(line, marginX + indent, y);
      y += lineHeight;
    });
  };

  const drawBullet = (bulletText) => {
    const clean = sanitizePdfText(String(bulletText || '').replace(/^[-•*]\s*/, '').trim());
    if (!clean) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(35, 38, 42);
    const wrapped = doc.splitTextToSize(clean, contentWidth - 13);
    ensureSpace(wrapped.length > 1 ? 24 : 14);
    doc.text('-', marginX + 2, y);
    wrapped.forEach((line, idx) => {
      if (idx > 0) ensureSpace(13);
      doc.text(line, marginX + 12, y);
      y += 12.8;
    });
    y += 1.2;
  };

  // Header
  const header = data?.header || {};
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(17, 24, 39);
  doc.text(sanitizePdfText(header.name || 'Candidate'), pageWidth / 2, y, { align: 'center' });
  y += 15;

  // Render centered contact + links line with REAL clickable PDF hyperlink boxes!
  const headerTokens = [
    ...(String(header.contactLine || '').split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean)),
    ...(Array.isArray(header.links) ? header.links.map((s) => String(s || '').trim()).filter(Boolean) : []),
  ];

  if (headerTokens.length) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    const sep = '  |  ';
    const sepW = doc.getTextWidth(sep);

    // Pack tokens into wrapped lines
    const tokenLines = [];
    let currentLine = [];
    let currentW = 0;
    for (const tok of headerTokens) {
      const display = sanitizePdfText(tok.replace(/^mailto:/i, ''));
      const w = doc.getTextWidth(display);
      const addW = currentLine.length ? sepW + w : w;
      if (currentLine.length && currentW + addW > contentWidth) {
        tokenLines.push({ items: currentLine, width: currentW });
        currentLine = [{ display, raw: tok, w }];
        currentW = w;
      } else {
        currentLine.push({ display, raw: tok, w });
        currentW += addW;
      }
    }
    if (currentLine.length) tokenLines.push({ items: currentLine, width: currentW });

    for (const line of tokenLines) {
      let cx = (pageWidth - line.width) / 2;
      line.items.forEach((item, idx) => {
        if (idx > 0) {
          doc.setTextColor(148, 163, 184);
          doc.text(sep, cx, y);
          cx += sepW;
        }
        const href = toClickableHref(item.raw);
        if (href) {
          doc.setTextColor(15, 118, 110);
          doc.text(item.display, cx, y);
          doc.link(cx, y - 8, item.w, 11, { url: href });
        } else {
          doc.setTextColor(71, 85, 105);
          doc.text(item.display, cx, y);
        }
        cx += item.w;
      });
      y += 12;
    }
  }
  y += 2;

  if (data?.summary?.trim()) {
    drawSectionTitle('Summary');
    drawWrapped(data.summary.trim(), { size: 9.5, lineHeight: 13.2 });
  }

  if (Array.isArray(data?.skills) && data.skills.length) {
    drawSectionTitle('Technical Skills');
    data.skills.forEach((group) => {
      if (typeof group === 'string') {
        drawWrapped(group, { size: 9.2, lineHeight: 12.8 });
        return;
      }
      const items = Array.isArray(group?.items) ? group.items.join(', ') : String(group?.items || '');
      if (!items) return;
      ensureSpace(14);
      const label = group?.category ? `${sanitizePdfText(group.category)}: ` : '';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(17, 24, 39);
      const labelWidth = label ? doc.getTextWidth(label) : 0;
      if (label) doc.text(label, marginX, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(45, 55, 72);
      const wrapped = doc.splitTextToSize(sanitizePdfText(items), contentWidth - labelWidth);
      wrapped.forEach((ln, idx) => {
        if (idx > 0) ensureSpace(12.5);
        doc.text(ln, marginX + (idx === 0 ? labelWidth : 0), y);
        y += 12.6;
      });
    });
  }

  if (Array.isArray(data?.experience) && data.experience.length) {
    drawSectionTitle('Experience');
    data.experience.forEach((exp, idx) => {
      if (idx > 0) y += 4;
      ensureSpace(26);
      const leftTitle = sanitizePdfText([exp.role, exp.company].filter(Boolean).join(' - '));
      const rightMeta = sanitizePdfText([exp.dates, exp.location].filter(Boolean).join(' | '));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(17, 24, 39);
      doc.text(leftTitle || 'Software Engineer', marginX, y);
      if (rightMeta) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(71, 85, 105);
        doc.text(rightMeta, pageWidth - marginX, y, { align: 'right' });
      }
      y += 13;
      (exp.bullets || []).forEach((b) => drawBullet(b));
    });
  }

  if (Array.isArray(data?.projects) && data.projects.length) {
    drawSectionTitle('Projects');
    data.projects.forEach((proj, idx) => {
      if (idx > 0) y += 4;
      ensureSpace(26);
      const leftTitle = sanitizePdfText(proj.name || 'Project');
      const tech = proj.techStack ? ` | ${sanitizePdfText(proj.techStack)}` : '';
      const rawLink = proj.link ? String(proj.link).trim() : '';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(17, 24, 39);
      doc.text(leftTitle, marginX, y);
      const nameW = doc.getTextWidth(leftTitle);
      if (tech) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.8);
        doc.setTextColor(71, 85, 105);
        doc.text(tech, marginX + nameW, y);
      }
      if (rawLink) {
        const displayLink = sanitizePdfText(rawLink.replace(/^https?:\/\/(www\.)?/i, ''));
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.4);
        const linkW = doc.getTextWidth(displayLink);
        const linkX = pageWidth - marginX - linkW;
        doc.setTextColor(15, 118, 110);
        doc.text(displayLink, linkX, y);
        const href = toClickableHref(rawLink);
        if (href) doc.link(linkX, y - 8, linkW, 11, { url: href });
      }
      y += 13;
      (proj.bullets || []).forEach((b) => drawBullet(b));
    });
  }

  if (Array.isArray(data?.education) && data.education.length) {
    drawSectionTitle('Education');
    data.education.forEach((edu, idx) => {
      if (idx > 0) y += 3;
      ensureSpace(24);
      const leftTitle = sanitizePdfText(edu.school || edu.degree || 'Education');
      const rightMeta = sanitizePdfText(edu.dates || '');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.8);
      doc.setTextColor(17, 24, 39);
      doc.text(leftTitle, marginX, y);
      if (rightMeta) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(71, 85, 105);
        doc.text(rightMeta, pageWidth - marginX, y, { align: 'right' });
      }
      y += 12.5;
      const subLine = [edu.school ? edu.degree : '', edu.details].filter(Boolean).join('  |  ');
      if (subLine) drawWrapped(subLine, { size: 9, style: 'normal', color: [55, 65, 81], lineHeight: 12.5 });
    });
  }

  doc.save(fileName);
  return fileName;
}
