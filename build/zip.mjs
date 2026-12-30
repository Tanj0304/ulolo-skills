#!/usr/bin/env node
/**
 * 打包：把 dist/ 下已装配好的平台工程打成各平台可提交的 zip。
 *
 * 零依赖，内置最小 ZIP 写入器（仅支持 store/deflate + UTF-8 文件名，足够平台提交用）。
 *
 * 结构依据（来自现有 1.0.2 包实测，不要臆改）：
 * - Trae：zip 根即插件根，`package.json` 与 `.trae-plugin/plugin.json` 直接在根，无外层目录。
 * - WorkBuddy：每个 zip 顶层是一个与资产同名的目录（`outdoor-post-builder/…`），共 6 个 zip。
 *
 * 用法：
 *   node build/zip.mjs                    # 打 Trae + WorkBuddy
 *   node build/zip.mjs --platform trae
 *   node build/zip.mjs --platform workbuddy
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DIST = path.join(ROOT, 'dist');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function walkFiles(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(full, base, out);
    else if (e.isFile()) out.push({ full, rel: path.relative(base, full).replaceAll('\\', '/') });
  }
  return out;
}

function buildZip(entries) {
  const local = [];
  const central = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBytes = Buffer.from(name, 'utf8');
    const deflated = zlib.deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const body = useDeflate ? deflated : data;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(data);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBytes.length, 26);
    local.push(lh, nameBytes, body);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(body.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBytes.length, 28);
    ch.writeUInt32LE(offset, 42);
    central.push(ch, nameBytes);

    offset += lh.length + nameBytes.length + body.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, centralBuf, end]);
}

/** prefix 为空表示文件直接落在 zip 根（Trae 形态） */
function collect(dir, prefix) {
  if (!fs.existsSync(dir)) throw new Error(`目录不存在：${path.relative(ROOT, dir)}`);
  return walkFiles(dir)
    // skill.json 是仓内清单，平台不识别（旧包也不带它）
    .filter(({ rel }) => path.basename(rel) !== 'skill.json')
    .map(({ full, rel }) => ({
      name: prefix ? `${prefix}/${rel}` : rel,
      data: fs.readFileSync(full),
    }));
}

function emit(target, entries) {
  const zip = buildZip(entries);
  fs.writeFileSync(target, zip);
  console.log(`  ✓ ${path.relative(ROOT, target)}（${entries.length} 个文件，${(zip.length / 1024).toFixed(1)} KB）`);
}

function zipTrae() {
  const base = path.join(DIST, 'trae');
  if (!fs.existsSync(base)) throw new Error('dist/trae 不存在，先跑 build.mjs --platform trae');
  for (const e of fs.readdirSync(base, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('_')) continue;
    const dir = path.join(base, e.name);
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    // Trae 形态：zip 根即插件根，不加外层目录
    emit(path.join(base, `${pkg.name}-${pkg.version}.zip`), collect(dir, ''));
  }
}

function zipWorkbuddy() {
  const wb = JSON.parse(fs.readFileSync(path.join(ROOT, 'profiles', 'workbuddy.json'), 'utf8'));
  const base = path.join(DIST, 'workbuddy');
  const ep = wb.package.expertPackage;

  for (const e of fs.readdirSync(path.join(ROOT, 'core', 'skills'), { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    emit(path.join(base, `${e.name}.zip`), collect(path.join(base, 'skills', e.name), e.name));
  }

  const connDir = path.join(base, wb.package.connectorPackage.dir);
  emit(path.join(base, 'ulolo-mzg-connector.zip'), collect(connDir, path.basename(connDir)));

  const exp = JSON.parse(fs.readFileSync(path.join(ROOT, 'core', 'experts', 'ulolo-outdoor-activity-expert', 'expert.json'), 'utf8'));
  const expName = exp.platform_meta.workbuddy.dir_name;
  emit(path.join(base, `${expName}.zip`), collect(path.join(base, 'experts', expName), expName));
  if (!ep) throw new Error('profile 缺少 package.expertPackage');
}

const argv = process.argv.slice(2);
const pIdx = argv.indexOf('--platform');
const which = pIdx >= 0 ? argv[pIdx + 1] : 'all';

console.log('打包');
console.log('='.repeat(56));
if (which === 'all' || which === 'trae') {
  console.log('== Trae ==');
  zipTrae();
}
if (which === 'all' || which === 'workbuddy') {
  console.log('== WorkBuddy ==');
  zipWorkbuddy();
}
console.log('打包完成');
