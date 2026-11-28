import { NextResponse } from "next/server";

function csvCell(cell: unknown) {
  const text = String(cell ?? "");
  const isPhone = /^\+[\d\s().-]{5,}$/.test(text);
  const safe = /^[=+\-@\t\r]/.test(text) && !isPhone ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function csvResponse(filename: string, headers: string[], rows: unknown[][]) {
  const body =
    "\uFEFF" + [headers.join(","), ...rows.map((row) => row.map(csvCell).join(","))].join("\n");
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

/** A one-page Helvetica PDF. Non-ASCII characters are replaced so the file stays valid. */
export function pdfResponse(filename: string, lines: string[]) {
  const commands = lines.slice(0, 40).map((line, index) => {
    const safe = line.replace(/[^\x20-\x7E]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    return `BT /F1 11 Tf 48 ${800 - index * 18} Td (${safe}) Tj ET`;
  });
  const stream = commands.join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(body.length);
    body += object;
  }
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n`;
  body += "0000000000 65535 f \n";
  for (let index = 1; index < offsets.length; index++) {
    body += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
