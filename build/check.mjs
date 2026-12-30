#!/usr/bin/env node
/**
 * 静态门禁总入口（M0 可跑，M1 增加构建等价性与能力对账）
 *
 *   node build/check.mjs
 *
 * 退出码：0 全绿 / 1 有失败
 */
import { check as redact } from './checks/redact.mjs';
import { check as placeholders } from './checks/placeholders.mjs';
import { check as hostword } from './checks/hostword.mjs';
import { check as frontmatter } from './checks/frontmatter.mjs';
import { check as toolrefs } from './checks/toolrefs.mjs';

const gates = [redact, hostword, placeholders, frontmatter, toolrefs];

let failed = 0;
console.log('ulolo-skills 静态门禁\n' + '='.repeat(56));
for (const gate of gates) {
  let r;
  try {
    r = gate();
  } catch (e) {
    failed += 1;
    console.log(`[ERROR] ${gate.name} 执行异常：${e.message}`);
    continue;
  }
  const tag = r.ok ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${r.name} — ${r.info}`);
  for (const e of r.errors.slice(0, 40)) console.log('   ✗ ' + e);
  if (r.errors.length > 40) console.log(`   … 另有 ${r.errors.length - 40} 条`);
  if (!r.ok) failed += 1;
}
console.log('='.repeat(56));
console.log(failed === 0 ? `结果：全部通过（${gates.length} 项）` : `结果：${failed}/${gates.length} 项失败`);
process.exitCode = failed === 0 ? 0 : 1;
