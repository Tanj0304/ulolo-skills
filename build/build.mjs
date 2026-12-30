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

function renderSkill(profile, skillDir, skillId, destDir, { withManifest = true } = {}) {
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

  // 2) 平台特化文案覆盖（来自 skill.json 的 platform_meta.<platform>）
  const manifestPath = path.join(skillDir, 'skill.json');
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
  const ov = manifest.platform_meta?.[profile.platform];
  if (ov) {
    if (ov.description) out.description = ov.description;
    if (ov.display_name || ov.display_description) {
      out.metadata ??= {};
      const dn = typeof ov.display_name === 'object' ? ov.display_name.zh : ov.display_name;
      const dd = typeof ov.display_description === 'object' ? ov.display_description.zh : ov.display_description;
      if (dn) out.metadata.display_name = dn;
      if (dd) out.metadata.display_description = dd;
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
  fs.mkdirSync(destDir, { recursive: true });
  const fmOut = serializeFrontmatter(out, {
    ...(fmCfg.keep ?? []).includes('examples_zh') && lists.examples_zh ? { examples_zh: lists.examples_zh } : {},
    ...(fmCfg.keep ?? []).includes('examples_en') && lists.examples_en ? { examples_en: lists.examples_en } : {},
  });
  fs.writeFileSync(path.join(destDir, 'SKILL.md'), `${fmOut}\n${renderedBody}`, 'utf8');

  // 7) 附带文件（skill.json 是仓内清单，平台工程不识别它）
  if (withManifest) {
    const p = path.join(skillDir, 'skill.json');
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(destDir, 'skill.json'));
  }
  const refSrc = path.join(skillDir, 'references');
  if (fs.existsSync(refSrc)) {
    fs.cpSync(refSrc, path.join(destDir, 'references'), { recursive: true });
  }
  return destDir;
}

const PLUGIN_SCHEMA = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';

function writeJSON(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(obj, null, 2)}\n`, 'utf8');
}

function writeManifest(profile, pkgDir, { name, version, meta, extra }) {
  // 平台允许单语：只输出真实存在的语言键，不留空串
  const i18n = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v && String(v).trim()));
  const ext = {
    displayName: i18n(meta.display_name),
    displayDescription: i18n(meta.display_description),
    icon: `./${profile.package.icon}`,
    privacyPolicyUrl: meta.privacy_policy_url,
    isMinorIncluded: meta.is_minor_included,
    ...(extra ?? {}),
  };
  writeJSON(path.join(pkgDir, profile.package.manifest), {
    $schema: PLUGIN_SCHEMA,
    name,
    description: meta.description,
    extensions: { 'com.doubao': ext },
    version,
    id: meta.resource_id,
  });
}

/** 单实体平台工程：一个技能一个可上传目录 */
function buildPerEntityPackage(profile, outRoot, skillId, skillDir) {
  const manifest = JSON.parse(fs.readFileSync(path.join(skillDir, 'skill.json'), 'utf8'));
  const meta = manifest.platform_meta?.[profile.platform];
  if (!meta) throw new Error(`${skillId} 缺少 platform_meta.${profile.platform}，无法装配平台工程`);
  const pkgDir = path.join(outRoot, skillId);
  writeManifest(profile, pkgDir, { name: skillId, version: manifest.version, meta });
  writeJSON(path.join(pkgDir, 'project.json'), {
    publicationType: 'PUBLIC',
    resourceType: profile.package.kind,
    resourceId: meta.resource_id,
  });
  const iconSrc = path.join(skillDir, 'assets', 'icon.png');
  if (!fs.existsSync(iconSrc)) {
    const spec = profile.package.iconSpec ?? {};
    throw new Error(`${skillId} 缺少 assets/icon.png（平台要求 ${spec.width}x${spec.height} ${spec.format}）`);
  }
  const iconDst = path.join(pkgDir, profile.package.icon);
  fs.mkdirSync(path.dirname(iconDst), { recursive: true });
  fs.copyFileSync(iconSrc, iconDst);
  return pkgDir;
}

/** 连接器工程：内置 mcp 声明与授权定义；技能正文取自本次渲染结果，不再维护第二份副本 */
function buildConnectorPackage(profile, outRoot) {
  const connDir = path.join(ROOT, 'connectors', 'ulolo-mzg');
  const conn = JSON.parse(fs.readFileSync(path.join(connDir, 'connector.json'), 'utf8'));
  const meta = conn.platform_meta?.[profile.platform];
  if (!meta) throw new Error(`连接器缺少 platform_meta.${profile.platform}`);
  const pkg = profile.package.connector;
  const pkgDir = path.join(outRoot, conn.id);

  writeManifest(profile, pkgDir, {
    name: conn.id,
    version: conn.version,
    meta,
    extra: meta.mcp_servers ? { mcpServers: meta.mcp_servers } : {},
  });
  writeJSON(path.join(pkgDir, 'project.json'), {
    publicationType: 'PUBLIC',
    resourceType: profile.package.kind,
    resourceId: meta.resource_id,
  });
  writeJSON(path.join(pkgDir, pkg.mcpJson), {
    mcpServers: { [conn.server_key]: { type: conn.transport, url: conn.url } },
  });
  writeJSON(path.join(pkgDir, pkg.authDir, `${conn.server_key}.json`), {
    credentials: [{
      id: conn.credential.field,
      label: conn.credential.label,
      description: conn.credential.description,
      secret: conn.credential.secret,
      required: conn.credential.required,
      source: 2,
    }],
    injections: [{
      target: 'header',
      name: conn.credential.header,
      value: '${' + conn.credential.field + '}',
    }],
  });

  const iconSrc = path.join(connDir, 'assets', 'icon.png');
  if (!fs.existsSync(iconSrc)) throw new Error('连接器缺少 assets/icon.png');
  const iconDst = path.join(pkgDir, profile.package.icon);
  fs.mkdirSync(path.dirname(iconDst), { recursive: true });
  fs.copyFileSync(iconSrc, iconDst);

  for (const sid of conn.bundled_skills ?? []) {
    const src = path.join(outRoot, sid, profile.package.skillsDir, sid);
    if (!fs.existsSync(src)) throw new Error(`连接器依赖的技能 ${sid} 未产出，装配中止`);
    fs.cpSync(src, path.join(pkgDir, profile.package.skillsDir, sid), { recursive: true });
  }
  return pkgDir;
}

/** 单包形态（如 TRAE 插件）：一个工程包含多个技能 */
function buildBundlePackages(profile, outRoot, skillsBase) {
  const bundlesDir = path.join(ROOT, 'core', 'bundles');
  if (!fs.existsSync(bundlesDir)) return [];
  const conn = JSON.parse(fs.readFileSync(path.join(ROOT, 'connectors', 'ulolo-mzg', 'connector.json'), 'utf8'));
  const made = [];
  for (const bid of fs.readdirSync(bundlesDir)) {
    const dir = path.join(bundlesDir, bid);
    if (!fs.statSync(dir).isDirectory()) continue;
    const b = JSON.parse(fs.readFileSync(path.join(dir, 'bundle.json'), 'utf8'));
    const pkgDir = path.join(outRoot, b.id);
    // 无连接器的包（纯方法论技能）不该带 mcp 声明，否则宿主会去连一个不存在的服务
    const hasConn = Boolean(b.connector);

    writeJSON(path.join(pkgDir, profile.package.manifest), {
      name: b.id,
      version: b.version,
      description: b.description,
      i18n: b.i18n,
      author: b.author,
      homepage: b.homepage,
      license: b.license,
      keywords: b.keywords,
      skills: './skills/',
      ...(hasConn ? { mcp: './.mcp.json' } : {}),
      interface: b.interface,
    });

    writeJSON(path.join(pkgDir, profile.package.packageJson), {
      name: b.id,
      version: b.version,
      private: true,
      description: `${b.interface?.shortDescription ?? b.id}（TRAE 插件包）`,
    });

    if (hasConn) {
      writeJSON(path.join(pkgDir, profile.package.mcp), {
        inputs: [{
          id: 'MZG_API_KEY',
          type: 'promptString',
          description: '优啰（媒掌柜）商户级 API Key，需含 merchant:mzg:open 权限；在商户端「设置 → API Key」获取',
          password: true,
        }],
        mcpServers: {
          [conn.server_key]: {
            type: 'streamableHttp',
            url: conn.url,
            headers: { [conn.credential.header]: '${input:MZG_API_KEY}' },
            timeout: 30000,
          },
        },
      });
    }

    const iconSrc = path.join(dir, 'assets', 'app-icon.svg');
    if (!fs.existsSync(iconSrc)) throw new Error(`${b.id} 缺少 assets/app-icon.svg`);
    const iconDst = path.join(pkgDir, profile.package.icon);
    fs.mkdirSync(path.dirname(iconDst), { recursive: true });
    fs.copyFileSync(iconSrc, iconDst);

    for (const sid of b.skills ?? []) {
      const src = path.join(skillsBase, sid);
      if (!fs.existsSync(src)) throw new Error(`包 ${b.id} 依赖的技能 ${sid} 未产出`);
      fs.cpSync(src, path.join(pkgDir, profile.package.skillsDir, sid), { recursive: true });
    }
    made.push(b.id);
  }
  return made;
}

/** 专家：平台工程（per-entity）或中性目录（其余平台） */
function buildExpert(profile, outRoot, perEntity, skillsBase) {
  const expertId = 'ulolo-outdoor-activity-expert';
  const expertDir = path.join(ROOT, 'core', 'experts', expertId);
  const manifestPath = path.join(expertDir, 'expert.json');
  if (!fs.existsSync(manifestPath)) return null;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const copyReferences = (skillDir) => {
    for (const r of manifest.references ?? []) {
      const dst = path.join(skillDir, 'references');
      fs.mkdirSync(dst, { recursive: true });
      if (r.from) {
        const src = path.join(ROOT, 'core', r.from);
        if (!fs.existsSync(src)) throw new Error(`专家 references 来源不存在：core/${r.from}`);
        fs.copyFileSync(src, path.join(dst, r.to ?? path.basename(r.from)));
      } else if (r.file) {
        const src = path.join(expertDir, r.file);
        if (!fs.existsSync(src)) throw new Error(`专家 references 文件不存在：${r.file}`);
        fs.copyFileSync(src, path.join(dst, path.basename(r.file)));
      }
    }
  };

  if (perEntity) {
    const meta = manifest.platform_meta?.[profile.platform];
    if (!meta) throw new Error(`专家缺少 platform_meta.${profile.platform}`);
    const pkgDir = path.join(outRoot, expertId);
    writeManifest(profile, pkgDir, { name: expertId, version: manifest.version, meta });
    writeJSON(path.join(pkgDir, 'project.json'), {
      publicationType: 'PUBLIC',
      resourceType: profile.package.kind,
      resourceId: meta.resource_id,
    });
    const iconSrc = path.join(expertDir, manifest.avatar);
    if (!fs.existsSync(iconSrc)) throw new Error(`专家缺少图标 ${manifest.avatar}`);
    const iconDst = path.join(pkgDir, profile.package.icon);
    fs.mkdirSync(path.dirname(iconDst), { recursive: true });
    fs.copyFileSync(iconSrc, iconDst);

    const skillDir = path.join(pkgDir, profile.package.skillsDir, expertId);
    fs.mkdirSync(skillDir, { recursive: true });
    const platformFile = manifest.platform_files?.[profile.platform];
    const skillSrc = platformFile ? path.join(expertDir, platformFile) : path.join(expertDir, manifest.persona);
    if (!fs.existsSync(skillSrc)) throw new Error(`专家技能正文不存在：${skillSrc}`);
    fs.copyFileSync(skillSrc, path.join(skillDir, 'SKILL.md'));
    copyReferences(skillDir);
    return pkgDir;
  }

  const dirName = manifest.platform_meta?.[profile.platform]?.dir_name ?? expertId;
  const dest = path.join(outRoot, 'experts', dirName);
  fs.mkdirSync(dest, { recursive: true });
  fs.copyFileSync(manifestPath, path.join(dest, 'expert.json'));
  fs.cpSync(path.join(expertDir, 'agents'), path.join(dest, 'agents'), { recursive: true });
  fs.mkdirSync(path.join(dest, 'avatars'), { recursive: true });
  fs.copyFileSync(path.join(expertDir, manifest.avatar), path.join(dest, 'avatars', 'expert.png'));
  for (const s of manifest.bundled_skills ?? []) {
    const sSrc = path.join(skillsBase ?? path.join(outRoot, 'skills'), s);
    if (fs.existsSync(sSrc)) fs.cpSync(sSrc, path.join(dest, 'skills', s), { recursive: true });
    else console.log(`  ! 专家依赖的技能 ${s} 未产出，跳过装配`);
  }
  return dest;
}

/** WorkBuddy 提交材料：连接器目录 + 专家平台清单 */
function buildWorkbuddyExtras(profile, outRoot, skillsBase) {
  const pkg = profile.package ?? {};
  const conn = JSON.parse(fs.readFileSync(path.join(ROOT, 'connectors', 'ulolo-mzg', 'connector.json'), 'utf8'));
  const wb = conn.platform_meta?.[profile.platform];
  if (!wb) throw new Error('连接器缺少 platform_meta.workbuddy');

  const cp = pkg.connectorPackage;
  if (cp) {
    const dir = path.join(outRoot, cp.dir);
    writeJSON(path.join(dir, cp.meta), {
      name: wb.name,
      name_zh: wb.name_zh,
      name_en: wb.name_en,
      description: wb.description,
      description_zh: wb.description_zh,
      description_en: wb.description_en,
      source: conn.id,
      type: wb.type,
      auth_mode: wb.auth_mode,
      minWorkbuddyVersion: wb.min_workbuddy_version,
      version: conn.version,
      examples_zh: wb.examples_zh,
      examples_en: wb.examples_en,
    });
    writeJSON(path.join(dir, cp.mcp), {
      mcpServers: {
        [conn.server_key]: {
          type: 'streamableHttp',
          url: conn.url,
          headers: { [conn.credential.header]: '${MZG_API_KEY}' },
          timeout: 30000,
        },
      },
    });
    writeJSON(path.join(dir, cp.tokenSchema), {
      title: '配置媒掌柜 API Key',
      description: conn.credential.description,
      fields: [{
        key: 'MZG_API_KEY',
        label: conn.credential.label,
        placeholder: '请输入商户级 API Key',
        type: 'password',
        required: true,
        description: `凭证仅保存在本机，连接时写入请求头 ${conn.credential.header}，仅能操作该 Key 所属店铺的数据。`,
      }],
    });
    const brandIcon = path.join(ROOT, pkg.brandIcon);
    if (!fs.existsSync(brandIcon)) throw new Error(`品牌图标不存在：${pkg.brandIcon}`);
    fs.copyFileSync(brandIcon, path.join(dir, cp.icon));
    fs.writeFileSync(path.join(dir, cp.readme), `# ${wb.name_zh}（${wb.name_en}）

连接优啰户外的媒掌柜发布服务，服务版本 ${conn.version}。

- 服务地址：\`${conn.url}\`（streamableHttp）
- 鉴权：\`${conn.credential.header}\`，填商户级 API Key（类型 mzg_open，权限含 merchant:mzg:open）
- 工具清单：${(conn.bundled_skills ?? []).length} 个内置技能 + 完整工具表见官方仓 \`connectors/ulolo-mzg/tools.md\`

凭证只保存在本机，不随连接器分发。
`, 'utf8');
    for (const sid of conn.bundled_skills ?? []) {
      const src = path.join(skillsBase, sid);
      if (!fs.existsSync(src)) throw new Error(`连接器依赖的技能 ${sid} 未产出`);
      fs.cpSync(src, path.join(dir, cp.skillsDir, sid), { recursive: true });
    }
  }

  const ep = pkg.expertPackage;
  if (ep) {
    const expertDir = path.join(ROOT, 'core', 'experts', 'ulolo-outdoor-activity-expert');
    const exp = JSON.parse(fs.readFileSync(path.join(expertDir, 'expert.json'), 'utf8'));
    const em = exp.platform_meta?.[profile.platform];
    if (!em) throw new Error('专家缺少 platform_meta.workbuddy');
    const dir = path.join(outRoot, 'experts', em.dir_name);
    fs.mkdirSync(dir, { recursive: true });
    // WorkBuddy 的专家清单放在 .codebuddy-plugin/ 下，中性 expert.json 不随包提交
    fs.rmSync(path.join(dir, 'expert.json'), { force: true });
    // 平台特化说明页（旧包里有 README.md，是提交材料的一部分）
    const readme = path.join(expertDir, 'platform', profile.platform, 'README.md');
    if (fs.existsSync(readme)) fs.copyFileSync(readme, path.join(dir, 'README.md'));
    writeJSON(path.join(dir, em.manifest_dir, ep.manifest), {
      name: exp.id,
      version: exp.version,
      author: { name: 'ulolo', url: 'https://github.com/Tanj0304/ulolo-skills' },
      description: exp.description.en,
      agents: [`./${exp.persona}`],
      skills: (exp.bundled_skills ?? []).map((s) => `./skills/${s}`),
      expertType: em.expert_type,
      agentName: exp.id,
      displayName: exp.display_name,
      profession: exp.profession,
      displayDescription: exp.description,
      avatar: em.avatar,
      categoryId: em.category_id,
      defaultInitPrompt: exp.default_init_prompt,
      plugin: exp.id,
      tags: exp.tags,
      quickPrompts: exp.quick_prompts,
    });
    console.log('  ✓ WorkBuddy 连接器与专家清单');
  }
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
    const perEntity = profile.package?.scope === 'per-entity';
    const singleBundle = profile.package?.scope === 'single';
    const skillsBase = singleBundle ? path.join(outRoot, '_staging', 'skills') : path.join(outRoot, 'skills');
    for (const id of ids) {
      try {
        const skillDir = path.join(skillsDir, id);
        const dest = perEntity
          ? path.join(outRoot, id, profile.package.skillsDir, id)
          : path.join(skillsBase, id);
        renderSkill(profile, skillDir, id, dest, { withManifest: !perEntity && !singleBundle && profile.package?.kind !== 'skill-zip' });
        if (perEntity) buildPerEntityPackage(profile, outRoot, id, skillDir);
        console.log(`  ✓ ${id}`);
      } catch (e) {
        failures += 1;
        console.log(`  ✗ ${id}：${e.message}`);
      }
    }
    if (perEntity && profile.package?.connector) {
      try {
        buildConnectorPackage(profile, outRoot);
        console.log('  ✓ 连接器 ulolo-mzg-connector');
      } catch (e) {
        failures += 1;
        console.log(`  ✗ 连接器：${e.message}`);
      }
    }
    // 单包形态（TRAE 等）：把声明的技能装进一个插件工程
    if (singleBundle) {
      try {
        const made = buildBundlePackages(profile, outRoot, skillsBase);
        for (const bid of made) console.log(`  ✓ 包 ${bid}`);
      } catch (e) {
        failures += 1;
        console.log(`  ✗ 包装配：${e.message}`);
      }
    }

    // 专家装配：豆包走 per-entity 平台工程；WorkBuddy 有 expertPackage 段才产中性目录。
    // Trae 的单包只含 bundle，generic 是纯技能目录 —— 两者都不该出现 experts/
    if (perEntity || profile.package?.expertPackage) {
      try {
        const expertOut = buildExpert(profile, outRoot, perEntity, skillsBase);
        if (expertOut) {
          const rel = path.relative(outRoot, expertOut);
          console.log(`  ✓ 专家 ulolo-outdoor-activity-expert（${perEntity ? '平台工程' : '中性目录'}：${rel}）`);
        }
      } catch (e) {
        failures += 1;
        console.log(`  ✗ 专家：${e.message}`);
      }
    }
    if (profile.package?.connectorPackage || profile.package?.expertPackage) {
      try {
        buildWorkbuddyExtras(profile, outRoot, skillsBase);
      } catch (e) {
        failures += 1;
        console.log(`  ✗ WorkBuddy 材料：${e.message}`);
      }
    }
    if (singleBundle) fs.rmSync(path.join(outRoot, '_staging'), { recursive: true, force: true });
  }
  console.log(failures ? `\n构建失败 ${failures} 项` : '\n构建完成');
  process.exitCode = failures ? 1 : 0;
}

main();
