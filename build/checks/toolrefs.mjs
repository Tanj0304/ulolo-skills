#!/usr/bin/env node
/**
 * G5 能力对账：技能声称能调的工具，必须是连接器真实注册的工具。
 *
 * 为什么单独成门禁：技能正文里写错一个工具名，用户读到时以为能做，真调用时 MCP 返回
 * 「未知工具」，而这类错误在纯文本审查里看不出来。M1 用一次性脚本对账时曾发现
 * 47/53 的偏差，事后必须固化成每次构建都跑的检查。
 *
 * 真值来源：connectors/ulolo-mzg/tools.md（由连接器源码 server.registerTool 生成）。
 *
 * 判据：
 *   - 严重：技能正文或 skill.json 里出现真值中不存在的工具 → 必然调用失败
 *   - 严重：正文用到的工具未在 skill.json.requires.tools 里声明 → 权限与读写级别不清
 *   - 提示：skill.json 声明的工具未在正文出现 → 不阻断，仅提示（可能只是备用能力）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
const TOOLS_MD = path.join(ROOT, 'connectors', 'ulolo-mzg', 'tools.md');
const SKILLS = path.join(ROOT, 'core', 'skills');
const NAME = /mzg_[a-z0-9_]+/g;
// 非工具词：mzg_open 是 API Key 的类型名（keyType=mzg_open），不是可调用工具。
// 9 个真实工具同名冲突已在 M1 核对过，这里只豁免这一个。
const NON_TOOLS = new Set(['mzg_open']);

function readTruth() {
  if (!fs.existsSync(TOOLS_MD)) throw new Error('缺少 connectors/ulolo-mzg/tools.md（G5 真值来源）');
  const text = fs.readFileSync(TOOLS_MD, 'utf8');
  const wrAt = text.indexOf('## 写');
  if (wrAt < 0) throw new Error('tools.md 缺少「## 写」分节，无法区分读写');
  // 只从表格行首列取工具名，避免把正文里出现的 mzg_open 之类当成工具
  const pick = (section) => new Set(
    Array.from(section.matchAll(/^\|\s*`(mzg_[a-z0-9_]+)`/gm), (m) => m[1]),
  );
  const ro = pick(text.slice(text.indexOf('## 只读'), wrAt));
  const wr = pick(text.slice(wrAt));
  const all = new Set([...ro, ...wr]);
  return { all, ro, wr };
}

export function check() {
  const errors = [];
  const warnings = [];
  const { all, ro, wr } = readTruth();

  const ids = fs.existsSync(SKILLS)
    ? fs.readdirSync(SKILLS).filter((d) => fs.statSync(path.join(SKILLS, d)).isDirectory())
    : [];

  let declaredTotal = 0;
  for (const id of ids) {
    const skillDir = path.join(SKILLS, id);
    const mdPath = path.join(skillDir, 'SKILL.md');
    const jsonPath = path.join(skillDir, 'skill.json');
    if (!fs.existsSync(mdPath) || !fs.existsSync(jsonPath)) continue;

    const usedInText = new Set(
      (fs.readFileSync(mdPath, 'utf8').match(NAME) ?? []).filter((t) => !NON_TOOLS.has(t)),
    );
    const manifest = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const declaredRead = manifest.requires?.tools?.read ?? [];
    const declaredWrite = manifest.requires?.tools?.write ?? [];
    const declared = new Set([...declaredRead, ...declaredWrite]);
    declaredTotal += declared.size;

    for (const t of usedInText) {
      if (!all.has(t)) errors.push(`${id}: 正文引用的 ${t} 在连接器真值中不存在`);
    }
    for (const t of declared) {
      if (!all.has(t)) errors.push(`${id}: skill.json 声明的 ${t} 在连接器真值中不存在`);
      if (declaredRead.includes(t) && wr.has(t) && !ro.has(t)) {
        errors.push(`${id}: ${t} 是写工具（服务端标写操作），却声明在 tools.read`);
      }
      if (declaredWrite.includes(t) && ro.has(t) && !wr.has(t)) {
        errors.push(`${id}: ${t} 是只读工具，却声明在 tools.write（会让执行侧误判需要写开关，也会把只读能力挡在门槛外）`);
      }
    }
    for (const t of usedInText) {
      if (all.has(t) && !declared.has(t)) errors.push(`${id}: 正文用到 ${t} 但 skill.json 未声明（读写级别不清）`);
    }
    for (const t of declared) {
      if (all.has(t) && !usedInText.has(t)) warnings.push(`${id}: 声明了 ${t} 但正文未提及（备用能力，可不处理）`);
    }
  }

  const info = `真值 ${all.size} 个工具（只读 ${ro.size} / 写 ${wr.size}）· 技能声明合计 ${declaredTotal} 条`;
  const detail = warnings.length ? `；提示 ${warnings.length} 条` : '';
  for (const w of warnings.slice(0, 10)) console.log('   · ' + w);
  return { name: 'G5 能力对账', ok: errors.length === 0, errors, info: info + detail };
}

if (process.argv[1].endsWith('toolrefs.mjs')) {
  const r = check();
  console.log(`[${r.ok ? 'PASS' : 'FAIL'}] ${r.name} — ${r.info}`);
  for (const e of r.errors) console.log('  ✗ ' + e);
  if (!r.ok) process.exitCode = 1;
}
