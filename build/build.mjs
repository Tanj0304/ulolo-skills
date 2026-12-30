#!/usr/bin/env node
/**
 * 构建入口
 *
 *   node build/build.mjs --platform generic
 *   node build/build.mjs --platform all
 *
 * M0 范围：通用轨（generic）全量 + 其余平台仅做「技能文件渲染」，包结构装配留给 M1。
 *
 * 渲染做三件事：
 *   1) 构建期占位符 → profile 词典（只替换命名空间键 {{小写键.小写键}}，内容占位符原样保留）
 *   2) frontmatter 按 profile 的 keep / rename / drop / limits 重写
 *   3) 断言产物中不再有构建期占位符残留（残留即构建失败）
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadProfiles, BUILD_PLACEHOLDER } from './checks/placeholders.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

function parseArgs(argv) {
  const args = { platform: 'generic', only: '' };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--platform') args.platform = argv[++i];
    else if (argv[i] === '--only') args.only = argv[++i];
  }
  return args;
}

function parseFrontmatter(text) {
  if (!text.startsWith('---')) throw new Error('SKILL.md 缺少 frontmatter');
  const end = text.indexOf('\n---', 3);
  if (end === -1) throw new Error('frontmatter 未闭合');
  const raw = text.slice(3, end).replace(/^\r?\n/, '');
  const body = text.slice(text.indexOf('\n', end + 1) + 1);
  const data = {};
  const lists = {};
  let current = null;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (/^\s+-\s+/.test(line)) {
      if (!current) continue;
      (lists[current] ??= []).push(line.replace(/^\s+-\s+/, '').replace(/^["']|["']$/g, ''));
      continue;
    }
    const m = /^([A-Za-z0-9_.]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const [, k, v] = m;
    if (v.trim() === '') { current = k; lists[k] = []; continue; }
    current = null;
    data[k] = v.trim().replace(/^["']|["']$/g, '');
  }
  return { data, lists, body };
}

function setPath(obj, dotted, value) {
  const parts = dotted.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    cur[parts[i]] ??= {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function yamlValue(v) {
  if (typeof v === 'number') return String(v);
  const s = String(v);
  if (s === '') return '""';
  if (/^[A-Za-z0-9._@/ -]+$/.test(s) && !/[:#]/.test(s) && !/^\s|\s$/.test(s)) return s;
  return JSON.stringify(s);
}

function serializeFrontmatter(obj, lists) {
  const lines = ['---'];
  const walk = (o, indent = 0) => {
    const pad = '  '.repeat(indent);
    for (const [k, v] of Object.entries(o)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        lines.push(`${pad}${k}:`);
        walk(v, indent + 1);
        continue;
      }
      lines.push(`${pad}${k}: ${yamlValue(v)}`);
    }
  };
  walk(obj);
  for (const [k, arr] of Object.entries(lists)) {
    if (!arr || !arr.length) continue;
    lines.push(`${k}:`);
    for (const item of arr) lines.push(`  - ${JSON.stringify(item)}`);
  }
  lines.push('---');
  return lines.join('\n');
}

function renderBody(body, dictionary, file) {
  return body.replace(BUILD_PLACEHOLDER, (whole, key) => {
    if (!(key in dictionary)) {
      throw new Error(`${file} 用了未定义的构建期占位符 {{${key}}}，请在该平台 profile 的 dictionary 中补充`);
    }
    return dictionary[key];
  });
}

function buildSkill(profile, skillDir, skillId, outRoot) {
  const src = path.join(skillDir, 'SKILL.md');
  const { data, lists, body } = parseFrontmatter(fs.readFileSync(src, 'utf8'));
  const fmCfg = profile.frontmatter ?? {};
  const dictionary = profile.dictionary ?? {};

  // 1) frontmatter 重写
  const out = {};
  for (const k of ['name', ...(fmCfg.keep ?? [])]) {
    if (data[k] !== undefined) out[k] = data[k];
  }
  for (const [from, to] of Object.entries(fmCfg.rename ?? {})) {
    if (data[from] !== undefined) setPath(out, to, data[from]);
  }
  const dropped = new Set(fmCfg.drop ?? []);
  for (const k of Object.keys(out)) if (dropped.has(k)) delete out[k];

  // 2) 平台特化文案覆盖（来自 skill.json 的 platform_descriptions）
  const manifestPath = path.join(skillDir, 'skill.json');
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
  const ov = manifest.platform_descriptions?.[profile.platform];
  if (ov) {
    if (ov.description) out.description = ov.description;
    if (ov.display_name || ov.display_description) {
      out.metadata ??= {};
      if (ov.display_name) out.metadata.display_name = ov.display_name;
      if (ov.display_description) out.metadata.display_description = ov.display_description;
    }
  }

  // 3) 长度上限检查（超限直接失败，不做静默截断——截断会切掉触发词）
  for (const [k, max] of Object.entries(fmCfg.limits ?? {})) {
    const v = k.split('.').reduce((o, p) => (o ? o[p] : undefined), out);
    if (typeof v === 'string' && [...v].length > max) {
      throw new Error(
        `${skillId} 的字段 ${k} 长 ${[...v].length} 字符，超过 ${profile.platform} 平台上限 ${max}。` +
        ' 请在 skill.json 里提供该平台的短版描述，不要靠截断。',
      );
    }
  }
  for (const req of fmCfg.required ?? []) {
    const v = req.split('.').reduce((o, p) => (o ? o[p] : undefined), out);
    if (v === undefined || v === '') throw new Error(`${skillId} 缺少 ${profile.platform} 必需字段 ${req}`);
  }

  // 4) 正文渲染
  const renderedBody = renderBody(body, dictionary, src);

  // 5) 残留断言
  const residual = [...renderedBody.matchAll(BUILD_PLACEHOLDER)].map((m) => m[0]);
  if (residual.length) throw new Error(`${skillId} 渲染后仍有占位符残留：${[...new Set(residual)].join(', ')}`);

  // 6) 写出
  const destDir = path.join(outRoot, 'skills', skillId);
  fs.mkdirSync(destDir, { recursive: true });
  const fmOut = serializeFrontmatter(out, {
    ...(fmCfg.keep ?? []).includes('examples_zh') && lists.examples_zh ? { examples_zh: lists.examples_zh } : {},
    ...(fmCfg.keep ?? []).includes('examples_en') && lists.examples_en ? { examples_en: lists.examples_en } : {},
  });
  fs.writeFileSync(path.join(destDir, 'SKILL.md'), `${fmOut}\n${renderedBody}`, 'utf8');

  // 7) 附带文件
  for (const extra of ['skill.json']) {
    const p = path.join(skillDir, extra);
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(destDir, extra));
  }
  const refSrc = path.join(skillDir, 'references');
  if (fs.existsSync(refSrc)) {
    fs.cpSync(refSrc, path.join(destDir, 'references'), { recursive: true });
  }
  return destDir;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const profiles = loadProfiles();
  const targets = args.platform === 'all' ? Object.keys(profiles) : [args.platform];
  const skillsDir = path.join(ROOT, 'core', 'skills');
  let ids = fs.readdirSync(skillsDir).filter((d) => fs.statSync(path.join(skillsDir, d)).isDirectory());
  if (args.only) ids = ids.filter((d) => d === args.only);

  let failures = 0;
  for (const platform of targets) {
    const profile = profiles[platform];
    if (!profile) { console.log(`✗ 未知平台 ${platform}`); failures += 1; continue; }
    const outRoot = path.join(ROOT, profile.output ?? `dist/${platform}`);
    fs.rmSync(outRoot, { recursive: true, force: true });
    fs.mkdirSync(outRoot, { recursive: true });
    console.log(`\n== ${platform} → ${path.relative(ROOT, outRoot)} ==`);
    for (const id of ids) {
      try {
        buildSkill(profile, path.join(skillsDir, id), id, outRoot);
        console.log(`  ✓ ${id}`);
      } catch (e) {
        failures += 1;
        console.log(`  ✗ ${id}：${e.message}`);
      }
    }
    // 专家装配（bundled_skills 从 core/skills 复制，不保留副本）
    const expertDir = path.join(ROOT, 'core', 'experts', 'ulolo-outdoor-activity-expert');
    if (fs.existsSync(path.join(expertDir, 'expert.json'))) {
      const dest = path.join(outRoot, 'experts', 'ulolo-outdoor-activity-expert');
      fs.mkdirSync(dest, { recursive: true });
      fs.copyFileSync(path.join(expertDir, 'expert.json'), path.join(dest, 'expert.json'));
      fs.cpSync(path.join(expertDir, 'agents'), path.join(dest, 'agents'), { recursive: true });
      fs.cpSync(path.join(expertDir, 'avatars'), path.join(dest, 'avatars'), { recursive: true });
      const manifest = JSON.parse(fs.readFileSync(path.join(expertDir, 'expert.json'), 'utf8'));
      for (const s of manifest.bundled_skills ?? []) {
        const sSrc = path.join(outRoot, 'skills', s);
        const sDst = path.join(dest, 'skills', s);
        if (fs.existsSync(sSrc)) fs.cpSync(sSrc, sDst, { recursive: true });
        else console.log(`  ! 专家依赖的技能 ${s} 未产出，跳过装配`);
      }
      console.log(`  ✓ 专家 ulolo-outdoor-activity-expert（装配 ${(manifest.bundled_skills ?? []).length} 个技能）`);
    }
  }
  console.log(failures ? `\n构建失败 ${failures} 项` : '\n构建完成');
  process.exitCode = failures ? 1 : 0;
}

main();
