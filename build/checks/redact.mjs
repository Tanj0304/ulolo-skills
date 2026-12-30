#!/usr/bin/env node
/**
 * G1 脱敏检查：公开仓不得出现生产域名、盘符、服务器路径、真实 Key、个人信息。
 *
 * 白名单说明：
 *   - www.youluo.live、mcp.youluo.live 是已公开的官网与服务入口，允许出现；
 *   - `ulolo.mzg.open.*`、`MZG_MCP_ENABLE_*` 是连接器的配置契约名，不含凭据，允许出现。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');

const RULES = [
  { id: 'admin-host', re: /api\.(admin|front)\.youluo\.live/g, tip: '管理端/业务端真实域名，改 {{api.host}} 或删除' },
  { id: 'admin-site', re: /(adminplat|adminmer|media\.admin|h5)\.youluo\.live/g, tip: '后台站点真实域名，删除' },
  { id: 'drive-letter', re: /\b[A-Za-z]:[\\/](?:Documents|Users|www|root|tmp|Program)/g, tip: '本地盘符路径，删除' },
  { id: 'server-path', re: /\/www\/(?:wwwroot|backup)\//g, tip: '服务器路径，删除' },
  { id: 'root-path', re: /\/root\/[A-Za-z0-9._-]+/g, tip: '服务器 root 路径，删除' },
  { id: 'api-key', re: /\bulk_[A-Za-z0-9]{8,}/g, tip: '真实 API Key，立即删除并轮换' },
  { id: 'sk-token', re: /\bsk-[A-Za-z0-9]{16,}/g, tip: '疑似令牌，删除' },
  { id: 'bearer', re: /Bearer\s+[A-Za-z0-9._-]{16,}/g, tip: 'Bearer 令牌，删除' },
  { id: 'mobile', re: /(?<!\d)1[3-9]\d{9}(?!\d)/g, tip: '手机号，脱敏' },
  { id: 'idcard', re: /(?<!\d)\d{17}[\dXx](?!\d)/g, tip: '身份证号，删除' },
  { id: 'db-user', re: /\bulolo_ro\b/g, tip: '数据库只读账号，删除' },
  { id: 'personal-email', re: /[A-Za-z0-9._%+-]+@(?:163|126|qq|gmail|outlook|hotmail|foxmail|sina|sohu)\.(?:com|cn)/g, tip: '个人邮箱，删除或改用项目邮箱' },
  { id: 'env-file', re: /(admin|ro-db)\.env/g, tip: 'env 文件引用，删除' },
  // 下面的样例用拼接构造，避免规则文件本身被自己的规则命中
  { id: 'brand-tenant', re: new RegExp('五' + '九' + '户外', 'g'), tip: '具体商户名，改 {{merchant.name}}' },
  { id: 'private-repo', re: new RegExp('ulolo' + '-clean|ulolo' + '-wt-|ulolo' + '-hotfix-', 'g'), tip: '私有仓/worktree 名，删除' },
];

const EXEMPT_FILES = new Set(['LICENSE', 'NOTICE']);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['.git', 'node_modules', 'dist', '.tmp'].includes(e.name)) continue;
      walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

export function check() {
  const errors = [];
  const files = walk(ROOT).filter((f) => !EXEMPT_FILES.has(path.basename(f)));
  const textExt = ['.md', '.json', '.mjs', '.js', '.yml', '.yaml', '.txt', '.html', '.svg'];
  for (const file of files) {
    if (!textExt.some((x) => file.endsWith(x))) continue;
    const rel = path.relative(ROOT, file);
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const rule of RULES) {
        rule.re.lastIndex = 0;
        const m = rule.re.exec(line);
        if (m) {
          errors.push(`${rel}:${i + 1} [${rule.id}] 命中「${m[0].slice(0, 40)}」— ${rule.tip}`);
        }
      }
    });
  }
  return { name: 'G1 脱敏', ok: errors.length === 0, errors, info: `扫描 ${files.length} 个文件 / ${RULES.length} 条规则` };
}

if (process.argv[1].endsWith('redact.mjs')) {
  const r = check();
  console.log(`[${r.ok ? 'PASS' : 'FAIL'}] ${r.name} — ${r.info}`);
  for (const e of r.errors) console.log('  ✗ ' + e);
  if (!r.ok) process.exitCode = 1;
}
