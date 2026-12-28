// Just enough ZIP for this site: read ordinary archives, and write uncompressed ones.
const text = new TextDecoder(), bytes = new TextEncoder();
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(data) { let c = ~0; for (let i = 0; i < data.length; i++) c = TABLE[(c ^ data[i]) & 255] ^ (c >>> 8); return ~c >>> 0; }

const LIMIT = 64 * 1024 * 1024; // the most we unpack from one file, so a broken archive cannot fill the computer's memory

/** Lists an archive: a Map from path to a function that unpacks that file. */
export function readZip(data) {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let end = data.length - 22; const stop = Math.max(0, end - 65535);
  while (end >= stop && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < stop || end < 0) throw new Error('This is not a ZIP file.');
  const files = new Map(); let at = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    if (at + 46 > data.length || v.getUint32(at, true) !== 0x02014b50) throw new Error('This ZIP file is damaged.');
    const flags = v.getUint16(at + 8, true), method = v.getUint16(at + 10, true), crc = v.getUint32(at + 16, true), packed = v.getUint32(at + 20, true), size = v.getUint32(at + 24, true);
    const nameLength = v.getUint16(at + 28, true), local = v.getUint32(at + 42, true), name = text.decode(data.subarray(at + 46, at + 46 + nameLength)).replaceAll('\\', '/');
    at += 46 + nameLength + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    if (name.endsWith('/')) continue;
    files.set(name, async () => {
      if (flags & 1) throw new Error(`${name} is locked with a password.`);
      if (size > LIMIT) throw new Error(`${name} is too large.`);
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true), body = data.subarray(start, start + packed);
      let out;
      if (method === 0) out = body.slice(); else if (method === 8) out = await inflate(body, size); else throw new Error(`${name} is packed in a way this page cannot read.`);
      if (out.length !== size || crc32(out) !== crc) throw new Error(`${name} is damaged.`);
      return out;
    });
  }
  return files;
}

async function inflate(body, size) {
  const out = new Uint8Array(size); let at = 0;
  const reader = new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; if (at + value.length > size) throw new Error('This ZIP file is damaged.'); out.set(value, at); at += value.length; }
  if (at !== size) throw new Error('This ZIP file is damaged.');
  return out;
}

/** Makes an archive from [{ path, data }]. Every file gets the "archive" mark, which old Wii Menus look for. */
export function makeZip(files, date = new Date()) {
  const time = date.getHours() << 11 | date.getMinutes() << 5 | date.getSeconds() >> 1, day = (date.getFullYear() - 1980) << 9 | (date.getMonth() + 1) << 5 | date.getDate();
  const parts = [], list = []; let at = 0, listed = 0;
  for (const { path, data } of files) {
    const name = bytes.encode(path), crc = crc32(data), common = new DataView(new ArrayBuffer(26));
    common.setUint16(0, 20, true); common.setUint16(2, 0x800, true); common.setUint16(6, time, true); common.setUint16(8, day, true);
    common.setUint32(10, crc, true); common.setUint32(14, data.length, true); common.setUint32(18, data.length, true); common.setUint16(22, name.length, true);
    const head = new Uint8Array(30), entry = new Uint8Array(46), e = new DataView(entry.buffer);
    new DataView(head.buffer).setUint32(0, 0x04034b50, true); head.set(new Uint8Array(common.buffer), 4);
    e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); entry.set(new Uint8Array(common.buffer), 6); e.setUint32(38, 0x20, true); e.setUint32(42, at, true);
    parts.push(head, name, data); list.push(entry, name); at += 30 + name.length + data.length; listed += 46 + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, listed, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...list, end.buffer], { type: 'application/zip' });
}
