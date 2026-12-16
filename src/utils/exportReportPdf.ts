import { jsPDF } from 'jspdf';
import type { DiagnosticSession } from '../types/circuit';
import {
  EVIDENCE_STATUS_META,
  formatShortDate,
  VERIFICATION_STATUS_META,
} from './diagnostics';
import { SUPPORTED_HARDWARE } from '../data/mockDiagnosticService';

export function exportDiagnosticReportPdf(session: DiagnosticSession): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 52;
    }
  };

  // Header bar
  doc.setFillColor(232, 93, 80); // #E85D50
  doc.roundedRect(margin, y - 16, 8, 28, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(36, 29, 34);
  doc.text('Doctor Circuit — Diagnostic Report', margin + 18, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(101, 86, 90);
  doc.text('See it. Understand it. Fix it. Verify it.', margin + 18, y + 14);
  y += 38;

  // Session Metadata box
  doc.setFillColor(255, 245, 235);
  doc.setDrawColor(233, 221, 215);
  doc.roundedRect(margin, y, contentWidth, 74, 8, 8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(36, 29, 34);
  doc.text(session.title, margin + 14, y + 22);

  const hardwareNames = session.hardwareIds
    .map((id) => SUPPORTED_HARDWARE.find((h) => h.id === id)?.name ?? id)
    .join(', ');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(101, 86, 90);
  doc.text(`Date: ${formatShortDate(session.createdAt)}   |   Session ID: ${session.id}`, margin + 14, y + 40);
  doc.text(`Hardware: ${hardwareNames}`, margin + 14, y + 56);
  y += 92;

  if (session.isDemoData) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(166, 96, 12);
    doc.text(
      'Note: Visual findings below use demonstration analysis data; deterministic checks come from static firmware parsing.',
      margin,
      y,
    );
    y += 20;
  }

  // Reported Symptom
  ensureSpace(64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(36, 29, 34);
  doc.text('Reported Symptom', margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(70, 58, 63);
  const symptomLines = doc.splitTextToSize(session.symptomDescription, contentWidth);
  doc.text(symptomLines, margin, y);
  y += symptomLines.length * 14 + 16;

  // Findings
  ensureSpace(60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(36, 29, 34);
  doc.text(`Annotated Findings (${session.findings.length})`, margin, y);
  y += 18;

  for (const finding of session.findings) {
    const statusLabel = EVIDENCE_STATUS_META[finding.evidenceStatus].label;
    const expLines = doc.splitTextToSize(finding.explanation, contentWidth - 16);
    const nextLines = doc.splitTextToSize(`Next action: ${finding.suggestedNextAction}`, contentWidth - 16);
    const blockHeight = 36 + expLines.length * 13 + nextLines.length * 13 + 12;
    ensureSpace(blockHeight);

    doc.setDrawColor(233, 221, 215);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, y, contentWidth, blockHeight, 6, 6, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(36, 29, 34);
    doc.text(`#${finding.number}  ${finding.title}`, margin + 10, y + 17);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(232, 93, 80);
    doc.text(`${statusLabel.toUpperCase()}  ·  ${finding.evidenceSource}`, margin + 10, y + 30);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(70, 58, 63);
    doc.text(expLines, margin + 10, y + 45);
    doc.setTextColor(36, 29, 34);
    doc.text(nextLines, margin + 10, y + 48 + expLines.length * 13);

    y += blockHeight + 10;
  }

  // Firmware Observations
  if (session.firmwareObservations.length > 0) {
    ensureSpace(50);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(36, 29, 34);
    doc.text(`Firmware Observations (${session.firmwareFilename})`, margin, y);
    y += 16;

    for (const obs of session.firmwareObservations) {
      const detailLines = doc.splitTextToSize(`• ${obs.title}: ${obs.detail}`, contentWidth);
      ensureSpace(detailLines.length * 13 + 8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(70, 58, 63);
      doc.text(detailLines, margin, y);
      y += detailLines.length * 13 + 6;
    }
  }

  // Repair Instructions
  ensureSpace(60);
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(36, 29, 34);
  const doneCount = session.repairSteps.filter((s) => s.completed).length;
  doc.text(`Guided Repair Checklist (${doneCount}/${session.repairSteps.length} confirmed)`, margin, y);
  y += 16;

  for (const step of session.repairSteps) {
    const marker = step.completed ? '[Confirmed]' : '[Pending]';
    const textLines = doc.splitTextToSize(
      `Step ${step.stepNumber} ${marker} — ${step.title}: ${step.instruction}`,
      contentWidth,
    );
    ensureSpace(textLines.length * 13 + 8);
    doc.setFont('helvetica', step.completed ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(step.completed ? 29 : 101, step.completed ? 122 : 86, step.completed ? 73 : 90);
    doc.text(textLines, margin, y);
    y += textLines.length * 13 + 6;
  }

  // Verification
  ensureSpace(72);
  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(36, 29, 34);
  doc.text('Final Verification Status', margin, y);
  y += 16;

  if (session.verification) {
    const meta = VERIFICATION_STATUS_META[session.verification.status];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(36, 29, 34);
    doc.text(`Status: ${meta.label}`, margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(70, 58, 63);
    const vLines = doc.splitTextToSize(session.verification.summary, contentWidth);
    doc.text(vLines, margin, y);
    y += vLines.length * 13 + 8;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(101, 86, 90);
    doc.text(
      'Re-verification photo has not yet been submitted for this session.',
      margin,
      y,
    );
  }

  const safeSlug = session.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`doctor-circuit-report-${safeSlug || session.id}.pdf`);
}
