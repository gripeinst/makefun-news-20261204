import { copyFileSync, mkdirSync, openSync, readSync, closeSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIMIT = 1_048_576;
const MAX_EDGE = 1024;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const source = fileURLToPath(new URL('./entry.png', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

function firstBytes(path: string, count: number): Buffer {
  const fd = openSync(path, 'r');
  try {
    const buf = Buffer.alloc(count);
    const got = readSync(fd, buf, 0, count, 0);
    return buf.subarray(0, got);
  } finally {
    closeSync(fd);
  }
}

const stat = statSync(source);
const head = firstBytes(source, 24);
const isPng = head.length >= 24 && PNG.every((value, i) => head[i] === value) && head.toString('latin1', 12, 16) === 'IHDR';
if (!stat.isFile() || stat.size > LIMIT || !isPng) {
  throw new Error(`entry.png is not a PNG of at most ${LIMIT} bytes`);
}
const size = stat.size;
const width = head.readUInt32BE(16);
const height = head.readUInt32BE(20);
if (width < 1 || height < 1 || width > MAX_EDGE || height > MAX_EDGE) {
  throw new Error(`entry.png is ${width}x${height} pixels`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);
console.log(`copied ${width}x${height} entry.png (${size} bytes) to ${target}`);
