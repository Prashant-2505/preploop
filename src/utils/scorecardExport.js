/**
 * Exports PrepLoop Final Scorecards as:
 * 1) Polished Editorial PDF debrief (lazy-loads jspdf already bundled in the app).
 * 2) Privacy-safe 1200x630 PNG Share Card via native HTML5 Canvas (LinkedIn-ready).
 */

export async function exportScorecardPdf(session, report) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxW = pageW - margin * 2;
  let y = margin;

  const ensureSpace = (needed = 40) => {
    if (y + needed > pageH - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Top Editorial Header Band
  doc.setFillColor(22, 22, 20);
  doc.rect(0, 0, pageW, 64, 'F');
  doc.setTextColor(250, 249, 246);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('PrepLoop · Interview Committee Debrief', margin, 39);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(new Date().toLocaleDateString(), pageW - margin, 39, { align: 'right' });

  y = 92;
  doc.setTextColor(22, 22, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`${session.roleLabel} (${session.yoe} YoE) · ${session.domainLabel}`, margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(92, 88, 80);
  doc.text(
    `Track: ${session.companyName || session.companyTrackLabel || 'Product Tech'}  ·  Calibrated: ${report.calibratedLevel || '—'}`,
    margin,
    y
  );
  y += 24;

  // Score Summary Box
  doc.setFillColor(244, 242, 236);
  doc.roundedRect(margin, y, maxW, 56, 6, 6, 'F');
  doc.setTextColor(15, 118, 110);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(`${report.overallScore ?? Math.round((report.scoreOutOf10 || 0) * 10)} / 100`, margin + 16, y + 36);

  doc.setTextColor(22, 22, 20);
  doc.setFontSize(14);
  doc.text(`Verdict: ${report.verdict || 'Evaluated'}`, margin + 165, y + 34);
  y += 76;

  // Executive Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(22, 22, 20);
  doc.text('Executive Summary', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(60, 57, 52);
  const sumLines = doc.splitTextToSize(String(report.executiveSummary || ''), maxW);
  doc.text(sumLines, margin, y);
  y += sumLines.length * 14 + 14;

  // Strengths & Gaps
  const addList = (title, items, color) => {
    if (!items?.length) return;
    ensureSpace(50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(title, margin, y);
    y += 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(45, 43, 39);
    for (const item of items) {
      const lines = doc.splitTextToSize(`• ${item}`, maxW - 8);
      ensureSpace(lines.length * 13 + 6);
      doc.text(lines, margin + 6, y);
      y += lines.length * 13 + 4;
    }
    y += 8;
  };

  addList('Top Strengths', report.topStrengths, [15, 118, 110]);
  addList('Critical Gaps', report.criticalGaps, [185, 28, 28]);

  // Round-by-Round Breakdown
  ensureSpace(60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(22, 22, 20);
  doc.text('Round-by-Round Breakdown', margin, y);
  y += 16;

  for (const r of session.rounds || []) {
    const ev = r.evaluation;
    if (!ev) continue;
    const summaryLines = doc.splitTextToSize(String(ev.summary || ''), maxW - 16);
    ensureSpace(46 + summaryLines.length * 12);
    doc.setDrawColor(224, 220, 211);
    doc.roundedRect(margin, y, maxW, 38 + summaryLines.length * 12, 4, 4, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(22, 22, 20);
    doc.text(`${r.label} — ${Number(ev.overallScore).toFixed(1)}/10 (${ev.verdict})`, margin + 10, y + 17);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(92, 88, 80);
    doc.text(summaryLines, margin + 10, y + 31);
    y += 48 + summaryLines.length * 12;
  }

  // 7-Day Plan
  if (report.sevenDayPlan?.length) {
    ensureSpace(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(22, 22, 20);
    doc.text('7-Day Preparation Roadmap', margin, y);
    y += 16;
    doc.setFontSize(9.5);
    for (const step of report.sevenDayPlan) {
      const line = `${step.day} · ${step.focus}: ${step.action}`;
      const lines = doc.splitTextToSize(line, maxW);
      ensureSpace(lines.length * 13 + 4);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(45, 43, 39);
      doc.text(lines, margin, y);
      y += lines.length * 13 + 5;
    }
  }

  const slug = String(session.roleId || 'sde').replace(/[^a-z0-9]/gi, '-').toLowerCase();
  doc.save(`preploop-debrief-${slug}.pdf`);
}

export function renderScorecardPngDataUrl(session, report) {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Editorial Paper background
  ctx.fillStyle = '#faf9f6';
  ctx.fillRect(0, 0, W, H);

  // Subtle top bar & border
  ctx.fillStyle = '#161614';
  ctx.fillRect(0, 0, W, 14);
  ctx.strokeStyle = '#e5e2d9';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 34, W - 48, H - 58);

  // Brand kicker
  ctx.fillStyle = '#0f766e';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('PREPLOOP  ·  MOCK INTERVIEW SCORECARD', 64, 96);

  // Role title
  ctx.fillStyle = '#161614';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText(`${session.roleLabel} · ${session.domainLabel}`, 64, 158);

  // Subtitle (privacy-safe: no email or personal name)
  ctx.fillStyle = '#625e55';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${session.yoe} YoE  ·  ${session.companyName || session.companyTrackLabel || 'Product Engineering Track'}`,
    64,
    198
  );

  // Score panel on left
  ctx.fillStyle = '#f2efe7';
  ctx.fillRect(64, 240, 320, 290);
  ctx.strokeStyle = '#dedad0';
  ctx.strokeRect(64, 240, 320, 290);

  const score = Math.round(Number(report.overallScore ?? (report.scoreOutOf10 || 0) * 10));
  const accent = score >= 70 ? '#0f766e' : score >= 52 ? '#b45309' : '#b91c1c';

  ctx.fillStyle = accent;
  ctx.font = '700 96px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(score), 104, 368);
  ctx.fillStyle = '#78746c';
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('/ 100', 258, 368);

  ctx.fillStyle = '#161614';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(report.verdict || 'Evaluated'), 104, 428);

  ctx.fillStyle = '#625e55';
  ctx.font = '500 17px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(report.calibratedLevel || 'Hiring Committee Calibration').slice(0, 32), 104, 466);

  // Round bars on right
  const rounds = (session.rounds || []).filter((r) => r.evaluation).slice(0, 5);
  ctx.fillStyle = '#161614';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('ROUND BREAKDOWN', 436, 266);

  rounds.forEach((r, i) => {
    const ry = 304 + i * 50;
    const rScore = Math.max(0, Math.min(10, Number(r.evaluation.overallScore || 0)));
    const barColor = rScore >= 7.0 ? '#0f766e' : rScore >= 5.2 ? '#d97706' : '#b91c1c';

    ctx.fillStyle = '#161614';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    const label = String(r.label || `Round ${i + 1}`).slice(0, 36);
    ctx.fillText(label, 436, ry);

    ctx.fillStyle = '#5c5850';
    ctx.font = '600 18px monospace';
    ctx.fillText(`${rScore.toFixed(1)}/10`, 1054, ry);

    // Track
    ctx.fillStyle = '#e7e4dc';
    ctx.fillRect(436, ry + 10, 690, 12);
    // Fill
    ctx.fillStyle = barColor;
    ctx.fillRect(436, ry + 10, Math.max(18, (rScore / 10) * 690), 12);
  });

  // Footer
  ctx.fillStyle = '#78746c';
  ctx.font = '500 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('Privacy-safe snapshot · Generated locally with PrepLoop', 64, 578);

  return canvas.toDataURL('image/png');
}

export function exportScorecardPng(session, report) {
  const dataUrl = renderScorecardPngDataUrl(session, report);
  const link = document.createElement('a');
  const slug = String(session.roleId || 'sde').replace(/[^a-z0-9]/gi, '-').toLowerCase();
  link.download = `preploop-scorecard-${slug}.png`;
  link.href = dataUrl;
  link.click();
}
