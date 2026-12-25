/**
 * Zero-dependency ISO/IEC 18004 compliant QR Code Matrix Generator (Byte mode, EC Level M).
 * Supports Version 1..8 (21x21 up to 49x49, up to ~150 UTF-8 bytes) so standard smartphone cameras
 * and BarcodeDetector APIs decode Gate passes, storefront URLs, and UPI deep-links reliably.
 */

// GF(256) Log / Exp lookup tables (primitive polynomial 0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Level M specifications for QR Versions 1..8 (single/two block exact capacities & EC counts)
interface VersionSpec {
  version: number;
  size: number;
  totalDataBytes: number;
  ecPerBlock: number;
  blocks: number;
  align: number[];
}

const VERSION_SPECS_M: VersionSpec[] = [
  { version: 1, size: 21, totalDataBytes: 16, ecPerBlock: 10, blocks: 1, align: [] },
  { version: 2, size: 25, totalDataBytes: 28, ecPerBlock: 16, blocks: 1, align: [6, 18] },
  { version: 3, size: 29, totalDataBytes: 44, ecPerBlock: 26, blocks: 1, align: [6, 22] },
  { version: 4, size: 33, totalDataBytes: 64, ecPerBlock: 18, blocks: 2, align: [6, 26] },
  { version: 5, size: 37, totalDataBytes: 86, ecPerBlock: 24, blocks: 2, align: [6, 30] },
  { version: 6, size: 41, totalDataBytes: 108, ecPerBlock: 16, blocks: 4, align: [6, 34] },
  { version: 7, size: 45, totalDataBytes: 124, ecPerBlock: 18, blocks: 4, align: [6, 22, 38] },
  { version: 8, size: 49, totalDataBytes: 154, ecPerBlock: 22, blocks: 4, align: [6, 24, 42] },
];

// BCH(15,5) format bits for Level M (00) + Mask 0..7 (precomputed with 0x5412 XOR mask)
const FORMAT_BITS_M = [
  0b101010000010010, // mask 0
  0b101000100100101, // mask 1
  0b101111001111100, // mask 2
  0b101101101001011, // mask 3
  0b100010111111001, // mask 4
  0b100000011001110, // mask 5
  0b100111110010111, // mask 6
  0b100101010100000, // mask 7
];

export function generateQrMatrix(text: string): boolean[][] {
  const utf8 = new TextEncoder().encode(text || "https://gate.market");
  const capped = utf8.slice(0, 150);
  const neededBytes = capped.length + 2; // 4-bit mode + 8-bit count + payload + 4-bit terminator ~= len + 2

  const spec =
    VERSION_SPECS_M.find((v) => v.totalDataBytes >= neededBytes) ||
    VERSION_SPECS_M[VERSION_SPECS_M.length - 1];

  const payload = capped.slice(0, spec.totalDataBytes - 2);

  // Build bit buffer (Mode 0100 = Byte, 8-bit length, data, 0000 terminator, pad)
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  const maxBits = spec.totalDataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
    dataBytes.push(v);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataBytes.length < spec.totalDataBytes) {
    dataBytes.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // Split into blocks & compute Reed-Solomon EC parity
  const baseBlockLen = Math.floor(spec.totalDataBytes / spec.blocks);
  const extraBlocks = spec.totalDataBytes % spec.blocks;
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let b = 0; b < spec.blocks; b++) {
    const len = baseBlockLen + (b >= spec.blocks - extraBlocks ? 1 : 0);
    const slice = new Uint8Array(dataBytes.slice(offset, offset + len));
    offset += len;
    dataBlocks.push(slice);
    ecBlocks.push(rsEncode(slice, spec.ecPerBlock));
  }

  // Interleave data codewords + EC codewords
  const finalBytes: number[] = [];
  const maxDataLen = baseBlockLen + (extraBlocks > 0 ? 1 : 0);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) if (i < blk.length) finalBytes.push(blk[i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) finalBytes.push(ec[i]);
  }

  const finalBits: number[] = [];
  for (const byte of finalBytes) {
    for (let b = 7; b >= 0; b--) finalBits.push((byte >> b) & 1);
  }
  // Version 7 & 8 have 0 remainder bits; versions 2..6 have 7 remainder bits
  const remainder = spec.version >= 2 && spec.version <= 6 ? 7 : 0;
  for (let i = 0; i < remainder; i++) finalBits.push(0);

  // Build matrix template (null = data area)
  const N = spec.size;
  const mod: (boolean | null)[][] = Array.from({ length: N }, () => Array(N).fill(null));
  const reserved: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

  const setModule = (r: number, c: number, dark: boolean) => {
    mod[r][c] = dark;
    reserved[r][c] = true;
  };

  const placeFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
        const inOuter = r === 0 || r === 6 || c === 0 || c === 6;
        const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const inSep = r === -1 || r === 7 || c === -1 || c === 7;
        setModule(rr, cc, !inSep && (inOuter || inCore));
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, N - 7);
  placeFinder(N - 7, 0);

  // Alignment patterns
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if ((ar < 9 && ac < 9) || (ar < 9 && ac > N - 9) || (ar > N - 9 && ac < 9)) continue;
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
          setModule(ar + r, ac + c, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    if (!reserved[6][i]) setModule(6, i, i % 2 === 0);
    if (!reserved[i][6]) setModule(i, 6, i % 2 === 0);
  }

  // Dark module & reserve format info areas
  setModule(N - 8, 8, true);
  for (let i = 0; i <= 8; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
    if (i < 8 && !reserved[8][N - 1 - i]) reserved[8][N - 1 - i] = true;
    if (i < 7 && !reserved[N - 1 - i][8]) reserved[N - 1 - i][8] = true;
  }

  // Version 7+ version info blocks (6x3 & 3x6 reserved before masking)
  if (spec.version >= 7) {
    const VERSION_BITS: Record<number, number> = { 7: 0x07c94, 8: 0x085bc };
    const vbits = VERSION_BITS[spec.version] || 0;
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((vbits >> i) & 1);
      const a = Math.floor(i / 3);
      const b = N - 11 + (i % 3);
      setModule(a, b, bit);
      setModule(b, a, bit);
    }
  }

  // Place data bits in zig-zag columns right-to-left
  let bitIdx = 0;
  let upward = true;
  for (let col = N - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < N; step++) {
      const r = upward ? N - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (!reserved[r][c]) {
          mod[r][c] = bitIdx < finalBits.length ? finalBits[bitIdx] === 1 : false;
          bitIdx++;
        }
      }
    }
    upward = !upward;
  }

  // Evaluate mask patterns 0..7 using standard penalty approximation (balance + runs) and pick lowest
  let bestMask = 0;
  let bestPenalty = Infinity;
  const maskFn = (m: number, r: number, c: number) => {
    if (m === 0) return (r + c) % 2 === 0;
    if (m === 1) return r % 2 === 0;
    if (m === 2) return c % 3 === 0;
    if (m === 3) return (r + c) % 3 === 0;
    if (m === 4) return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    if (m === 5) return ((r * c) % 2) + ((r * c) % 3) === 0;
    if (m === 6) return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  };

  for (let m = 0; m < 8; m++) {
    let darkCount = 0;
    let penalty = 0;
    for (let r = 0; r < N; r++) {
      let run = 0;
      let prev = false;
      for (let c = 0; c < N; c++) {
        const val = reserved[r][c] ? Boolean(mod[r][c]) : Boolean(mod[r][c]) !== maskFn(m, r, c);
        if (val) darkCount++;
        if (c === 0 || val !== prev) {
          if (run >= 5) penalty += 3 + (run - 5);
          run = 1;
          prev = val;
        } else run++;
      }
      if (run >= 5) penalty += 3 + (run - 5);
    }
    const pct = (darkCount * 100) / (N * N);
    penalty += Math.abs(pct - 50) * 2;
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = m;
    }
  }

  // Apply best mask and write format bits
  const out: boolean[][] = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) =>
      reserved[r][c] ? Boolean(mod[r][c]) : Boolean(mod[r][c]) !== maskFn(bestMask, r, c)
    )
  );

  const fmt = FORMAT_BITS_M[bestMask];
  const fCoords1: [number, number][] = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const fCoords2: [number, number][] = [
    [N - 1, 8], [N - 2, 8], [N - 3, 8], [N - 4, 8], [N - 5, 8], [N - 6, 8], [N - 7, 8],
    [8, N - 8], [8, N - 7], [8, N - 6], [8, N - 5], [8, N - 4], [8, N - 3], [8, N - 2], [8, N - 1],
  ];
  for (let i = 0; i < 15; i++) {
    const bit = Boolean((fmt >> (14 - i)) & 1);
    out[fCoords1[i][0]][fCoords1[i][1]] = bit;
    out[fCoords2[i][0]][fCoords2[i][1]] = bit;
  }

  return out;
}
