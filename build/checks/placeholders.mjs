#!/usr/bin/env node
/**
 * G2 占位符完整性检查
 *
 * 区分两类花括号：
 *   1) 构建期占位符：`{{小写键.小写键}}`（至少含一个点）。必须被某个 profile 的 dictionary 覆盖。
 *   2) 内容占位符：`{{中文}}`、`{{大驼峰}}`、`{{含空格的说明}}`。属于模板填空位，构建时原样保留。
 *
 * 为什么需要这条规则：技能正文里的活动帖模板、预算表含大量 `{{活动名称}}`、`{{Price}}` 这类
 * 填空位，若一律当构建期占位符要求覆盖，会全部误报。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');

export const BUILD_PLACEHOLDER = /\{\{([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+)\}\}/g;

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === '.git' || e.name === 'node_modules' || e.name === 'dist') continue;
      walk(full, exts, out);
    } else if (exts.some((x) => e.name.endsWith(x))) {
      out.push(full);
    }
  }
  return out;
}

export function loadProfiles() {
  const dir = path.join(ROOT, 'profiles');
  const profiles = {};
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const p = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    profiles[p.platform] = p;
  }
  return profiles;
}

export function check() {
  const profiles = loadProfiles();
  const allowed = new Set();
  for (const p of Object.values(profiles)) {
    for (const k of Object.keys(p.dictionary ?? {})) allowed.add(k);
  }

  const files = walk(path.join(ROOT, 'core'), ['.md', '.json']);
  const errors = [];
  const seen = new Map();

  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const m of line.matchAll(BUILD_PLACEHOLDER)) {
        const key = m[1];
        const rel = path.relative(ROOT, file);
        if (!seen.has(key)) seen.set(key, []);
        seen.get(key).push(`${rel}:${i + 1}`);
        if (!allowed.has(key)) {
          errors.push(`${rel}:${i + 1} 未定义的构建期占位符 {{${key}}}（检查 profiles/*.json 的 dictionary）`);
        }
      }
    });
  }

  return {
    name: 'G2 占位符完整性',
    ok: errors.length === 0,
    errors,
    info: `已定义构建期占位符 ${allowed.size} 个；源稿实际使用 ${seen.size} 个`,
    detail: Object.fromEntries([...seen.entries()].map(([k, v]) => [k, v.length])),
  };
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('placeholders.mjs')) {
  const r = check();
  console.log(`[${r.ok ? 'PASS' : 'FAIL'}] ${r.name} — ${r.info}`);
  for (const e of r.errors) console.log('  ✗ ' + e);
  if (!r.ok) process.exitCode = 1;
}
