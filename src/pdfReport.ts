import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type ReportPeriodMode = 'daily' | 'weekly' | 'custom';

export interface PdfReportConfig {
  title: string;
  patientName?: string;
  periodLabel: string;
  summaryLines?: string[];
  columns: string[];
  rows: (string | number)[][];
  filename: string;
}

const formatLocalDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export function getPeriodRange(
  mode: ReportPeriodMode,
  customStart?: string,
  customEnd?: string
): { start: string; end: string; label: string } {
  const now = new Date();
  const today = formatLocalDate(now);

  if (mode === 'daily') {
    return { start: today, end: today, label: `Diario (${today})` };
  }

  if (mode === 'weekly') {
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 6);
    const start = formatLocalDate(weekAgo);
    return { start, end: today, label: `Semanal (${start} al ${today})` };
  }

  const start = customStart || today;
  const end = customEnd || start;
  return {
    start: start <= end ? start : end,
    end: start <= end ? end : start,
    label: `Personalizado (${start <= end ? start : end} al ${start <= end ? end : start})`,
  };
}

export function filterByDateRange<T extends Record<string, any>>(
  items: T[],
  start: string,
  end: string
): T[] {
  return items.filter((item) => {
    const d = (item.date || item.createdAt || '').slice(0, 10);
    if (!d) return false;
    return d >= start && d <= end;
  });
}

export function downloadSectionPdf(config: PdfReportConfig): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Encabezado teal
  doc.setFillColor(28, 138, 158);
  doc.rect(0, 0, 210, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('CuidaFamilia', 14, 11);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(config.title, 14, 19);

  // Metadatos del reporte
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(9.5);
  let y = 34;
  if (config.patientName) {
    doc.text(`Paciente: ${config.patientName}`, 14, y);
    y += 5;
  }
  doc.text(`Período: ${config.periodLabel}`, 14, y);
  doc.text(`Generado: ${new Date().toLocaleString('es-ES')}`, 125, y);
  y += 6;

  if (config.summaryLines && config.summaryLines.length > 0) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, y, 182, 8 + config.summaryLines.length * 5, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    let sy = y + 6;
    for (const line of config.summaryLines) {
      doc.text(line, 18, sy);
      sy += 5;
    }
    y += 12 + config.summaryLines.length * 5;
  }

  if (config.rows.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.text('No hay registros para el período seleccionado.', 14, y + 6);
  } else {
    autoTable(doc, {
      startY: y,
      head: [config.columns],
      body: config.rows,
      theme: 'striped',
      headStyles: {
        fillColor: [28, 138, 158],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: [30, 41, 59],
      },
      styles: {
        cellPadding: 2.5,
        overflow: 'linebreak',
      },
      margin: { left: 14, right: 14 },
    });
  }

  doc.save(config.filename);
}
