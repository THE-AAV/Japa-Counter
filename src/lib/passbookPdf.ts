import { jsPDF } from 'jspdf';

export interface PassbookPdfSession {
  mantra: string;
  mode: string;
  chants: number;
  malas: number;
  points: number;
  endedAt: string;
}

interface PassbookPdfOptions {
  name: string;
  sadhakaId: string;
  totalChants: number;
  totalMalas: number;
  punyaBalance: number;
  sessions: PassbookPdfSession[];
  generatedAt?: Date;
}

export function createPassbookPdf({
  name,
  sadhakaId,
  totalChants,
  totalMalas,
  punyaBalance,
  sessions,
  generatedAt = new Date(),
}: PassbookPdfOptions): jsPDF {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const columns = [
    { title: 'Date', x: margin, width: 35 },
    { title: 'Mantra / Name', x: margin + 35, width: 76 },
    { title: 'Mode', x: margin + 111, width: 38 },
    { title: 'Chants', x: margin + 149, width: 30, align: 'right' as const },
    { title: 'Malas', x: margin + 179, width: 25, align: 'right' as const },
    { title: 'Punya', x: margin + 204, width: 24, align: 'right' as const },
  ];
  const rightEdge = pageWidth - margin;

  const drawTableHeader = (y: number) => {
    pdf.setFillColor(245, 237, 224);
    pdf.rect(margin, y - 5, rightEdge - margin, 9, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(72, 55, 42);
    for (const column of columns) {
      pdf.text(
        column.title,
        column.align === 'right' ? column.x + column.width : column.x + 1,
        y,
        column.align === 'right' ? { align: 'right' } : undefined
      );
    }
    return y + 9;
  };

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(79, 45, 28);
  pdf.text('Naam Japa Passbook', margin, 18);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(92, 75, 62);
  pdf.text(`Sadhaka: ${name || 'Sadhaka'}`, margin, 27);
  pdf.text(`Unique Sadhaka ID: ${sadhakaId || 'Not available'}`, margin, 33);
  pdf.text(
    `Generated: ${generatedAt.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`,
    rightEdge,
    27,
    { align: 'right' }
  );

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(79, 45, 28);
  pdf.text(`Total chants: ${totalChants.toLocaleString('en-IN')}`, margin, 43);
  pdf.text(`Total malas: ${totalMalas.toLocaleString('en-IN')}`, margin + 72, 43);
  pdf.text(`Punya balance: ${punyaBalance.toLocaleString('en-IN')}`, margin + 138, 43);

  let y = drawTableHeader(55);
  if (!sessions.length) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text('No Japa sessions have been recorded yet.', margin, y + 5);
  }

  for (const session of sessions) {
    const mantraLines = pdf.splitTextToSize(session.mantra || 'Japa', columns[1].width - 3) as string[];
    const rowHeight = Math.max(9, mantraLines.length * 4 + 3);
    if (y + rowHeight > pageHeight - 17) {
      pdf.addPage();
      y = drawTableHeader(16);
    }

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(45, 36, 30);
    const date = new Date(session.endedAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const values = [date, '', session.mode, session.chants, session.malas, session.points];
    for (let index = 0; index < columns.length; index += 1) {
      const column = columns[index];
      if (index === 1) {
        pdf.text(mantraLines, column.x + 1, y);
      } else {
        const value = String(values[index]);
        pdf.text(
          value,
          column.align === 'right' ? column.x + column.width : column.x + 1,
          y,
          column.align === 'right' ? { align: 'right' } : undefined
        );
      }
    }
    y += rowHeight;
    pdf.setDrawColor(232, 224, 214);
    pdf.line(margin, y - 2, rightEdge, y - 2);
  }

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(125, 107, 93);
    pdf.text(`Page ${page} of ${pageCount}`, rightEdge, pageHeight - 8, { align: 'right' });
  }

  return pdf;
}
