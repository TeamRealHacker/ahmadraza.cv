/** Reads pixel dimensions from PNG, GIF, JPEG and WebP headers. null if unknown. */
export function imageSize(b: Uint8Array): { width: number; height: number } | null {
  const u16 = (i: number) => (b[i] << 8) | b[i + 1];
  const le16 = (i: number) => b[i] | (b[i + 1] << 8);
  const u32 = (i: number) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
  try {
    if (b[0] === 0x89 && b[1] === 0x50) return { width: u32(16), height: u32(20) };
    if (b[0] === 0x47 && b[1] === 0x49) return { width: le16(6), height: le16(8) };
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { height: u16(i + 5), width: u16(i + 7) };
        }
        i += 2 + u16(i + 2);
      }
      return null;
    }
    const tag = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (tag === "VP8 ") return { width: le16(26) & 0x3fff, height: le16(28) & 0x3fff };
    if (tag === "VP8L") {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (tag === "VP8X") {
      return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
    }
  } catch {}
  return null;
}

/** Fits an image into a canvas card no larger than `max` px on its long side. */
export function fitCard(width: number | undefined, height: number | undefined, max = 360): { w: number; h: number } {
  if (!width || !height) return { w: max, h: Math.round(max * 0.75) };
  const s = Math.min(1, max / Math.max(width, height));
  return { w: Math.max(80, Math.round(width * s)), h: Math.max(60, Math.round(height * s)) };
}
