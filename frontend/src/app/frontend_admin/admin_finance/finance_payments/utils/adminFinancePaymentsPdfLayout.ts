'use client';

export const NON_LATIN_PDF_FALLBACK_NOTICE =
  'ASCII fallback; use HTML Print or embed SIL OFL NotoSansDevanagari-Regular.ttf for native Devanagari';

export interface SanitizedPdfText { text: string; hasNonLatinFallback: boolean }
export interface PdfInfoMetadata { title: string; subject: string; keywords: string }

export function sanitizePdfText(value: unknown): SanitizedPdfText {
  const normalized = String(value ?? '')
    .replace(/INR\s*\u20B9/g, 'INR ')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/[\r\n\t\u00A0]+/g, ' ');
  return {
    text: normalized.replace(/[^\x20-\x7E]+/g, '?'),
    hasNonLatinFallback: /[^\x20-\x7E]/.test(normalized),
  };
}

export function escapePdfLiteral(ascii: string): string {
  return ascii.replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)');
}

export function wrapPdfText(ascii: string, maxChars: number): string[] {
  const limit = Math.max(8, Math.floor(maxChars));
  const cleaned = ascii.trim();
  if (!cleaned) return [''];
  const lines: string[] = [];
  let current = '';
  for (const word of cleaned.split(/\s+/)) {
    if (word.length > limit) {
      if (current) { lines.push(current); current = ''; }
      for (let i = 0; i < word.length; i += limit) lines.push(word.slice(i, i + limit));
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= limit) current = candidate;
    else { lines.push(current); current = word; }
  }
  if (current) lines.push(current);
  return lines;
}

export function pdfTextCmd(font: 'F1' | 'F2', size: number, x: number, y: number, ascii: string): string {
  return `BT\n/${font} ${size} Tf\n${x} ${y} Td\n(${escapePdfLiteral(ascii)}) Tj\nET\n`;
}

export function buildPdfInfo(title: string, subtitle: string, hasNonLatinFallback: boolean): PdfInfoMetadata {
  return {
    title,
    subject: hasNonLatinFallback ? NON_LATIN_PDF_FALLBACK_NOTICE : subtitle,
    keywords: hasNonLatinFallback ? 'ASCII fallback; Devanagari; NotoSansDevanagari-Regular.ttf' : 'Smart Library PDF',
  };
}

export function buildBannerCmd(
  color: [number, number, number],
  titleLines: string[],
  subLines: string[],
  bannerH: number,
  first: boolean,
): string {
  const [r, g, b] = color;
  if (!first) {
    return `${r} ${g} ${b} rg\n50 788 495 27 re f\n1 1 1 rg\n${pdfTextCmd('F1', 10, 62, 798, `${titleLines[0] ?? 'DOCUMENT'} (cont.)`)}0 0 0 rg\n`;
  }
  let out = `${r} ${g} ${b} rg\n50 ${815 - bannerH} 495 ${bannerH} re f\n1 1 1 rg\n`;
  let hy = 795;
  for (const ln of titleLines) { out += pdfTextCmd('F1', 15, 65, hy, ln); hy -= 18; }
  for (const ln of subLines) { out += pdfTextCmd('F2', 9, 65, hy, ln); hy -= 12; }
  return `${out}0 0 0 rg\n`;
}

export function assemblePdfBlob(pageStreams: string[], info: PdfInfoMetadata): Blob {
  const encoder = new TextEncoder();
  const header = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]);
  const chunks: Uint8Array[] = [header];
  const offsets: number[] = [];
  let totalBytes = header.length;
  const pushObj = (objNum: number, body: string): void => {
    const encoded = encoder.encode(`${objNum} 0 obj\n${body}\nendobj\n`);
    offsets.push(totalBytes);
    chunks.push(encoded);
    totalBytes += encoded.length;
  };
  const pageIds = pageStreams.map((_, idx) => 5 + idx * 2);
  const infoId = 5 + pageStreams.length * 2;
  const kids = pageIds.map((id) => `${id} 0 R`).join(' ');
  pushObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  pushObj(2, `<< /Type /Pages /Kids [${kids}] /Count ${pageIds.length} >>`);
  pushObj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  pushObj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  pageStreams.forEach((stream, idx) => {
    const pageId = 5 + idx * 2;
    const contentId = 6 + idx * 2;
    const streamLen = encoder.encode(stream).length;
    pushObj(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
    pushObj(contentId, `<< /Length ${streamLen} >>\nstream\n${stream}\nendstream`);
  });
  pushObj(infoId, `<< /Title (${escapePdfLiteral(info.title)}) /Subject (${escapePdfLiteral(info.subject)}) /Keywords (${escapePdfLiteral(info.keywords)}) >>`);
  const size = infoId + 1;
  const startXref = totalBytes;
  let xref = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  const trailer = `trailer\n<< /Size ${size} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${startXref}\n%%EOF\n`;
  const tail = encoder.encode(xref + trailer);
  chunks.push(tail);
  totalBytes += tail.length;
  const merged = new Uint8Array(totalBytes);
  let cursor = 0;
  for (const chunk of chunks) { merged.set(chunk, cursor); cursor += chunk.length; }
  return new Blob([merged], { type: 'application/pdf' });
}
