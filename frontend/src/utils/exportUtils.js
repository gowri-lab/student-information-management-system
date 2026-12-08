import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Exports an array of flat objects to an Excel (.xlsx) workbook.
 */
export function exportToExcel(rows, sheetName, fileName) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

/**
 * Exports structured tabular data to a styled PDF document.
 */
export function exportToPDF({ title, subtitle, columns, rows, fileName, orientation = 'landscape' }) {
  const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' });

  doc.setFillColor(30, 64, 175);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 56, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 32, 28);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  const generatedText = subtitle || `Generated on ${new Date().toLocaleString()}`;
  doc.text(generatedText, 32, 44);

  autoTable(doc, {
    startY: 72,
    head: [columns],
    body: rows,
    styles: {
      fontSize: 8.5,
      cellPadding: 5,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 28, right: 28 },
  });

  doc.save(`${fileName}.pdf`);
}
