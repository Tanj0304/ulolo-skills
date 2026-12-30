#!/usr/bin/env node
/**
 * G4 frontmatter 与 skill.json 一致性检查（中性源 schema）
 *
 * 源稿采用「中性超集」frontmatter：各平台需要的字段都在，构建时按 profile 的
 * keep/rename/drop 映射成该平台格式。所以这里只校验中性 schema，不校验平台字段。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
const SEMVER = /^\d+\.\d+\.\d+$/;

function parseFrontmatter(text) {
  if (!text.startsWith('---')) return null;
  const end = text.indexOf('\n---', 3);
  if (end === -1) return null;
  const raw = text.slice(3, end).trim();
  const data = { lists: {} };
  let currentList = null;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (/^\s+-\s+/.test(line)) {
      const v = line.replace(/^\s+-\s+/, '').replace(/^["']|["']$/g, '');
      if (currentList) (data.lists[currentList] ??= []).push(v);
      continue;
    }
    const m = /^([A-Za-z0-9_.]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();
    if (val === '') { currentList = key; data.lists[key] = []; continue; }
    currentList = null;
    data[key] = val.replace(/^["']|["']$/g, '');
  }
  return data;
}

export function check() {
  const errors = [];
  const skillsDir = path.join(ROOT, 'core', 'skills');
  const ids = fs.readdirSync(skillsDir).filter((d) => fs.statSync(path.join(skillsDir, d)).isDirectory());
  let count = 0;

  for (const id of ids) {
    const dir = path.join(skillsDir, id);
    const skillFile = path.join(dir, 'SKILL.md');
    const jsonFile = path.join(dir, 'skill.json');
    if (!fs.existsSync(skillFile)) { errors.push(`core/skills/${id} 缺 SKILL.md`); continue; }
    if (!fs.existsSync(jsonFile)) { errors.push(`core/skills/${id} 缺 skill.json`); continue; }
    count += 1;

    const fm = parseFrontmatter(fs.readFileSync(skillFile, 'utf8'));
    if (!fm) { errors.push(`core/skills/${id}/SKILL.md frontmatter 缺失或未闭合`); continue; }

    if (fm.name !== id) errors.push(`core/skills/${id}/SKILL.md name=${fm.name} 与目录名不一致`);
    for (const k of ['description', 'version', 'author', 'license']) {
      if (!fm[k]) errors.push(`core/skills/${id}/SKILL.md 缺 ${k}`);
    }
    if (fm.version && !SEMVER.test(fm.version)) errors.push(`core/skills/${id} version=${fm.version} 不是 semver`);
    if (fm.license && fm.license !== 'Apache-2.0') errors.push(`core/skills/${id} license=${fm.license}，仓库统一 Apache-2.0`);

    let manifest = null;
    try { manifest = JSON.parse(fs.readFileSync(jsonFile, 'utf8')); }
    catch (e) { errors.push(`core/skills/${id}/skill.json 不是合法 JSON：${e.message}`); continue; }

    if (manifest.id !== id) errors.push(`core/skills/${id}/skill.json id=${manifest.id} 与目录名不一致`);
    if (manifest.version !== fm.version) errors.push(`core/skills/${id} skill.json version=${manifest.version} 与 SKILL.md=${fm.version} 不一致`);

    const ex = fm.lists['examples_zh'] ?? [];
    if (ex.length < 3) errors.push(`core/skills/${id} examples_zh 只有 ${ex.length} 条（商店每条目需 ≥3 条示例）`);

    if (manifest.requires?.connector) {
      if (!fm.requires_connector) errors.push(`core/skills/${id} skill.json 声明依赖连接器，但 SKILL.md frontmatter 缺 requires_connector`);
    }
  }

  return { name: 'G4 frontmatter 与 manifest', ok: errors.length === 0, errors, info: `校验 ${count} 个技能` };
}

if (process.argv[1].endsWith('frontmatter.mjs')) {
  const r = check();
  console.log(`[${r.ok ? 'PASS' : 'FAIL'}] ${r.name} — ${r.info}`);
  for (const e of r.errors) console.log('  ✗ ' + e);
  if (!r.ok) process.exitCode = 1;
}
