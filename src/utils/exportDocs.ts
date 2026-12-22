import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';
import { formatDate } from './format';

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(BRAND.logoLocal);
    if (!res.ok) return null;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export interface PdfTableOptions {
  title: string;
  subtitle?: string;
  refNo?: string;
  headers: string[];
  rows: (string | number)[][];
  summaryLines?: string[];
  filename?: string;
}

export async function exportTablePDF(opts: PdfTableOptions): Promise<void> {
  const doc = new jsPDF({ orientation: opts.headers.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header band
  doc.setFillColor(21, 29, 25);
  doc.rect(0, 0, pageWidth, 68, 'F');

  const logo = await loadLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 30, 14, 40, 40);
    } catch {
      // ignore logo render errors
    }
  }

  doc.setTextColor(197, 245, 99);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND.shortName, logo ? 82 : 30, 32);

  doc.setTextColor(210, 222, 215);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(BRAND.fullName, logo ? 82 : 30, 47);

  doc.setTextColor(244, 247, 245);
  doc.setFontSize(9);
  doc.text(`Date: ${formatDate(new Date())}`, pageWidth - 30, 32, { align: 'right' });
  if (opts.refNo) {
    doc.text(`Ref: ${opts.refNo}`, pageWidth - 30, 46, { align: 'right' });
  }

  // Title
  doc.setTextColor(32, 42, 35);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(opts.title, 30, 96);

  if (opts.subtitle) {
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(81, 97, 88);
    doc.text(opts.subtitle, 30, 112);
  }

  autoTable(doc, {
    startY: opts.subtitle ? 126 : 112,
    head: [opts.headers],
    body: opts.rows,
    styles: { fontSize: 8.5, cellPadding: 6, textColor: [32, 42, 35] },
    headStyles: { fillColor: [24, 35, 29], textColor: [197, 245, 99], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [243, 246, 242] },
    margin: { left: 30, right: 30, bottom: 52 },
  });

  if (opts.summaryLines && opts.summaryLines.length > 0) {
    const lastY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 200) + 20;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(32, 42, 35);
    opts.summaryLines.forEach((line, idx) => {
      doc.text(line, 30, Math.min(pageHeight - 56, lastY + idx * 14));
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(101, 115, 107);
    doc.text(
      `Powered by ${BRAND.developer} (${BRAND.website})  |  ${BRAND.demoNotice}`,
      30,
      pageHeight - 24
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 30, pageHeight - 24, { align: 'right' });
  }

  doc.save(opts.filename || `${opts.title.toLowerCase().replace(/\s+/g, '-')}.pdf`);
}

export async function exportTableExcel(opts: {
  title: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
  filename?: string;
}): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.developer;
  const ws = wb.addWorksheet(opts.title.slice(0, 30));

  ws.addRow([BRAND.fullName]);
  ws.addRow([opts.title, `Generated: ${formatDate(new Date())}`]);
  ws.addRow([]);
  const headerRow = ws.addRow(opts.headers);
  headerRow.font = { bold: true, color: { argb: 'FFC5F563' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF18231D' } };

  for (const r of opts.rows) {
    ws.addRow(r);
  }

  ws.columns.forEach((col) => {
    col.width = 20;
  });

  ws.addRow([]);
  ws.addRow([`Powered by ${BRAND.developer} — ${BRAND.website}`]);
  ws.addRow([BRAND.demoNotice]);

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = opts.filename || `${opts.title.toLowerCase().replace(/\s+/g, '-')}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
