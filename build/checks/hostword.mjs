#!/usr/bin/env node
/**
 * G3 宿主词隔离：core/ 抵达唯一真源，不得出现任何具体宿主字面量。
 *
 * 原因：同一个技能要同时在多个平台上架。源稿里一旦写死宿主名，就要靠构建期文本替换去覆盖，
 * 而段落替换在源稿改字后会静默失效（这正是重构前 30+ 条 REPLACEMENTS 表的成因）。
 * 宿主差异一律用 {{host.name}} / {{connector.setup_steps}} 表达，由 profiles 注入。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');

const HOST_WORDS = [
  '豆包', 'Doubao', 'doubao',
  'WorkBuddy', 'workbuddy', 'Work Buddy',
  'Trae', 'trae',
  'CodeBuddy', 'codebuddy',
  'Cursor',
  'Claude Code', 'Claude',
  'com.doubao',
  'search_plugins', 'suggest_plugin_install', 'reconnect_plugin', 'list_installed_plugins',
  'ToolSearch', 'tool_search',
  '左下角插件管理',
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['.git', 'node_modules', 'dist'].includes(e.name)) continue;
      walk(full, out);
    } else out.push(full);
  }
  return out;
}

export function check() {
  const errors = [];
  const files = walk(path.join(ROOT, 'core'));
  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const lowerRel = rel.toLowerCase();
    // core/**/platform/<host>/ 是显式平台特化区，与 skill.json 的 platform_meta 同性质，路径允许带平台名
    const inPlatformZone = /[\\/]platform[\\/]/.test(rel);
    if (!inPlatformZone) {
      for (const w of HOST_WORDS) {
        if (lowerRel.includes(w.toLowerCase())) {
          errors.push(`${rel} 路径含宿主字面量「${w}」— 目录名也不得带平台名（平台特化文件请放 platform/<host>/ 下）`);
        }
      }
    }
    // 正文查字面量：只查 markdown
    if (!file.endsWith('.md')) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const w of HOST_WORDS) {
        if (line.includes(w)) {
          errors.push(`${rel}:${i + 1} 出现宿主字面量「${w}」— 改用 {{host.name}} / {{connector.setup_steps}}`);
        }
      }
    });
  }
  return { name: 'G3 宿主词隔离', ok: errors.length === 0, errors, info: `扫描 core/ 下 ${files.length} 个文件 / ${HOST_WORDS.length} 个宿主词` };
}

if (process.argv[1].endsWith('hostword.mjs')) {
  const r = check();
  console.log(`[${r.ok ? 'PASS' : 'FAIL'}] ${r.name} — ${r.info}`);
  for (const e of r.errors) console.log('  ✗ ' + e);
  if (!r.ok) process.exitCode = 1;
}
