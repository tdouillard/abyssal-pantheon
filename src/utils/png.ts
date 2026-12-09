// Minimal PNG codec (8-bit RGBA, non-interlaced) for art tooling; uses Node zlib, so it is never imported by the game.
import { deflateSync, inflateSync } from 'node:zlib';

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8ClampedArray | Uint8Array;
}

/** The fixed 8-byte PNG file signature. */
const SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');
const CRC_INIT = Number.parseInt('ffffffff', 16);
const CHANNELS = 4;
const BIT_DEPTH = 8;
const COLOR_TYPE_RGB = 2;
const COLOR_TYPE_RGBA = 6;
const CHUNK_HEAD = 8;
const CHUNK_TAIL = 4;
const UINT32_BYTES = 4;
const IHDR_BYTES = 13;
const CRC_BITS = 8;
const CRC_POLY = 0xedb88320;
const TABLE_SIZE = 256;
const BYTE_MAX = 255;
const FILTER = { None: 0, Sub: 1, Up: 2, Average: 3, Paeth: 4 } as const;

const CRC_TABLE = Array.from({ length: TABLE_SIZE }, (_, n) => {
  let c = n;
  for (let k = 0; k < CRC_BITS; k++) c = c & 1 ? CRC_POLY ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Buffer): number {
  let c = CRC_INIT;
  for (const byte of data) c = (CRC_TABLE[(c ^ byte) & BYTE_MAX] ?? 0) ^ (c >>> CRC_BITS);
  return (c ^ CRC_INIT) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(body.length + CHUNK_HEAD);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, UINT32_BYTES);
  out.writeUInt32BE(crc32(body), body.length + UINT32_BYTES);
  return out;
}

/** Encodes RGBA pixels as a PNG (filter 0 on every row). */
export function encodePng(image: RgbaImage): Buffer {
  const { width, height, rgba } = image;
  const stride = width * CHANNELS;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = FILTER.None;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const head = Buffer.alloc(IHDR_BYTES);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, UINT32_BYTES);
  head[CHUNK_HEAD] = BIT_DEPTH;
  head[CHUNK_HEAD + 1] = COLOR_TYPE_RGBA;
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

function unfilterRow(kind: number, row: Uint8Array, prev: Uint8Array, bpp: number): void {
  for (let i = 0; i < row.length; i++) {
    const left = i >= bpp ? (row[i - bpp] ?? 0) : 0;
    const up = prev[i] ?? 0;
    const upLeft = i >= bpp ? (prev[i - bpp] ?? 0) : 0;
    const predict = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][kind] ?? 0;
    row[i] = ((row[i] ?? 0) + predict) & BYTE_MAX;
  }
}

/** Decodes an 8-bit RGB or RGBA non-interlaced PNG (what encodePng and browsers write). */
export function decodePng(data: Buffer): RgbaImage {
  let pos = SIGNATURE.length;
  let width = 0;
  let height = 0;
  let colorType: number = COLOR_TYPE_RGBA;
  const parts: Buffer[] = [];
  while (pos < data.length) {
    const length = data.readUInt32BE(pos);
    const type = data.toString('ascii', pos + UINT32_BYTES, pos + CHUNK_HEAD);
    const body = data.subarray(pos + CHUNK_HEAD, pos + CHUNK_HEAD + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(UINT32_BYTES);
      colorType = body[CHUNK_HEAD + 1] ?? 0;
    } else if (type === 'IDAT') parts.push(body);
    pos += CHUNK_HEAD + length + CHUNK_TAIL;
  }
  if (colorType !== COLOR_TYPE_RGBA && colorType !== COLOR_TYPE_RGB)
    throw new Error(`Unsupported PNG colour type ${colorType}`);
  const bpp = colorType === COLOR_TYPE_RGBA ? CHANNELS : CHANNELS - 1;
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * bpp;
  const out = new Uint8Array(width * height * CHANNELS);
  let prev: Uint8Array = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1);
    const row = new Uint8Array(raw.subarray(start + 1, start + 1 + stride));
    unfilterRow(raw[start] ?? 0, row, prev, bpp);
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < CHANNELS; c++)
        out[(y * width + x) * CHANNELS + c] = c < bpp ? (row[x * bpp + c] ?? 0) : BYTE_MAX;
    }
    prev = row;
  }
  return { width, height, rgba: out };
}
