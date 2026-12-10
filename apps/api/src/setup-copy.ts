import { randomBytes } from 'node:crypto';
import { crc32, deflateRawSync } from 'node:zlib';

export interface TemplateFile {
  path: string;
  /** Base64 of the file bytes. */
  data: string;
}
export interface TemplateBundle {
  files: TemplateFile[];
}
export type TemplateSource = () => Promise<TemplateBundle | null>;

const TEXT = /\.(md|mjs|js|cjs|toml|yml|yaml|css)$/;

export const newCopyId = (): string => `KN-${randomBytes(5).toString('hex').toUpperCase()}`;

// Zero-width mark (U+2063 ... U+2063, bits as U+200B / U+200C): survives copy and paste.
const invisible = (s: string): string =>
  '\u2063' +
  [...Buffer.from(s)].map((b) => b.toString(2).padStart(8, '0').replace(/0/g, '\u200b').replace(/1/g, '\u200c')).join('') +
  '\u2063';

function visibleTail(path: string, line: string): string {
  if (/\.md$/.test(path)) return `\n<!-- ${line} -->\n`;
  if (/\.(mjs|js|cjs)$/.test(path)) return `\n// ${line}\n`;
  if (/\.(toml|yml|yaml)$/.test(path)) return `\n# ${line}\n`;
  if (/\.css$/.test(path)) return `\n/* ${line} */\n`;
  return '';
}

/** Same marking as the owner's gerar-copia.mjs: license header, invisible title mark, visible tail. */
export function personalize(
  files: TemplateFile[],
  { id, licensee, date }: { id: string; licensee: string; date: string },
): { path: string; data: Buffer }[] {
  const line = `knust-copia: ${id} | licenciado: ${licensee} | ${date}`;
  const out = files.map((f) => {
    const raw = Buffer.from(f.data, 'base64');
    if (!TEXT.test(f.path)) return { path: f.path, data: raw };
    let t = raw.toString('utf8');
    if (f.path.split('/').pop() === 'LICENCA.md') {
      t = t
        .replace(/^Licenciado para: .*$/m, () => `Licenciado para: ${licensee}`)
        .replace(/^ID da cópia: .*$/m, () => `ID da cópia: ${id}`)
        .replace(/^Emitida em: .*$/m, () => `Emitida em: ${date}`);
    }
    if (/\.md$/.test(f.path)) t = t.replace(/^(# .+)$/m, (h) => h + invisible(id));
    const tail = visibleTail(f.path, line);
    if (tail) t = t.replace(/\s*$/, '') + tail;
    return { path: f.path, data: Buffer.from(t, 'utf8') };
  });
  out.push({ path: '.copia.json', data: Buffer.from(JSON.stringify({ id, licenciado: licensee, emitida: date }, null, 2) + '\n') });
  return out;
}

/** Minimal ZIP writer (deflate, UTF-8 names); enough for a few hundred KB of text. */
export function buildZip(entries: { path: string; data: Buffer }[], now = new Date()): Buffer {
  const dosTime = (now.getUTCHours() << 11) | (now.getUTCMinutes() << 5) | (now.getUTCSeconds() >> 1);
  const dosDate = (Math.max(now.getUTCFullYear() - 1980, 0) << 9) | ((now.getUTCMonth() + 1) << 5) | now.getUTCDate();
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.path, 'utf8');
    const body = deflateRawSync(e.data);
    const crc = crc32(e.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(dosTime, 10);
    local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(e.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    local.copy(central, 8, 6, 30);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, body);
    centrals.push(central, name);
    offset += local.length + name.length + body.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}
