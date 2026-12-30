# 贡献指南

## 一句话原则

**同一个技能要能同时在多个平台上架，所以源稿里只写「做什么」，不写「在哪个平台怎么做」。**

平台差异（在哪里填 Key、怎么装连接器、字段叫什么）全部由 `profiles/*.json` 注入。

---

## 新增一个技能（最小步骤）

```
core/skills/<skill-id>/
├── SKILL.md          正文 + 中性 frontmatter
├── skill.json        能力声明（依赖工具、读写分级、权限）
└── references/       可选：长模板、示例库
```

### 1. `SKILL.md` 的 frontmatter（中性超集）

```yaml
---
name: <skill-id>                      # 必须与目录名一致
display_name: 中文展示名
display_name_en: English Display Name
description: 触发词密集的一段话（决定技能何时被调起）
description_zh: 中文摘要
description_en: "English summary"
examples_zh:                          # 至少 3 条，商店条目要用
  - "用户会怎么说这句话"
examples_en:
  - "How a user would phrase it"
version: 2.0.0                        # semver，与 skill.json 一致
author: ulolo
license: Apache-2.0                   # 全仓统一，不接受其他值
requires_connector: ulolo-mzg         # 仅在依赖连接器时出现
---
```

`description` 写清「用户说什么话时用我」。触发词是唯一入口，写漏了就等于技能不存在。

### 2. `skill.json`

```json
{
  "id": "<skill-id>",
  "version": "2.0.0",
  "license": "Apache-2.0",
  "display_name": "中文展示名",
  "summary": "一句话职责",
  "requires": {
    "connector": { "id": "ulolo-mzg", "minVersion": "1.11.0" },
    "tools": { "read": ["mzg_ping"], "write": [] },
    "permissions": ["merchant:mzg:open"]
  },
  "entry": "SKILL.md",
  "references": []
}
```

不依赖连接器的技能：`connector` 置 `null`，`tools` 两个数组留空。
**声明的工具必须真实存在于连接器 `tools/list`**——门禁会按此对账。

---

## 两类花括号，别搞混

正文里会同时出现两种 `{{...}}`，构建期只处理其中一种：

| 类型 | 形态 | 例子 | 构建时 |
|---|---|---|---|
| **构建期占位符** | 全小写 + 至少一个点 | `{{connector.setup_steps}}`、`{{connector.credential_target}}`、`{{host.name}}` | 由 profile 词典替换；未定义即构建失败 |
| **内容占位符** | 中文、含空格、或大驼峰 | `{{活动名称}}`、`{{Price}}`、`{{集合时间 1}}` | 原样保留，是给填表人看的填空位 |

判定规则就是这条：**小写且带点＝构建期，其余＝内容。** 所以不要写 `{{my.var}}` 这种自造键，会被当成构建期占位符要求定义。

---

## 三条硬约束（CI 会拦）

1. **不得出现任何宿主字面量。** 不写平台名、不写平台专有工具名（如插件检索类工具）。宿主差异用 `{{host.name}}` 和 `{{connector.setup_steps}}`。
2. **不得出现生产域名、盘符、服务器路径、真实商户名、任何凭据。** 客户名用 `{{merchant.name}}`，域名用 `{{api.host}}`。
3. **不得编造事实。** 技能里写的能力必须在 `skill.json` 声明、并由连接器真实提供；没实现的能力写成「不承诺」并说明替代方案。

---

## 本地校验

```bash
node build/check.mjs
```

四项门禁：

| 门禁 | 检什么 |
|---|---|
| G1 脱敏 | 生产域名 / 盘符 / 服务器路径 / Key / 手机号 / 证件号 / 真实商户名 |
| G2 占位符完整性 | 构建期占位符必须被 profile 覆盖 |
| G3 宿主词隔离 | `core/` 下不得出现平台名与平台专有工具名 |
| G4 frontmatter 与 manifest | 字段齐全、版本一致、示例 ≥3 条 |

全绿再提 PR。门禁失败信息会直接给到文件:行号。

---

## 提交规范

```
<类型>(<范围>): <一句话>

类型：feat | fix | docs | chore | build
范围：技能 id 或模块名
```

例：

```
feat(outdoor-daily-ops): 补今日待办的十类口径说明
fix(mzg-publish-sop): 修正渲染素材按槽位类型配料的顺序
```

一次提交只做一件事。技能内容改动与构建脚本改动分开提交，便于回滚。

---

## 写操作类技能的额外要求

涉及真实写入（发布、封面、素材、价格、人数、成团）的技能必须：

1. 默认 `dryRun=true` 只预览，不允许默认写入；
2. 用户明确同意后才传 `confirm=true`，不得替用户补；
3. 有备份与回滚路径（批次号 + 回滚工具）；
4. 失败按原错误码说明并停止，**不静默重试、不换 Key 顶替、不降级绕过校验**。

这四条是安全护栏，也是审核时最容易被问到的地方。
