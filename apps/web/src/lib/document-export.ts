/**
 * Dependency-free document writers for exporting notes: plain text, a minimal
 * Word .docx (a zip of three XML parts), and a paginated PDF using the
 * built-in Helvetica fonts. Pure functions that return bytes, so they run in
 * the browser and in tests alike.
 */

export interface DocumentSection {
  heading: string;
  body: string;
}

export interface ExportDocument {
  title: string;
  subtitle?: string;
  sections: DocumentSection[];
}

const encoder = new TextEncoder();

/* ------------------------------------------------------------------ */
/* Plain text                                                          */
/* ------------------------------------------------------------------ */

export function toPlainText(doc: ExportDocument): string {
  const parts = [doc.title, ...(doc.subtitle ? [doc.subtitle] : []), ""];

  for (const section of doc.sections) {
    parts.push(section.heading, "-".repeat(Math.min(section.heading.length, 72)), section.body.trimEnd(), "");
  }

  return `${parts.join("\n").trimEnd()}\n`;
}

/* ------------------------------------------------------------------ */
/* Zip (store only) + .docx                                            */
/* ------------------------------------------------------------------ */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** An uncompressed zip archive. Enough for .docx, which Word accepts stored. */
export function createZip(files: { name: string; data: Uint8Array }[], date: Date = new Date()): Uint8Array {
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const size = file.data.length;

    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x0800, true); // UTF-8 names
    header.setUint16(8, 0, true); // stored
    header.setUint16(10, dosTime, true);
    header.setUint16(12, dosDate, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, size, true);
    header.setUint32(22, size, true);
    header.setUint16(26, name.length, true);
    local.push(new Uint8Array(header.buffer), name, file.data);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, dosTime, true);
    entry.setUint16(14, dosDate, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, size, true);
    entry.setUint32(24, size, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), name);

    offset += 30 + name.length + size;
  }

  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  return concat([...local, ...central, new Uint8Array(end.buffer)]);
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // Control characters other than tab/newline are invalid in XML 1.0.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

function docxParagraph(text: string, style: { bold?: boolean; sizeHalfPoints?: number; color?: string } = {}): string {
  const props = [
    style.bold ? "<w:b/>" : "",
    style.color ? `<w:color w:val="${style.color}"/>` : "",
    style.sizeHalfPoints ? `<w:sz w:val="${style.sizeHalfPoints}"/>` : "",
  ].join("");
  const runProps = props ? `<w:rPr>${props}</w:rPr>` : "";
  const runs = text
    .split("\t")
    .map((piece, index) => `${index > 0 ? "<w:tab/>" : ""}<w:t xml:space="preserve">${escapeXml(piece)}</w:t>`)
    .join("");

  return `<w:p><w:r>${runProps}${runs}</w:r></w:p>`;
}

export function createDocx(doc: ExportDocument): Uint8Array {
  const body = [
    docxParagraph(doc.title, { bold: true, sizeHalfPoints: 40 }),
    ...(doc.subtitle ? [docxParagraph(doc.subtitle, { color: "555555" })] : []),
    ...doc.sections.flatMap((section) => [
      docxParagraph(""),
      docxParagraph(section.heading, { bold: true, sizeHalfPoints: 28 }),
      ...section.body.trimEnd().split(/\r?\n/).map((line) => docxParagraph(line)),
    ]),
  ].join("");

  const documentXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>` +
    `<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>` +
    `</w:sectPr></w:body></w:document>`;

  const contentTypes =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `</Types>`;

  const rels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`;

  return createZip([
    { data: encoder.encode(contentTypes), name: "[Content_Types].xml" },
    { data: encoder.encode(rels), name: "_rels/.rels" },
    { data: encoder.encode(documentXml), name: "word/document.xml" },
  ]);
}

/* ------------------------------------------------------------------ */
/* PDF                                                                 */
/* ------------------------------------------------------------------ */

// Helvetica advance widths (per 1000 em) for ASCII 32..126, from the standard AFM.
const HELVETICA_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833,
  722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556,
  556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334,
  260, 334, 584,
];

// Characters outside Latin-1 that WinAnsiEncoding still has a byte for.
const WIN_ANSI_EXTRAS: Record<string, number> = {
  "–": 0x96, "—": 0x97, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94,
  "•": 0x95, "…": 0x85, "€": 0x80, "™": 0x99,
};

function toWinAnsi(char: string): number {
  const code = char.codePointAt(0) ?? 63;
  if (code >= 32 && code <= 126) return code;
  if (code >= 160 && code <= 255) return code;
  return WIN_ANSI_EXTRAS[char] ?? 63; // "?"
}

function charWidth(char: string, size: number, bold: boolean): number {
  const code = char.charCodeAt(0);
  const base = code >= 32 && code <= 126 ? HELVETICA_WIDTHS[code - 32]! : 556;
  return ((bold ? base * 1.06 : base) * size) / 1000;
}

/** Greedy word wrap by measured width; breaks over-long words too. */
export function wrapLine(text: string, maxWidth: number, size: number, bold = false): string[] {
  const words = text.replace(/\t/g, "    ").split(/(\s+)/);
  const lines: string[] = [];
  let line = "";
  let width = 0;
  const measure = (value: string) => [...value].reduce((sum, char) => sum + charWidth(char, size, bold), 0);

  for (const word of words) {
    if (word === "") continue;
    const wordWidth = measure(word);

    if (width + wordWidth <= maxWidth) {
      line += word;
      width += wordWidth;
      continue;
    }

    if (/^\s+$/.test(word)) {
      lines.push(line.trimEnd());
      line = "";
      width = 0;
      continue;
    }

    if (line.trim()) {
      lines.push(line.trimEnd());
    }
    line = "";
    width = 0;

    for (const char of word) {
      const w = charWidth(char, size, bold);
      if (width + w > maxWidth && line) {
        lines.push(line);
        line = "";
        width = 0;
      }
      line += char;
      width += w;
    }
  }

  lines.push(line.trimEnd());
  return lines;
}

function pdfString(text: string): string {
  let out = "";
  for (const char of text) {
    const byte = toWinAnsi(char);
    const ch = String.fromCharCode(byte);
    out += ch === "\\" || ch === "(" || ch === ")" ? `\\${ch}` : byte > 126 ? `\\${byte.toString(8).padStart(3, "0")}` : ch;
  }
  return `(${out})`;
}

interface PdfLine {
  text: string;
  size: number;
  bold: boolean;
  gapBefore: number;
  color: number;
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 56;

export function createPdf(doc: ExportDocument): Uint8Array {
  const usable = PAGE_WIDTH - MARGIN * 2;
  const lines: PdfLine[] = [];
  const add = (text: string, size: number, bold: boolean, gapBefore = 0, color = 0) => {
    wrapLine(text, usable, size, bold).forEach((piece, index) =>
      lines.push({ bold, color, gapBefore: index === 0 ? gapBefore : 0, size, text: piece }),
    );
  };

  add(doc.title, 22, true);
  if (doc.subtitle) add(doc.subtitle, 10, false, 6, 0.35);
  for (const section of doc.sections) {
    add(section.heading, 14, true, 22);
    for (const paragraph of section.body.trimEnd().split(/\r?\n/)) {
      add(paragraph, 11, false, 0);
    }
  }

  // Lay lines onto pages.
  const pages: string[] = [];
  let ops: string[] = [];
  let y = PAGE_HEIGHT - MARGIN;
  const flush = () => {
    pages.push(ops.join("\n"));
    ops = [];
    y = PAGE_HEIGHT - MARGIN;
  };

  for (const line of lines) {
    const leading = line.size * 1.4;
    const atTop = y === PAGE_HEIGHT - MARGIN;
    const needed = (atTop ? 0 : line.gapBefore) + leading;

    if (y - needed < MARGIN) {
      flush();
    }
    y -= (y === PAGE_HEIGHT - MARGIN ? 0 : line.gapBefore) + leading;
    ops.push(
      `BT /${line.bold ? "F2" : "F1"} ${line.size} Tf ${line.color} g ${MARGIN} ${y.toFixed(2)} Td ${pdfString(line.text)} Tj ET`,
    );
  }
  flush();

  // Page numbers.
  const total = pages.length;
  const numbered = pages.map(
    (content, index) => `${content}\nBT /F1 9 Tf 0.45 g ${MARGIN} 30 Td ${pdfString(`${doc.title} — page ${index + 1} of ${total}`)} Tj ET`,
  );

  // Objects: 1 catalog, 2 pages, 3 F1, 4 F2, then a page + content pair per page.
  const objects: string[] = [];
  const pageIds = numbered.map((_, index) => 5 + index * 2);
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${total} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  numbered.forEach((content, index) => {
    const pageId = pageIds[index]!;
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
    objects[pageId + 1] = `<< /Length ${latin1(content).length} >>\nstream\n${content}\nendstream`;
  });

  // Serialize with byte offsets for the xref table. Content is ASCII-only
  // (non-ASCII is written as octal escapes), so string length == byte length.
  let out = "%PDF-1.4\n%âãÏÓ\n";
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = latin1(out).length;
    out += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = latin1(out).length;
  out += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) {
    out += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return latin1(out);
}

function latin1(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    bytes[i] = text.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Browser download                                                    */
/* ------------------------------------------------------------------ */

export const MIME = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
  txt: "text/plain;charset=utf-8",
} as const;

/** Save bytes or text as a file via a temporary object URL. */
export function downloadFile(filename: string, content: Uint8Array | string, type: string) {
  const part: BlobPart = typeof content === "string" ? content : new Uint8Array(content);
  const url = URL.createObjectURL(new Blob([part], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A filesystem-safe slug for file names. */
export function fileSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "notes";
}
