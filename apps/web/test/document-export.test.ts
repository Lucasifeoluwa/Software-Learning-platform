import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inflateRawSync } from "node:zlib";
import type { ExportDocument } from "../src/lib/document-export.ts";
import { crc32, createDocx, createPdf, createZip, fileSlug, toPlainText, wrapLine } from "../src/lib/document-export.ts";

const decoder = new TextDecoder();

const sample: ExportDocument = {
  sections: [
    { body: "Images are layers.\nContainers are disposable.", heading: "Next.js · Docker for frontend leads" },
    { body: "Use <T> & \"quotes\" — and smart ‘quotes’.", heading: "TypeScript · Generics" },
  ],
  subtitle: "Software Learning Platform",
  title: "My learning notes",
};

/** Read a stored (uncompressed) zip back into { name: text }. */
function readZip(bytes: Uint8Array): Record<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const files: Record<string, string> = {};
  let offset = 0;

  while (view.getUint32(offset, true) === 0x04034b50) {
    const method = view.getUint16(offset + 8, true);
    const crc = view.getUint32(offset + 14, true);
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const name = decoder.decode(bytes.subarray(offset + 30, offset + 30 + nameLength));
    const start = offset + 30 + nameLength;
    const raw = bytes.subarray(start, start + size);
    const data = method === 8 ? new Uint8Array(inflateRawSync(raw)) : raw;

    assert.equal(crc32(data), crc, `${name}: CRC mismatch`);
    files[name] = decoder.decode(data);
    offset = start + size;
  }

  assert.equal(view.getUint32(offset, true), 0x02014b50, "central directory follows the entries");
  return files;
}

describe("crc32", () => {
  it("matches the standard check value", () => {
    assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  });
});

describe("createZip", () => {
  it("round-trips files and ends with an end-of-central-directory record", () => {
    const zip = createZip([{ data: new TextEncoder().encode("hello"), name: "a.txt" }]);
    assert.deepEqual(readZip(zip), { "a.txt": "hello" });

    const end = new DataView(zip.buffer, zip.byteLength - 22);
    assert.equal(end.getUint32(0, true), 0x06054b50);
    assert.equal(end.getUint16(10, true), 1);
  });
});

describe("createDocx", () => {
  const files = readZip(createDocx(sample));

  it("contains the three required parts", () => {
    assert.deepEqual(Object.keys(files).sort(), ["[Content_Types].xml", "_rels/.rels", "word/document.xml"]);
    assert.match(files["[Content_Types].xml"]!, /wordprocessingml\.document\.main\+xml/);
    assert.match(files["_rels/.rels"]!, /Target="word\/document\.xml"/);
  });

  it("writes one paragraph per line with XML escaped", () => {
    const xml = files["word/document.xml"]!;
    assert.match(xml, /<w:t xml:space="preserve">Images are layers\.<\/w:t>/);
    assert.match(xml, /<w:t xml:space="preserve">Containers are disposable\.<\/w:t>/);
    assert.match(xml, /Use &lt;T&gt; &amp; &quot;quotes&quot;/);
    assert.ok(!xml.includes("<T>"));
  });
});

describe("createPdf", () => {
  it("produces a PDF whose xref offsets point at their objects", () => {
    const pdf = createPdf(sample);
    const text = String.fromCharCode(...pdf);

    assert.ok(text.startsWith("%PDF-1.4"));
    assert.ok(text.trimEnd().endsWith("%%EOF"));

    const startxref = Number(text.match(/startxref\n(\d+)/)![1]);
    assert.ok(text.slice(startxref).startsWith("xref"));

    const entries = [...text.slice(startxref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    entries.forEach((offset, index) => {
      assert.ok(text.slice(offset).startsWith(`${index + 1} 0 obj`), `object ${index + 1} offset`);
    });
  });

  it("encodes text for WinAnsi and escapes PDF string syntax", () => {
    const text = String.fromCharCode(...createPdf({ sections: [{ body: "a (b) c\\d ‘q’ — 日本", heading: "h" }], title: "t" }));
    assert.match(text, /\(a \\\(b\\\) c\\\\d \\221q\\222 \\227 \?\?\)/);
  });

  it("paginates long notes and numbers the pages", () => {
    const long: ExportDocument = {
      sections: [{ body: Array.from({ length: 200 }, (_, i) => `Line ${i + 1}`).join("\n"), heading: "Long" }],
      title: "Notes",
    };
    const text = String.fromCharCode(...createPdf(long));
    const count = Number(text.match(/\/Count (\d+)/)![1]);

    assert.ok(count >= 4, `expected several pages, got ${count}`);
    assert.match(text, new RegExp(`page ${count} of ${count}`));
  });
});

describe("wrapLine", () => {
  it("keeps lines within the width and breaks very long words", () => {
    const lines = wrapLine(`${"word ".repeat(60)}${"x".repeat(200)}`, 300, 11);
    assert.ok(lines.length > 3);
    for (const line of lines) {
      // Helvetica averages well under 0.6em, so 300pt at 11pt holds < 60 chars.
      assert.ok(line.length < 60, `line too long: ${line.length}`);
    }
  });

  it("keeps empty lines so paragraphs stay separated", () => {
    assert.deepEqual(wrapLine("", 300, 11), [""]);
  });
});

describe("text helpers", () => {
  it("formats plain text with headings", () => {
    const text = toPlainText(sample);
    assert.ok(text.startsWith("My learning notes\nSoftware Learning Platform\n"));
    assert.match(text, /TypeScript · Generics\n-+\nUse <T>/);
  });

  it("makes file-safe slugs", () => {
    assert.equal(fileSlug("Docker for frontend leads"), "docker-for-frontend-leads");
    assert.equal(fileSlug("Next.js"), "next-js");
    assert.equal(fileSlug("!!!"), "notes");
  });
});
