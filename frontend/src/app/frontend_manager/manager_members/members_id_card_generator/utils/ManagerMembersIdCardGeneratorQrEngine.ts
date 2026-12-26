// RESPONSIBILITY: Pure module-local ISO/IEC 18004 QR Code Model 2 SVG encoder (Byte mode, Versions 1-10).
// Keeps members_id_card_generator free of cross-submodule imports (Rule 63) while rendering real scannable QR codes.

const RS_BLOCKS: number[][][] = [
  [[1, 26, 19], [1, 26, 16], [1, 26, 13], [1, 26, 9]], [[1, 44, 34], [1, 44, 28], [1, 44, 22], [1, 44, 16]],
  [[1, 70, 55], [1, 70, 44], [2, 35, 17], [2, 35, 13]], [[1, 100, 80], [2, 50, 32], [2, 50, 24], [4, 25, 9]],
  [[1, 134, 108], [2, 67, 43], [2, 33, 15, 2, 34, 16], [2, 33, 11, 2, 34, 12]],
  [[2, 86, 68], [4, 43, 27], [4, 43, 19], [4, 43, 15]], [[2, 98, 78], [4, 49, 31], [2, 32, 14, 4, 33, 15], [4, 39, 13, 1, 40, 14]],
  [[2, 121, 97], [2, 60, 38, 2, 61, 39], [4, 40, 18, 2, 41, 19], [4, 40, 14, 2, 41, 15]],
  [[2, 146, 116], [3, 58, 36, 2, 59, 37], [4, 36, 16, 4, 37, 17], [4, 36, 12, 4, 37, 13]],
  [[2, 86, 68, 2, 87, 69], [4, 69, 43, 1, 70, 44], [6, 43, 19, 2, 44, 20], [6, 43, 15, 2, 44, 16]],
];
const ALIGN_POS: number[][] = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const EXP = new Uint8Array(256); const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; } EXP[255] = EXP[0]; const gexp = (n: number) => EXP[((n % 255) + 255) % 255];

function polyMul(a: number[], b: number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) if (a[i] && b[j]) out[i + j] ^= gexp(LOG[a[i]] + LOG[b[j]]);
  return out;
}
function polyMod(num: number[], den: number[]): number[] {
  const res = [...num];
  for (let i = 0; i <= res.length - den.length; i++) {
    if (!res[i]) continue;
    const ratio = LOG[res[i]] - LOG[den[0]];
    for (let j = 0; j < den.length; j++) res[i + j] ^= gexp(LOG[den[j]] + ratio);
  }
  return res.slice(res.length - den.length + 1);
}
function bchTypeInfo(data: number): number {
  let d = data << 10;
  const digits = (v: number) => { let c = 0; while (v) { c++; v >>>= 1; } return c; };
  while (digits(d) - digits(0x537) >= 0) d ^= 0x537 << (digits(d) - digits(0x537));
  return ((data << 10) | d) ^ 0x5412;
}
function getBlocks(ver: number, ecIdx: number): Array<{ total: number; data: number }> {
  const spec = RS_BLOCKS[ver - 1][ecIdx];
  const out: Array<{ total: number; data: number }> = [];
  for (let i = 0; i < spec.length; i += 3) for (let j = 0; j < spec[i]; j++) out.push({ total: spec[i + 1], data: spec[i + 2] });
  return out;
}

/** Generates a real scannable SVG path for arbitrary UTF-8 payloads (EC level L supports up to 271 bytes). */
export function buildIdCardQrSvgPath(text: string, margin = 2): { viewBox: string; path: string } {
  const bytes = new TextEncoder().encode(text.trim() || 'INVALID');
  const ecLevel = 1;
  let ver = 1;
  while (ver <= 10 && bytes.length + 2 > getBlocks(ver, ecLevel).reduce((s, b) => s + b.data, 0)) ver++;
  const capped = ver > 10 ? bytes.slice(0, 260) : bytes;
  const resolvedVer = ver > 10 ? 10 : ver;
  const blocks = getBlocks(resolvedVer, ecLevel);
  const totalDataBytes = blocks.reduce((s, b) => s + b.data, 0);
  const buf: number[] = []; let bitLen = 0;
  const put = (val: number, len: number) => {
    for (let i = 0; i < len; i++) {
      const idx = Math.floor(bitLen / 8); if (buf.length <= idx) buf.push(0);
      if ((val >>> (len - i - 1)) & 1) buf[idx] |= 0x80 >>> (bitLen % 8);
      bitLen++;
    }
  };
  put(4, 4); put(capped.length, resolvedVer >= 10 ? 16 : 8);
  for (const b of capped) put(b, 8);
  if (bitLen + 4 <= totalDataBytes * 8) put(0, 4);
  while (bitLen % 8 !== 0) put(0, 1);
  while (buf.length < totalDataBytes) { buf.push(0xec); if (buf.length < totalDataBytes) buf.push(0x11); }
  let off = 0; const dc: number[][] = []; const ec: number[][] = [];
  for (const b of blocks) {
    const chunk = buf.slice(off, off + b.data); off += b.data; dc.push(chunk);
    let gen = [1]; const ecLen = b.total - b.data;
    for (let i = 0; i < ecLen; i++) gen = polyMul(gen, [1, gexp(i)]);
    ec.push(polyMod([...chunk, ...new Array<number>(ecLen).fill(0)], gen));
  }
  const stream: number[] = [];
  for (let i = 0; i < Math.max(...dc.map((a) => a.length)); i++) for (const a of dc) if (i < a.length) stream.push(a[i]);
  for (let i = 0; i < Math.max(...ec.map((a) => a.length)); i++) for (const a of ec) if (i < a.length) stream.push(a[i]);
  const size = resolvedVer * 4 + 17;
  const m: Array<Array<boolean | null>> = Array.from({ length: size }, () => Array<boolean | null>(size).fill(null));
  const finder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      if (row + r < 0 || row + r >= size || col + c < 0 || col + c >= size) continue;
      m[row + r][col + c] = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6)) || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
    }
  };
  finder(0, 0); finder(size - 7, 0); finder(0, size - 7);
  for (const r of ALIGN_POS[resolvedVer - 1]) for (const c of ALIGN_POS[resolvedVer - 1]) {
    if (m[r][c] !== null) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc2 = -2; dc2 <= 2; dc2++) m[r + dr][c + dc2] = dr === -2 || dr === 2 || dc2 === -2 || dc2 === 2 || (dr === 0 && dc2 === 0);
  }
  for (let i = 8; i < size - 8; i++) { if (m[i][6] === null) m[i][6] = i % 2 === 0; if (m[6][i] === null) m[6][i] = i % 2 === 0; }
  const typeBits = bchTypeInfo((ecLevel << 3) | 0);
  for (let i = 0; i < 15; i++) {
    const bit = ((typeBits >> i) & 1) === 1;
    m[i < 6 ? i : i < 8 ? i + 1 : size - 15 + i][8] = bit; m[8][i < 8 ? size - i - 1 : i < 9 ? 15 - i : 14 - i] = bit;
  }
  m[size - 8][8] = true;
  let inc = -1; let r = size - 1; let bIdx = 7; let sIdx = 0;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    while (r >= 0 && r < size) {
      for (let dc2 = 0; dc2 < 2; dc2++) {
        if (m[r][col - dc2] !== null) continue;
        let dark = sIdx < stream.length && ((stream[sIdx] >>> bIdx) & 1) === 1;
        if ((r + col - dc2) % 2 === 0) dark = !dark;
        m[r][col - dc2] = dark; if (--bIdx < 0) { bIdx = 7; sIdx++; }
      }
      r += inc;
    }
    r -= inc; inc = -inc;
  }
  const parts: string[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (m[y][x]) parts.push(`M${x + margin},${y + margin}h1v1h-1z`);
  return { viewBox: `0 0 ${size + margin * 2} ${size + margin * 2}`, path: parts.join(' ') };
}
/** Formats a standards-compliant WPA Wi-Fi QR string (empty when SSID or password missing). */
export function buildIdCardWifiQrPayload(ssid?: string, password?: string): string {
  const s = (ssid ?? '').trim(); const p = (password ?? '').trim();
  return !s || !p ? '' : `WIFI:S:${s.replace(/([\\;,:"'])/g, '\\$1')};T:WPA;P:${p.replace(/([\\;,:"'])/g, '\\$1')};;`;
}
