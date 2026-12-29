// Photo Safe: read and remove hidden details from photo files.
// Pure functions on bytes (Uint8Array). Runs in the browser and in Node tests.
// Nothing here touches the network.
import { say } from './say.js';

const TAGS = {
  0x010e: 'description', 0x010f: 'make', 0x0110: 'model', 0x0112: 'orientation',
  0x0131: 'software', 0x0132: 'dateTime', 0x013b: 'artist', 0x8298: 'copyright',
};
const EXIF_TAGS = { 0x9003: 'dateTaken', 0xa430: 'ownerName', 0xa431: 'serialNumber', 0xa434: 'lensModel' };

function u16(b, o, le) { return le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]; }
function u32(b, o, le) {
  return le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) + b[o + 3] * 0x1000000
    : b[o] * 0x1000000 + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]);
}
function ascii(b, o, n) {
  let s = '';
  for (let i = 0; i < n && o + i < b.length; i++) { if (!b[o + i]) break; s += String.fromCharCode(b[o + i]); }
  return s.trim();
}
const TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

// Read one IFD; returns {entries: Map(tag -> {type,count,off}), next}
function readIfd(t, off, le) {
  const entries = new Map();
  if (off + 2 > t.length) return { entries, next: 0 };
  const n = u16(t, off, le);
  for (let i = 0; i < n; i++) {
    const e = off + 2 + i * 12;
    if (e + 12 > t.length) break;
    const tag = u16(t, e, le), type = u16(t, e + 2, le), count = u32(t, e + 4, le);
    const size = (TYPE_SIZE[type] || 1) * count;
    const valOff = size <= 4 ? e + 8 : u32(t, e + 8, le);
    entries.set(tag, { type, count, off: valOff });
  }
  const nx = off + 2 + n * 12;
  return { entries, next: nx + 4 <= t.length ? u32(t, nx, le) : 0 };
}
function value(t, ent, le) {
  if (!ent) return undefined;
  const { type, count, off } = ent;
  if (type === 2) return ascii(t, off, count);
  if (type === 3) return u16(t, off, le);
  if (type === 4) return u32(t, off, le);
  if (type === 5) {
    const out = [];
    for (let i = 0; i < count; i++) { const d = u32(t, off + i * 8 + 4, le); out.push(d ? u32(t, off + i * 8, le) / d : 0); }
    return out;
  }
  if (type === 1 || type === 7) return t.subarray(off, off + count);
  return undefined;
}

// Parse a TIFF/EXIF block (starting at "II*\0" or "MM\0*").
export function parseTiff(t) {
  const info = {};
  if (t.length < 8) return info;
  const le = t[0] === 0x49 && t[1] === 0x49;
  if (!le && !(t[0] === 0x4d && t[1] === 0x4d)) return info;
  const ifd0 = readIfd(t, u32(t, 4, le), le);
  for (const [tag, name] of Object.entries(TAGS)) {
    const v = value(t, ifd0.entries.get(+tag), le);
    if (v !== undefined && v !== '') info[name] = v;
  }
  const exifPtr = ifd0.entries.get(0x8769);
  if (exifPtr) {
    const ex = readIfd(t, value(t, exifPtr, le), le);
    for (const [tag, name] of Object.entries(EXIF_TAGS)) {
      const v = value(t, ex.entries.get(+tag), le);
      if (v !== undefined && v !== '') info[name] = v;
    }
  }
  const gpsPtr = ifd0.entries.get(0x8825);
  if (gpsPtr) {
    info.gpsPartial = true; // there is a place block, even if it can't be read
    const g = readIfd(t, value(t, gpsPtr, le), le);
    const lat = value(t, g.entries.get(2), le), lon = value(t, g.entries.get(4), le);
    const latRef = value(t, g.entries.get(1), le), lonRef = value(t, g.entries.get(3), le);
    if (Array.isArray(lat) && Array.isArray(lon) && lat.length === 3 && lon.length === 3) {
      let la = lat[0] + lat[1] / 60 + lat[2] / 3600, lo = lon[0] + lon[1] / 60 + lon[2] / 3600;
      if (latRef === 'S') la = -la;
      if (lonRef === 'W') lo = -lo;
      if (Number.isFinite(la) && Number.isFinite(lo) && (la || lo)) {
        info.gps = { lat: Math.round(la * 1e6) / 1e6, lon: Math.round(lo * 1e6) / 1e6 };
        delete info.gpsPartial;
      }
    }
  }
  return info;
}

// Is this a moving picture? Counts whole frames only, so a one-frame file, an empty frame or a cut-off one does not count.
export function isMoving(b, chunks) {
  const format = detectFormat(b);
  if (format === 'png') {
    let note = false, open = false, frames = 0;
    for (const c of chunks ?? pngChunks(b)) {
      if (c.end > b.length) break;
      if (c.type === 'acTL') note = c.len === 8 && u32(b, c.dataStart, false) > 1;
      else if (c.type === 'fcTL') open = c.len === 26;
      else if (open && ((c.type === 'IDAT' && c.len) || (c.type === 'fdAT' && c.len > 4))) { frames++; open = false; }
    }
    return note && frames > 1;
  }
  if (format === 'webp') {
    const stop = Math.min(b.length, 8 + u32(b, 4, true));
    let frames = 0;
    for (let o = 12; o + 8 <= stop;) {
      const len = u32(b, o + 4, true), end = o + 8 + len;
      // A frame is 16 bytes of size and timing, then a picture block of its own.
      if (startsWith(b, o, 'ANMF') && len > 24 && end <= stop && ++frames > 1) return true;
      o = end + (len % 2);
    }
    return false;
  }
  if (!startsWith(b, 0, 'GIF8') || b.length < 13) return false;
  const table = (flags) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0);
  // Where a run of data parts ends, or 0 when it is empty or cut off.
  const partsEnd = (o) => { const from = o; while (o < b.length && b[o]) o += b[o] + 1; return o < b.length && o > from ? o + 1 : 0; };
  let frames = 0;
  for (let o = 13 + table(b[10]); o + 1 < b.length;) {
    if (b[o] === 0x21) { o = partsEnd(o + 2) || (b[o + 2] === 0 ? o + 3 : 0); if (!o) return false; } else if (b[o] === 0x2c && o + 10 < b.length) {
      o = partsEnd(o + 11 + table(b[o + 9]));
      if (!o) return false;
      if (++frames > 1) return true;
    } else return false;
  }
  return false;
}

export function detectFormat(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  if (b.length > 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'webp';
  if (b.length > 12 && ascii(b, 4, 4) === 'ftyp') return 'heic';
  return 'other';
}

const startsWith = (b, o, s) => { for (let i = 0; i < s.length; i++) if (b[o + i] !== s.charCodeAt(i)) return false; return true; };

// Walk JPEG segments. Returns [{marker, start, end, dataStart}], and where the image data ends.
export function jpegSegments(b) {
  const segs = [];
  let o = 2;
  while (o + 2 <= b.length) {
    if (b[o] !== 0xff) return { segs, end: o, ok: false };
    let m = b[o + 1];
    if (m === 0xff) { o++; continue; }
    if (m === 0xd9) { segs.push({ marker: m, start: o, end: o + 2 }); return { segs, end: o + 2, ok: true }; }
    if (m >= 0xd0 && m <= 0xd7) { o += 2; continue; }
    if (o + 4 > b.length) break;
    const len = u16(b, o + 2, false);
    const seg = { marker: m, start: o, dataStart: o + 4, end: o + 2 + len };
    if (m === 0xda) {
      // Scan entropy-coded data to the next real marker.
      let p = seg.end;
      while (p + 1 < b.length) {
        if (b[p] === 0xff && b[p + 1] !== 0x00 && !(b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7) && b[p + 1] !== 0xff) break;
        p++;
      }
      seg.end = p;
      segs.push(seg);
      o = p;
      continue;
    }
    segs.push(seg);
    o = seg.end;
  }
  return { segs, end: b.length, ok: false };
}

// Adobe's note on how the colors are stored (0, 1 or 2), or null. Without it some photos change color.
function adobeColor(b, s) {
  if (s.marker !== 0xee || s.end - s.dataStart < 12 || !startsWith(b, s.dataStart, 'Adobe')) return null;
  const color = b[s.dataStart + 11];
  return color <= 2 ? color : null;
}

const DRAWS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcc, 0xcd, 0xce, 0xcf, 0xd9, 0xda, 0xdb, 0xdd]);

function jpegSegName(b, s) {
  const m = s.marker;
  if (m === 0xe1 && startsWith(b, s.dataStart, 'Exif\0')) return 'exif';
  if (m === 0xe1 && startsWith(b, s.dataStart, 'http://ns.adobe.com/xap/')) return 'xmp';
  if (m === 0xe1) return 'xmp-extra';
  if (m === 0xe2 && startsWith(b, s.dataStart, 'ICC_PROFILE\0')) return 'icc';
  if (m === 0xe2 && startsWith(b, s.dataStart, 'MPF\0')) return 'mpf';
  if (m === 0xee && s.end - s.dataStart === 12 && adobeColor(b, s) !== null) return 'adobe';
  if (m === 0xed) return 'iptc';
  if (m === 0xfe) return 'comment';
  // Only the bare JFIF header stays: it can also carry a small copy of the picture.
  if (m === 0xe0) {
    const bare = s.end - s.dataStart === 14 && startsWith(b, s.dataStart, 'JFIF\0') && !b[s.dataStart + 12] && !b[s.dataStart + 13];
    return bare ? 'jfif' : 'app0';
  }
  if (m >= 0xe2 && m <= 0xef) return 'app' + (m - 0xe0);
  // Only the parts that draw the picture have no name here. Everything else could carry text.
  return DRAWS.has(m) ? null : 'reserved';
}

// What hidden details does this file carry?
export function readMeta(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const format = detectFormat(b);
  const meta = { format, blocks: [], extraAfterEnd: 0 };
  const chunks = format === 'png' ? pngChunks(b) : undefined;
  if (isMoving(b, chunks)) meta.moving = true;
  if (format === 'jpeg') {
    const { segs, end, ok } = jpegSegments(b);
    meta.damaged = !ok;
    for (const s of segs) {
      const name = jpegSegName(b, s);
      if (name && name !== 'jfif' && name !== 'adobe') meta.blocks.push(name);
      if (name === 'exif') Object.assign(meta, parseTiff(b.subarray(s.dataStart + 6, s.end)));
      if (name === 'xmp' && /GPS(Latitude|Longitude)/.test(new TextDecoder('latin1').decode(b.subarray(s.dataStart, s.end)).replace(/\0/g, ''))) meta.xmpGps = true;
    }
    meta.extraAfterEnd = Math.max(0, b.length - end);
  } else if (format === 'png') {
    let end = 0;
    for (const c of chunks) {
      if (!PNG_KEEP.has(c.type)) meta.blocks.push(c.type);
      else if (c.type === 'IEND') end = c.end;
      if (c.type === 'eXIf') Object.assign(meta, parseTiff(b.subarray(c.dataStart, c.dataStart + c.len)));
    }
    meta.damaged = !end || end > b.length;
    if (end) meta.extraAfterEnd = Math.max(0, b.length - end);
  }
  return meta;
}

export function pngChunks(b) {
  const out = [];
  let o = 8;
  while (o + 12 <= b.length) {
    const len = u32(b, o, false);
    const type = ascii(b, o + 4, 4);
    out.push({ type, start: o, dataStart: o + 8, len, end: o + 12 + len });
    o += 12 + len;
    if (type === 'IEND') break;
  }
  return out;
}

const JPEG_KEEP = new Set(['jfif', null]);
// The PNG blocks that draw the picture. Anything else is left out of the copy.
const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'cHRM', 'gAMA', 'sBIT', 'sRGB',
  'cICP', 'mDCV', 'cLLI', 'bKGD', 'hIST', 'pHYs', 'acTL', 'fcTL', 'fdAT']);

// A color profile is a small file of its own and can hold any text. The page redraws a photo that has one,
// which sets the colors without it.
export const hasProfile = (meta) => meta.blocks.some((name) => name === 'icc' || name === 'iCCP');

// Remove hidden details without re-compressing the picture.
// Returns {bytes, removed:[names]} or null if this file type can't be cleaned losslessly.
export function stripLossless(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const format = detectFormat(b);
  if (format === 'jpeg') {
    const { segs, ok } = jpegSegments(b);
    if (!ok) return null;
    const parts = [b.subarray(0, 2)];
    const removed = [];
    for (const s of segs) {
      const name = jpegSegName(b, s);
      const color = adobeColor(b, s);
      // Only the color number is carried over, in a fresh block with nothing else in it.
      if (color !== null) parts.push(Uint8Array.of(0xff, 0xee, 0, 14, 0x41, 0x64, 0x6f, 0x62, 0x65, 0, 100, 0, 0, 0, 0, color));
      if (name === 'adobe') continue;
      if (JPEG_KEEP.has(name)) parts.push(b.subarray(s.start, s.end));
      else removed.push(name);
    }
    const last = segs[segs.length - 1];
    if (b.length > last.end) removed.push('extra-after-end');
    return { bytes: concat(parts), removed };
  }
  if (format === 'png') {
    const last = pngChunks(b).at(-1);
    if (last?.type !== 'IEND' || last.end > b.length) return null;
    const parts = [b.subarray(0, 8)];
    const removed = [];
    for (const c of pngChunks(b)) {
      if (!PNG_KEEP.has(c.type)) removed.push(c.type);
      else parts.push(b.subarray(c.start, c.end));
    }
    if (b.length > last.end) removed.push('extra-after-end');
    return { bytes: concat(parts), removed };
  }
  return null;
}

function concat(parts) {
  const n = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "2026:12:06 08:40:00" -> "Dec 6, 2026, 8:40 AM"
export function prettyDate(s) {
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})/.exec(String(s));
  if (!m || +m[2] < 1 || +m[2] > 12) return String(s);
  const h = +m[4], ap = h < 12 ? 'AM' : 'PM', h12 = h % 12 || 12;
  return `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}, ${h12}:${m[5]} ${ap}`;
}

// Plain-language list of what was found, for the page.
export function describe(meta) {
  const lines = [];
  if (!['jpeg', 'png'].includes(meta.format) || meta.damaged) {
    lines.push({ key: 'unread', serious: true, text: "This page can't read hidden details in this kind of file, so it may still say where it was taken. Post the saved copy, not this file." });
  }
  if (meta.gps) lines.push({ key: 'gps', serious: true, text: `The exact spot where it was taken (map position ${meta.gps.lat.toFixed(4)}, ${meta.gps.lon.toFixed(4)}).` });
  else if (meta.gpsPartial || meta.xmpGps) lines.push({ key: 'gps', serious: true, text: 'Location details (partly readable).' });
  const when = meta.dateTaken || meta.dateTime;
  if (when) lines.push({ key: 'date', text: `The date and time it was taken (${prettyDate(when)}).` });
  const cam = [meta.make, meta.model].filter(Boolean).join(' ');
  if (cam) lines.push({ key: 'camera', text: `The phone or camera that took it (${cam}).` });
  if (meta.ownerName || meta.artist || meta.copyright || meta.serialNumber) {
    lines.push({ key: 'owner', serious: true, text: 'A name or serial number tied to the owner.' });
  }
  if (meta.software) lines.push({ key: 'software', text: `The app that last edited it (${meta.software}).` });
  if (meta.extraAfterEnd > 0) lines.push({ key: 'extra', text: 'A second hidden image or extra data tucked after the picture.' });
  const other = meta.blocks.filter((x) => !['exif', 'icc', 'iCCP'].includes(x));
  const unnamed = meta.blocks.includes('exif') && !lines.length; // a details block with nothing we can name
  if ((other.length || unnamed) && !lines.length) lines.push({ key: 'other', text: 'Other hidden notes saved inside the file.' });
  return lines;
}

// The result shown above that list.
export function foundResult(lines) {
  if (!Array.isArray(lines) || lines.some((l) => l.key === 'unread')) return say('photo', 'unknown');
  if (!lines.length) return say('photo', 'none');
  return say('photo', lines.some((l) => l.key === 'gps') ? 'gps' : 'details');
}
