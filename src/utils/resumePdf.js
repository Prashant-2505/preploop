/**
 * Client-side ATS-friendly resume PDF generator powered by jsPDF.
 * Produces crisp, selectable text PDFs in a clean single-column engineering layout.
 * jsPDF is dynamically imported so initial page load stays fast.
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
      if (title || meta) lines.push(meta ? `${title} (${meta})` : title);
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
        proj.link ? `— ${proj.link}` : '',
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
      const head = [edu.degree, edu.school].filter(Boolean).join(' — ');
      const meta = [edu.dates, edu.details].filter(Boolean).join(' | ');
      if (head) lines.push(head);
      if (meta) lines.push(meta);
      lines.push('');
    });
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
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
  // Replace common Unicode glyphs unsupported by jsPDF's built-in Helvetica (WinAnsi)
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

export async function downloadResumePdf({ structured, plainText, fileName = 'Resume_Improved.pdf' }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'letter', orientation: 'portrait' });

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
    doc.setTextColor(15, 118, 110); // PrepLoop teal accent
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

  // If user edited plainText directly and no structured override was passed, render plain text cleanly
  if (!structured && plainText) {
    const lines = String(plainText).replace(/\r\n/g, '\n').split('\n');
    const headingRe = /^(SUMMARY|PROFILE|SKILLS|TECHNICAL SKILLS|EXPERIENCE|WORK EXPERIENCE|PROJECTS|EDUCATION|CERTIFICATIONS|ACHIEVEMENTS|RECOMMENDED SKILLS.*)$/i;
    let firstNonEmpty = true;

    lines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) {
        y += 5;
        return;
      }
      if (firstNonEmpty) {
        firstNonEmpty = false;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.setTextColor(17, 24, 39);
        doc.text(sanitizePdfText(line), pageWidth / 2, y, { align: 'center' });
        y += 16;
        return;
      }
      if (y <= marginTop + 26 && (line.includes('|') || line.includes('@') || line.toLowerCase().includes('github'))) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(71, 85, 105);
        const contactWrapped = doc.splitTextToSize(sanitizePdfText(line), contentWidth);
        contactWrapped.forEach((cLine) => {
          doc.text(cLine, pageWidth / 2, y, { align: 'center' });
          y += 11.5;
        });
        y += 2;
        return;
      }
      if (headingRe.test(line)) {
        drawSectionTitle(line);
        return;
      }
      if (/^[-•*]\s+/.test(line)) {
        drawBullet(line);
        return;
      }
      drawWrapped(line, { size: 9.5, lineHeight: 13 });
    });

    doc.save(fileName);
    return fileName;
  }

  // Structured ATS-clean render
  const header = structured?.header || {};
  const nameText = sanitizePdfText(header.name || 'Your Name');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(17, 24, 39);
  doc.text(nameText, pageWidth / 2, y, { align: 'center' });
  y += 15;

  const contactLine = [
    header.contactLine,
    ...(Array.isArray(header.links) ? header.links : []),
  ]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join('  |  ');
  if (contactLine) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(71, 85, 105);
    const wrappedContact = doc.splitTextToSize(sanitizePdfText(contactLine), contentWidth);
    wrappedContact.forEach((line) => {
      doc.text(line, pageWidth / 2, y, { align: 'center' });
      y += 11.5;
    });
  }
  y += 2;

  if (structured?.summary?.trim()) {
    drawSectionTitle('Summary');
    drawWrapped(structured.summary.trim(), { size: 9.5, lineHeight: 13.2 });
  }

  if (Array.isArray(structured?.skills) && structured.skills.length) {
    drawSectionTitle('Technical Skills');
    structured.skills.forEach((group) => {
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

  if (Array.isArray(structured?.experience) && structured.experience.length) {
    drawSectionTitle('Experience');
    structured.experience.forEach((exp, idx) => {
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

  if (Array.isArray(structured?.projects) && structured.projects.length) {
    drawSectionTitle('Projects');
    structured.projects.forEach((proj, idx) => {
      if (idx > 0) y += 4;
      ensureSpace(26);
      const leftTitle = sanitizePdfText(proj.name || 'Project');
      const tech = proj.techStack ? ` | ${sanitizePdfText(proj.techStack)}` : '';
      const link = proj.link ? sanitizePdfText(proj.link) : '';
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
      if (link) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(15, 118, 110);
        doc.text(link, pageWidth - marginX, y, { align: 'right' });
      }
      y += 13;
      (proj.bullets || []).forEach((b) => drawBullet(b));
    });
  }

  if (Array.isArray(structured?.education) && structured.education.length) {
    drawSectionTitle('Education');
    structured.education.forEach((edu, idx) => {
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
