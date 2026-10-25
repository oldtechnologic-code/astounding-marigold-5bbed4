export interface ImageDimensions {
  width: number;
  height: number;
}

function readExifOrientation(buf: Uint8Array, tiffStart: number, segEnd: number): number {
  if (tiffStart + 8 > segEnd || segEnd > buf.length) return 1;
  const little =
    buf[tiffStart] === 0x49 && buf[tiffStart + 1] === 0x49
      ? true
      : buf[tiffStart] === 0x4d && buf[tiffStart + 1] === 0x4d
        ? false
        : null;
  if (little === null) return 1;

  const u16 = (pos: number) =>
    little ? buf[pos] | (buf[pos + 1] << 8) : (buf[pos] << 8) | buf[pos + 1];
  const u32 = (pos: number) =>
    little
      ? (buf[pos] | (buf[pos + 1] << 8) | (buf[pos + 2] << 16) | (buf[pos + 3] << 24)) >>> 0
      : ((buf[pos] << 24) | (buf[pos + 1] << 16) | (buf[pos + 2] << 8) | buf[pos + 3]) >>> 0;

  if (u16(tiffStart + 2) !== 0x002a) return 1;
  const ifdOffset = u32(tiffStart + 4);
  const ifdPos = tiffStart + ifdOffset;
  if (ifdPos + 2 > segEnd) return 1;

  const entries = u16(ifdPos);
  for (let i = 0; i < entries; i++) {
    const entry = ifdPos + 2 + i * 12;
    if (entry + 12 > segEnd) break;
    if (u16(entry) === 0x0112) {
      const value = u16(entry + 8);
      return value >= 1 && value <= 8 ? value : 1;
    }
  }
  return 1;
}

function ascii(buf: Uint8Array, start: number, end: number): string {
  let out = "";
  for (let i = start; i < end && i < buf.length; i++) {
    out += String.fromCharCode(buf[i]);
  }
  return out;
}

function u16be(buf: Uint8Array, pos: number): number {
  return (buf[pos] << 8) | buf[pos + 1];
}

function u16le(buf: Uint8Array, pos: number): number {
  return buf[pos] | (buf[pos + 1] << 8);
}

function u32be(buf: Uint8Array, pos: number): number {
  return ((buf[pos] << 24) | (buf[pos + 1] << 16) | (buf[pos + 2] << 8) | buf[pos + 3]) >>> 0;
}

function i32le(buf: Uint8Array, pos: number): number {
  return buf[pos] | (buf[pos + 1] << 8) | (buf[pos + 2] << 16) | (buf[pos + 3] << 24);
}

function parseIsobmffDimensions(buf: Uint8Array): ImageDimensions | null {
  let width = 0;
  let height = 0;
  let swap = false;

  for (let i = 0; i + 8 <= buf.length; i++) {
    const type = ascii(buf, i + 4, i + 8);
    if (type === "ispe" && i + 20 <= buf.length) {
      const size = u32be(buf, i);
      if (size >= 20) {
        width = u32be(buf, i + 12);
        height = u32be(buf, i + 16);
      }
    } else if (type === "irot" && i + 9 <= buf.length) {
      const size = u32be(buf, i);
      if (size === 9 && (buf[i + 8] & 0x03) % 2 === 1) {
        swap = true;
      }
    }
  }

  if (width > 0 && height > 0) {
    return swap ? { width: height, height: width } : { width, height };
  }
  return null;
}

/**
 * Extrait `{ width, height }` (orientation EXIF appliquée) à partir des
 * premiers octets d'une image JPEG, PNG, WebP, GIF, BMP ou AVIF/HEIC.
 */
export function parseImageDimensions(buf: Uint8Array): ImageDimensions | null {
  if (buf.length < 10) return null;

  // PNG (IHDR)
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    const width = u32be(buf, 16);
    const height = u32be(buf, 20);
    return width > 0 && height > 0 ? { width, height } : null;
  }

  // GIF
  if (buf.length >= 10 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    const width = u16le(buf, 6);
    const height = u16le(buf, 8);
    return width > 0 && height > 0 ? { width, height } : null;
  }

  // BMP
  if (buf.length >= 26 && buf[0] === 0x42 && buf[1] === 0x4d) {
    const width = Math.abs(i32le(buf, 18));
    const height = Math.abs(i32le(buf, 22));
    return width > 0 && height > 0 ? { width, height } : null;
  }

  // WebP (VP8 / VP8L / VP8X)
  if (
    buf.length >= 30 &&
    ascii(buf, 0, 4) === "RIFF" &&
    ascii(buf, 8, 12) === "WEBP"
  ) {
    const chunk = ascii(buf, 12, 16);
    if (chunk === "VP8 ") {
      const width = u16le(buf, 26) & 0x3fff;
      const height = u16le(buf, 28) & 0x3fff;
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (chunk === "VP8L") {
      const b0 = buf[21];
      const b1 = buf[22];
      const b2 = buf[23];
      const b3 = buf[24];
      const width = 1 + (((b1 & 0x3f) << 8) | b0);
      const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (chunk === "VP8X") {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return width > 0 && height > 0 ? { width, height } : null;
    }
  }

  // AVIF / HEIC (ISOBMFF ftyp)
  if (buf.length >= 16 && ascii(buf, 4, 8) === "ftyp") {
    return parseIsobmffDimensions(buf);
  }

  // JPEG (SOF0..SOF15 + EXIF Orientation 5..8)
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let orientation = 1;
    let width = 0;
    let height = 0;
    let i = 2;

    while (i + 3 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      while (i < buf.length && buf[i] === 0xff) i++;
      if (i >= buf.length) break;
      const marker = buf[i];
      i++;

      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        continue;
      }
      if (marker === 0xd9 || marker === 0xda) {
        break;
      }
      if (i + 2 > buf.length) break;
      const segLen = u16be(buf, i);
      if (segLen < 2) break;
      const segEnd = i + segLen;

      if (
        marker === 0xe1 &&
        i + 8 <= buf.length &&
        ascii(buf, i + 2, i + 8) === "Exif\0\0"
      ) {
        orientation = readExifOrientation(buf, i + 8, Math.min(segEnd, buf.length));
      } else if (
        ((marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf)) &&
        i + 7 <= buf.length
      ) {
        height = u16be(buf, i + 3);
        width = u16be(buf, i + 5);
        break;
      }

      i = segEnd;
    }

    if (width > 0 && height > 0) {
      return orientation >= 5 && orientation <= 8
        ? { width: height, height: width }
        : { width, height };
    }
  }

  return null;
}

export function parseDataUrlDimensions(raw: string): ImageDimensions | null {
  const trimmed = raw.trim();
  const comma = trimmed.indexOf(",");
  if (comma < 0 || !/^data:/i.test(trimmed)) return null;
  const header = trimmed.slice(0, comma);
  let payload = trimmed.slice(comma + 1);
  if (!/;base64/i.test(header)) return null;
  payload = payload.replace(/\s+/g, "");
  const cleanLen = payload.length - (payload.length % 4);
  if (cleanLen < 16) return null;
  const buf = Buffer.from(payload.slice(0, cleanLen), "base64");
  return parseImageDimensions(buf);
}
