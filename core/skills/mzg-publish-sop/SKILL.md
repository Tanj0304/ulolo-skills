---
name: mzg-publish-sop
display_name: 媒掌柜矩阵管理
display_name_en: Media Publisher SOP
description: 媒掌柜多平台内容的全流程发布 SOP：探活 → 凭证自检 → 账号 → schema → 素材（含素材目录查询/新建）→ 校验 → 查重 → dry-run → 二次确认 → 真实发布 → 任务回查；同时覆盖本店户外活动只读审计（团期/封面/详情图/素材规格/早鸟价/今日报名）、活动只读列表/详情/热门排行、今日待处理事项聚合、报名名单脱敏导出，与确认后的封面处理、素材三规格处理、早鸟价批量设置与回滚、团期虚拟报名人数设置与回滚、团期成团。覆盖小红书/抖音/快手/视频号/微博，一个助手完成从准备、发布到复盘。当用户提到媒掌柜、多平台发布、发小红书/抖音、发布前预检、查重、查账号素材、查发稿记录、新建素材目录、户外活动封面素材早鸟价、虚拟报名人数、团期成团、热门活动排行、今日待处理事项或报名名单脱敏导出时使用。
description_zh: 面向小红书、抖音、快手、视频号、微博的多平台发布全流程：查账号找素材、写内容、发布前校验与查重、试运行预检、确认后真实发布、任务与发稿回查；并可只读审计本店户外活动、确认后处理封面/三规格素材/早鸟价、虚拟报名人数与团期成团。配合媒掌柜 MCP 连接器使用。
description_en: "Full multi-platform publishing workflow for Xiaohongshu, Douyin, Kuaishou, Shipinhao and Weibo: accounts and materials, validation, similarity check, dry-run, confirmed real publishing and result tracking. Works with the Media Publisher MCP connector."
examples_zh:
  - "帮我把这篇内容配上素材，发到小红书和抖音，发之前先校验一下"
  - "我有哪些能用的账号和现成素材？帮我列出来"
  - "这条小红书笔记会不会被判重、字段有没有超限？先预检"
examples_en:
  - "Attach materials and publish this to Xiaohongshu and Douyin, validate first"
  - "List my usable accounts and existing materials"
  - "Pre-publish check: will this note be flagged duplicate or exceed field limits"
version: 2.0.0
author: ulolo
license: Apache-2.0
requires_connector: ulolo-mzg
---

# 媒掌柜矩阵管理

本技能约束「连接器就绪 → 探活 → 凭证自检 → 选号 → 备料 → 校验 → 预检 → 二次确认 → 真实发布 → 回查」的完整发布闭环。
**每次任务必须先执行 §0 依赖自检；没有拿到工具的实测返回前，不得进入后续流程，也不得把文档声明当作实测结果。**

## 0. 依赖自检与安装引导（每次任务第一步，顺序不可跳）

本技能依赖「媒掌柜发布助手」连接器（市场名：**媒掌柜发布助手**，source：`ulolo-mzg-connector`，认证方式 token）提供的 `mzg_*` 工具。当前会话可能尚未安装该连接器，或已安装但未配置凭证。按下列顺序处理：

### 0.1 探测工具是否已就绪

1. 直接尝试调用 `mzg_ping`。
2. 能返回 `capabilities` → 工具已就绪，跳到 §0.4。
3. 报「工具不存在 / 未注册 / 未知工具」，或当前工具列表里没有任何 `mzg_*` 前缀工具 → 进入 §0.2。

### 0.2 定位并接入连接器

{{connector.setup_steps}}

1. 先确认已安装的连接器即本技能所需的那一个（以包标识 `ulolo-mzg-connector` 为准，不要只看显示名）。
2. 未安装时按上面的接入方式安装，并向用户说明这是执行本技能的必要前置，需用户确认。**不得静默安装，不得假设用户已装。**
3. 已安装但停用 → 引导用户启用后新建会话刷新工具清单；授权失败 → 引导重新授权；若返回「无权限」→ 改为请所有者授权，不要反复重连。
4. 当前环境无法接入（例如尚未上架，或宿主不支持）→ 进入 §0.5，如实收尾，不要伪装成已探活。

### 0.3 配置凭证并复测

1. 安装后若提示缺少凭证：引导用户在媒掌柜后台「设置 → API Key」生成**商户级** Key（类型 `mzg_open`，权限含 `merchant:mzg:open`），在 {{connector.credential_target}} 中填入。
2. 配置完成后**回到 §0.1 重跑 `mzg_ping` → `mzg_whoami`**，拿到实测返回才继续。

### 0.4 三项自检必做，且逐项标注来源

| 自检项 | 调用工具 | 必取字段 | 来源标注写法 |
| --- | --- | --- | --- |
| 服务可达 | `mzg_ping` | `reachable`、`capabilities`、`backendCapabilities` | `来源：mzg_ping 实测` |
| 能力清单 | `mzg_ping` | `capabilities`（对外声明以它为准，不照抄本文件表格，也不拿 `backendCapabilities` 冒充） | `来源：mzg_ping.capabilities 实测` |
| 凭证身份 | `mzg_whoami` | `keyType`、`perms`、`merchantScope` | `来源：mzg_whoami 实测` |

### 0.5 无法完成自检时的收尾（禁止编造）

1. 明确告知「本次无法完成发布前自检」，说明具体原因，并列出 §0.2–§0.3 的补齐步骤。
2. **禁止**把本文件的声明、示例值或表格内容当作实测结果上报；未取得的字段一律写「未获取（原因：……）」，不得填 `mzg_open`、`merchant:mzg:open` 等具体值。
3. **禁止**把文档行号（如「来源：SKILL.md 第 2 步」）当作字段来源；字段来源只能是实际调用的工具名与字段路径。
4. 不进入 §1 及后续流程，任务以「自检未完成」如实收尾。

## 1. 凭证与能力边界（发现阶段必读）

- **凭证类型**：本连接器只接受**商户级 `mzg_open` API Key**。判定口径：调用 `mzg_whoami` 应返回 `keyType=mzg_open`、`perms` 含 `merchant:mzg:open`。平台级 Key、非本店 Key 或携带 `X-Mer-Id` 会返回 `OPEN_SCOPE_DENIED`（业务码 15025）；Key 未开通 `merchant:mzg:open`（含 AI 工具 Key）会返回 `OPEN_PERMISSION_MISSING`（业务码 15024），均需到媒掌柜「设置 → API Key」重新生成商户级开放 Key。
- **先自检再调用**：把 `mzg_whoami` 作为第一步，确认身份与权限后再调其它工具；拿到 403 或上述错误码不要盲目重试，先自检凭证或请用户换 Key，不要靠报错反推凭证类型。
- **开关未开的表现**：调用户外写/渲染/建场工具若返回 `NOT_FOUND`，按错误信息提示核对后端 `ulolo.mzg.open.outdoor-write.enabled` / `ulolo.mzg.open.render.enabled` / `ulolo.mzg.open.provision-enabled` 与连接器 `MZG_MCP_ENABLE_OUTDOOR_WRITE`；不要反复重试，也不要改用其他工具绕过。建场还需 API Key 具备 `merchant:mzg:provision`（业务码 15026 在建场路径表示缺少该权限）；如需 IP 白名单由后端 `ULOLO_MZG_OPEN_PROVISION_IP_WHITELIST` 控制。
- **能力随开关变化**：连接器默认只暴露 30 个只读/无副作用工具（含代理列表、建场批次/详情、户外活动只读列表/详情/热门排行、今日待办聚合、报名名单脱敏导出、可选配乐音频与渲染模板/预览/任务查询）；服务端开启核心写开关（`MZG_MCP_ENABLE_WRITE=true`）后追加 `mzg_publish` / `mzg_upload` / `mzg_material_folder_create` / `mzg_material_folder_update` / `mzg_material_folder_delete` / `mzg_task_cancel` / `mzg_task_retry` / `mzg_render_task_create` / `mzg_provision_create` / `mzg_account_update`（共 40 个）；同时开启户外写开关（`MZG_MCP_ENABLE_OUTDOOR_WRITE=true`）后追加 11 个户外写工具（预检、封面处理、素材处理、早鸟设置/回滚、虚拟报名人数设置/回滚、团期成团、团期局部更新、票档增量写入、活动正文局部更新；共 51 个，且后端需开启对应写接口）。渲染工具还需后端开启 `ulolo.mzg.open.render.enabled`（env `ULOLO_MZG_OPEN_RENDER_ENABLED`）；建场工具还需后端开启 `ulolo.mzg.open.provision-enabled`（env `ULOLO_MZG_OPEN_PROVISION_ENABLED=true`）且 Key 含 `merchant:mzg:provision`。`mzg_outdoor_audit` 与活动列表/详情/热门排行/今日待办/报名脱敏导出、`mzg_proxies`、`mzg_provision_batches`、`mzg_provision_detail` 均为只读，不修改任何数据；`mzg_audio_selectable` 同为只读。
- **判断"有哪些工具"**：以 `mzg_ping` 返回的 `capabilities` 为准，它就是当前实际可调用的工具清单，与工具发现列表严格一致；`writeToolsEnabled` 与 `outdoorWriteToolsEnabled` 标明写能力是否开启。`backendCapabilities` 是后端开放 API 自身能力，仅供排障，**不代表本连接器实际暴露的工具**。

## 2. 工具清单（只读 30 个 / 核心写 10 个 / 户外写 11 个，按开关暴露）

| 工具 | 用途 | 性质 |
| --- | --- | --- |
| `mzg_ping` | 探活；`capabilities` = 当前可调用工具清单；`writeToolsEnabled` / `outdoorWriteToolsEnabled` | 只读 |
| `mzg_whoami` | 当前凭证身份、类型、权限位（先自检）；含 `merName` 店铺名（查询失败为 null） | 只读 |
| `mzg_schema_fields` | 字段定义与五平台字数/图片/视频约束 | 只读 |
| `mzg_accounts` | 账号列表（脱敏，`usable=false` 不可用）；含 `commonAddresses` 常用地点、`contentPersona` 人物画像 JSON | 只读 |
| `mzg_account_groups` | 账号分组及组内账号 | 只读 |
| `mzg_proxies` | 代理池分页查询（keyword/name/status；返回 id/name/status/region/regionCity/type/networkType/expired，脱敏，不含主机/账密）；按名称定位建场 `proxyId` | 只读 |
| `mzg_provision_batches` | 批量建场批次分页列表（batchNo/status/proxyId/成功与失败计数） | 只读 |
| `mzg_provision_detail` | 单个建场批次详情（items：platform/accountName/accountNo/fingerprintId/environmentId/accountId/status/errorMessage） | 只读 |
| `mzg_materials` | 素材库查询（keyword/type/tag/folderId/renderReady，复用已有素材；返回 normalizeStatus 与 renderReady） | 只读 |
| `mzg_material_folders` | 素材目录列表（拿 folderId 再筛素材） | 只读 |
| `mzg_material_folder_create` | 新建素材目录（name 1-64 字符、parentId 顶级传 0、sortOrder 可选），返回 folderId 供 `mzg_upload` 传 folderId；同父目录重名由后端中文拦截；需核心写开关 | **核心写** |
| `mzg_material_folder_update` | 更新素材目录（folderId + name 必填，parentId/sortOrder 可选；parentId 不传或 0 表示移到顶级），返回更新后的 folderId/name/parentId/path；需核心写开关与 `confirm=true` | **核心写，需二次确认** |
| `mzg_material_folder_delete` | 删除素材目录（仅空目录，存在子目录或素材由后端中文拦截），返回 folderId/deleted=true；需核心写开关与 `confirm=true` | **核心写，需二次确认** |
| `mzg_audio_selectable` | 可选配乐音频列表（category 仅 bgm、keyword 可选；返回 id/名称/来源 `builtin` 平台内置或 `upload` 商户上传即「我上传的」/时长/默认音量/标签） | 只读 |
| `mzg_channel_status` | 平台/账号发布通道状态 | 只读 |
| `mzg_hosts` | 本机发布宿主（本机通道用） | 只读 |
| `mzg_validate_publish` | 字段/账号/通道校验，不落库 | 无副作用 |
| `mzg_check_similarity` | 正文与素材相似度查重 | 无副作用 |
| `mzg_dry_run` | 完整预检（含配额只读预检），不建任务 | 无副作用 |
| `mzg_task_status` | 查询任务状态与各平台结果 | 只读 |
| `mzg_publish_records` | 发稿记录分页 | 只读 |
| `mzg_publish_tasks` | 发布任务分页（keyword/status/platform/accountId/时间范围，时间格式 `yyyy-MM-dd HH:mm:ss`） | 只读 |
| `mzg_publish_task_stats` | 发布任务各状态计数（筛选同上，无分页） | 只读 |
| `mzg_outdoor_audit` | 户外活动只读审计（在售团期/封面图/详情图/素材数量与规格/早鸟价/今日报名名单），`auditTypes` 参数化，不传=全部；按 API Key 所属店铺隔离，名单脱敏 | 只读 |
| `mzg_outdoor_activity_list` | 本店户外活动只读列表（keyword/status/activityType/city/page/limit，默认 published），白名单字段不含内部成本/分佣/商户标识 | 只读 |
| `mzg_outdoor_activity_detail` | 本店活动只读详情：活动公开事实 + 最多 20 个未来/进行中团期 + 票档公开价格/早鸟阶梯 | 只读 |
| `mzg_outdoor_popular_activities` | 本店已上架活动热门排行：口径为近 N 天（默认 30）已支付且有效报名人数，`limit` 默认 10，`upcomingOnly=true` 只看有未来可报名团期的活动；空数据返回空列表 | 只读 |
| `mzg_outdoor_today_todos` | 今日待处理事项聚合：待审核报名/待处理退款/质量审计异常/发布失败待确认/今日出发团期/安全清单/未回复评价/待处理反馈/保险待出单/轨迹偏离预警，每项带来源与计数，支持 `categories` 逗号分隔过滤 | 只读 |
| `mzg_outdoor_signup_export` | 报名名单固定脱敏导出：仅主记录，不含姓名/手机号/证件号/紧急联系人/监护人/核销码/团队名称；支持 `date` 或 `startDate/endDate`（≤31 天，默认当天）、`activityId`/`groupId`/`status`、分页（上限 500）；不提供未脱敏参数，不发送邮件 | 只读 |
| `mzg_render_templates` | 当前店铺可用渲染模板（kind=video/cover、scene 过滤），返回 templateCode/变量/画布 | 只读 |
| `mzg_render_preview` | 渲染同步低清预览（base64），不建任务不占配额；sizes 最多 3 个 | 无副作用 |
| `mzg_render_task` | 按 taskNo 查询渲染任务状态、合规与产物（outputs[].materialId） | 只读 |
| `mzg_upload` | 上传图片/视频素材（Base64）入库；需核心写开关 | **核心写** |
| `mzg_publish` | 提交发布并异步入队，返回 taskId；需核心写开关 | **核心写，需二次确认** |
| `mzg_render_task_create` | 用 video 模板创建渲染任务，返回 taskNo；需核心写开关、`confirm=true` 与商户已完成风险告知签署（15023 仅提示不代签） | **核心写，需二次确认** |
| `mzg_provision_create` | 批量建场：按 proxyId + 平台 + accountNames 生成「指纹浏览器 + 运营环境 + 账号」；默认 `dryRun=true` 仅预览，`dryRun=false` 需 `confirm=true` + `idempotencyKey`（发送 `Idempotency-Key` 头）；需核心写开关、后端 `provision-enabled` 与 Key 权限 `merchant:mzg:provision` | **核心写，默认仅预览** |
| `mzg_account_update` | 按 accountId 更新本店账号属性：`publishTimeRange`、`contentPersona`（JSON 对象字符串）、`commonAddresses`（字符串数组）；只更新显式出现的字段，显式 null 清空；需 `confirm=true` | **核心写，需二次确认** |
| `mzg_outdoor_cover_process` | 源图 1-5 个生成 500x500 封面并回写本店活动封面（replace 默认 true 覆盖，false 追加） | **户外写，需 confirm=true** |
| `mzg_outdoor_material_process` | 源图 1-3 个各生成 800x600/600x600/600x800 素材入库（只新增不删旧；license 默认 own，可 authorized/unknown） | **户外写，需 confirm=true** |
| `mzg_outdoor_early_bird_set` | 批量设置本店已上架活动早鸟阶梯价；默认 `dryRun=true` 仅预览，`dryRun=false` 需 `confirm=true`；可选 `tiers`（1-10 档，不传用默认四档）；返回 `batchNo` 可回滚 | **户外写，默认仅预览** |
| `mzg_outdoor_early_bird_rollback` | 按 `batchNo` 回滚本店早鸟批次（票档状态已变则跳过） | **户外写，需 confirm=true** |
| `mzg_outdoor_group_virtual_signup_set` | 批量设置本店未来非终态团期的虚拟报名人数（显式值，不做随机规则）；默认 `dryRun=true` 仅预览，`dryRun=false` 需 `confirm=true`；已有非零值默认跳过，`overwrite=true` 才覆盖；返回 `batchNo` 可回滚 | **户外写，默认仅预览** |
| `mzg_outdoor_group_virtual_signup_rollback` | 按 `batchNo` 回滚本店虚拟报名人数批次（当前值已变更则跳过） | **户外写，需 confirm=true** |
| `mzg_outdoor_group_form` | 按已支付人数重新判定本店团期是否成团（与后台刷新团期状态同一路径，不绕过最低成团人数） | **户外写，需 confirm=true** |

## 3. 写工具纪律（上传、真实发布与户外写）

| 工具 | 前置条件 | 副作用 |
| --- | --- | --- |
| `mzg_upload` | Base64 内容 ≤ 10MB；上传后取返回的 `materialId` 填入信封 | 向素材库新增一条素材 |
| `mzg_material_folder_create` | 先用 `mzg_material_folders` 查是否已有同名目录，无则新建（name 1-64 字符、parentId 顶级传 0）；仅当前店铺目录 | 新增一个素材目录，返回 folderId |
| `mzg_material_folder_update` | 向用户展示目录原名称/原父目录与目标值并取得同意后传 `confirm=true`；`parentId` 为完整覆盖语义，不传或 0 会移到顶级；禁止移到自身或子目录下 | 改名/移动目录，整棵子树 path 级联更新 |
| `mzg_material_folder_delete` | 向用户确认目录名称与 folderId 后传 `confirm=true`；仅空目录可删，有子目录或素材会被中文拦截 | 删除一个素材目录 |
| `mzg_publish` | 必须 `mzg_validate_publish` + `mzg_dry_run` 均通过，且向用户展示预检结果并取得明确同意，再传 `confirm=true` | 真实创建发布任务、占用配额 |
| `mzg_outdoor_cover_process` | 先只读审计封面问题，确认活动与源图后取得用户同意，传 `confirm=true`；源图 1-5 个、仅本店活动 | 生成 PNG 并覆盖/追加活动封面 |
| `mzg_outdoor_material_process` | 确认活动、源图（1-3 个）与授权后取得用户同意，传 `confirm=true` | 每个源图新增 3 张素材（只新增不删旧） |
| `mzg_outdoor_early_bird_set` | 先 `dryRun=true` 展示预览（档位/票档/跳过项），确认后传 `dryRun=false` + `confirm=true`；基准价 ≤ 最大优惠金额的票档会被跳过 | 写入票档早鸟阶梯并留备份，返回 `batchNo` |
| `mzg_outdoor_early_bird_rollback` | 向用户确认要回滚的 `batchNo` 后传 `confirm=true`；仅本店批次 | 按备份还原票档早鸟配置 |
| `mzg_outdoor_group_virtual_signup_set` | 先 `dryRun=true` 展示预览（团期/旧值/新值/跳过项），确认后传 `dryRun=false` + `confirm=true`；仅本店未来非终态团期，只改虚拟报名人数，不碰实报与团期状态；已有非零值需 `overwrite=true` | 写入虚拟报名人数并留备份，返回 `batchNo` |
| `mzg_outdoor_group_virtual_signup_rollback` | 向用户确认要回滚的 `batchNo` 后传 `confirm=true`；仅本店批次 | 按备份还原团期虚拟报名人数 |
| `mzg_outdoor_group_form` | 先向用户说明团期当前人数与最低成团人数，取得明确同意后传 `confirm=true`；仅本店团期，不绕过最低成团人数 | 刷新团期状态，达最低人数时成团并照常触发通知 |
| `mzg_render_task_create` | 向用户展示模板、素材与变量并取得明确同意后传 `confirm=true`；后端需开启渲染开关；重试复用 `idempotencyKey`（不传自动 `mcp-<uuid>`） | 创建渲染任务，消耗开放渲染日次数与并发配额 |

- **写操作强制二次确认**：`mzg_publish`、`mzg_render_task_create`、`mzg_account_update`、封面/素材处理、早鸟回滚、虚拟报名人数回滚、团期成团的 `confirm` 必须是 `true`；`mzg_provision_create`、早鸟批量设置与虚拟报名人数设置 `dryRun=false` 时必须 `confirm=true`（默认 `dryRun=true` 仅只读预览）。未确认会被 `CONFIRMATION_REQUIRED` 拦下，不会发出写请求。这是安全护栏，不可绕过、不可替用户擅自传 `confirm=true`。
- **渲染合规**：`mzg_render_task_create` 若返回 15023 `RISK_DISCLOSURE_REQUIRED`，引导商户到后台完成当前版本风险告知签署；不要代签、不要自动重试。渲染配额不足时如实告知，不自动降级或重试。
- **重复提交复用 `idempotencyKey`**，避免同一内容发两次。
- 上传素材失败或 `materialId` 无效时，不要跳过素材直接发布。

## 4. 完整发布流程（从准备到复盘）

1. **`mzg_ping` → `mzg_whoami`**
   - 确认服务可达；`capabilities` 列出可用工具；`keyType` 应为 `mzg_open`，`perms` 含 `merchant:mzg:open`。
   - 凭证无效/过期时停止，引导用户在媒掌柜「设置 → API Key」重新生成并更新连接器凭证。
2. **`mzg_accounts` / `mzg_account_groups`**
   - 按平台取账号 `id` 填入 `platforms[].accountId`；`usable=false` 的账号不得使用。
   - 账号不明确时先向用户确认目标账号，禁止猜测。
   - 人物风格与常用地点优先读取账号字段 `contentPersona` / `commonAddresses`（工具未返回或为空时按未获取处理，不编造）；`mzg_whoami` 的 `merName` 可用于确认当前店铺。
3. **`mzg_schema_fields`**
   - 以返回的字段、长度、图片数、视频数为准，不凭记忆写限制。
4. **`mzg_materials` 复用素材 / `mzg_upload` 新增素材**
   - 已有素材用 `materialId` 填 `content.materialIds`（封面用 `coverMaterialId`），不填外链。
   - **渲染选材**：创建渲染任务（`mzg_render_task_create`）只能用已完成规整的素材，调用 `mzg_materials` 时传 `renderReady=true`（返回的 `renderReady=true` 即可用）。若渲染创建返回 `RENDER_MATERIAL_UNAVAILABLE`（业务码 15026），说明所选素材未完成规整，按错误提示的可用素材示例 ID 更换素材后重试，不要把 15026 当作权限问题。
   - **按模板槽位类型与顺序配素材**：`minMaterials` 只是总数下限，不等于类型要求。模板 `segments` 决定每个槽位要视频还是图片（如 `review_b`：`cover_card → video → photo_kenburns → video → end_card`，必须按 `[视频, 图片, 视频]` 顺序提供 2 个视频 + 1 张图片；只给 3 个视频会失败：`素材不足：第 3 段需要图片素材`）。选材时先按模板段落推断素材类型序列，再用 `mzg_materials(type=video/image, renderReady=true)` 分别取对应数量、按槽位顺序拼入 `materialIds`；若渲染失败提示「第 N 段需要图片/视频素材」，按提示调整类型与顺序后换新 `idempotencyKey` 重试一次，不盲目重复提交。
   - 需要新素材时先 `mzg_upload` 上传（Base64），用返回的 `materialId` 填入信封。
   - **按目录归档素材（查目录 → 无则新建 → 上传 → 回查）**：先 `mzg_material_folders` 按目录名查 `folderId`；不存在则调用 `mzg_material_folder_create(name, parentId=0, sortOrder?)` 新建，取返回的 `folderId`；再 `mzg_upload(..., folderId=<新 folderId>)` 上传；最后用 `mzg_materials(folderId=<新 folderId>)` 回查确认素材已入目录。同父目录重名、跨商户 parentId、名称超 64 字符会返回中文错误，按提示修正，不要反复重试。
   - 需要自定义配乐时调用 `mzg_audio_selectable`（用户说「我上传的」就筛 `source=upload`），取音频 `id` 填渲染任务的 `bgmAudioId`，并传 `bgmMode=override`（可用 `bgmJson` 的 `offsetSec` / `imageVolume` / `videoVolume`）；不指定配乐则用 `bgmMode=template` 或 `none`，不要编造音频 id。
5. **`mzg_validate_publish`**
   - 不落库；按返回的 `errors` 一次改完所有字段，再重跑。
6. **`mzg_dry_run`**
   - 核对 `valid=true`、`errors` 为空，以及 `preflight.effectivePublishChannel` 与预期通道一致。
   - 可选：先调 `mzg_check_similarity`，`blocked=true` 时换文案或素材。
7. **向用户展示预检结果并取得同意**
   - 列出：账号、平台、通道、定时时间、标题、素材数量、配额余量。
   - **真实发布前必须得到用户明确同意**；未同意则到此为止，不调用 `mzg_publish`。
8. **`mzg_publish`（用户同意后）**
   - 传 `confirm=true` 提交，取回 `taskId`。不传或传 false 会被 `CONFIRMATION_REQUIRED` 拦下。
9. **`mzg_task_status` / `mzg_publish_records` 回查**
   - 用 `taskId` 查各平台状态；失败项给出平台错误信息，不静默换账号或换通道。

> 任何一步改了 payload（正文、账号、素材、平台、通道、定时时间）之后，必须从第 5 步重跑 `validate` 与 `dry-run`。

### 4.1 新建环境（批量建场）与账号属性分配

当用户要求「新建环境 / 新增环境 / 建场 / 生成指纹浏览器」或给新账号分配发布时段、任务画像、常用地点时：

1. `mzg_whoami` 确认当前店铺与权限；调 `mzg_ping` 确认 `capabilities` 含 `mzg_proxies`、`mzg_provision_create`、`mzg_account_update` 且 `writeToolsEnabled=true`。缺工具先按 §0 安装/启用引导并新建会话。
2. `mzg_proxies(name="<代理名>", status=1)` 取 `proxyId`：恰好 1 条才使用；0 条或多条时列出候选让用户确认，不猜。
3. `mzg_provision_create(proxyId, platform, accountNames=[...], browserProvider?, nameTemplate?, groupId?, notes?, dryRun=true)` 预览：展示代理名、平台、账号名、将生成的“指纹+环境+账号”计划。同一请求只能用一个 `proxyId`；多个代理（如 广州-02、深圳-02）必须分别调用；**一次 accountName = 一个指纹 + 一个环境 + 一个账号**。
4. 用户明确同意后：`mzg_provision_create(..., dryRun=false, confirm=true, idempotencyKey="env-<日期>-<代理名>-<平台>-<账号名>")`；重试复用同一 `idempotencyKey`。返回 `batchNo`；失败或 `PROVISION_PERMISSION_MISSING`(15026) 时提示需开启 `ULOLO_MZG_OPEN_PROVISION_ENABLED=true` 且 Key 需 `merchant:mzg:provision`，不重试、不绕过。
5. `mzg_provision_detail(batchNo)` 取 `items[].accountId`（及 fingerprintId/environmentId），核对 `status` 与 `errorMessage`。
6. 为新建账号分配属性（用户未提供的字段不写，不编造）：
   - `mzg_account_update(accountId, publishTimeRange?, contentPersona?, commonAddresses?, confirm=true)`，写入前先向用户展示具体值并取得明确同意；
   - `contentPersona` 必须是 JSON 对象字符串（如 `{"role":"户外达人","tone":"..."}`）；`commonAddresses` 需在媒掌柜地点字典内；`publishTimeRange` 格式如 `19:00-21:00` 或多段 `07:30-09:00、19:00-21:00`；
   - 字段显式传 null 表示清空，不是“不修改”；不修改的字段直接不传。
7. `mzg_accounts(platform=...)` 或 `mzg_provision_detail` 回查新账号与属性，按来源标注汇报（账号 ID、昵称、时段/画像/常用地点是否已写入）。

## 5. 字段来源标注规范（用户问「这个值哪个工具给的」时必守）

- 汇报中的每个关键字段都要带来源，格式统一为：`字段名 = 值（来源：<工具名>.<字段名>，实测）`。
- 凭文档推断或未取得的值，必须写：`字段名 = 未获取（原因：<具体原因>；应取工具：<工具名>.<字段名>）`。
- **禁止**用「来源：SKILL.md 第 N 步」这类文档行号充当字段来源；文档声明不是实测数据。
- 能力清单只能来自 `mzg_ping.capabilities`；`keyType` / `perms` 只能来自 `mzg_whoami`；账号与素材只能来自对应查询工具。照抄本文件的示例表不符合来源要求。

## 6. 请求信封（通用结构）

```json
{
  "task": {
    "contentType": "note",
    "title": "任务标题",
    "content": {
      "title": "内容标题",
      "text": "正文文本",
      "materialIds": [1001],
      "coverMaterialId": 1001,
      "topics": ["话题1"],
      "location": "地点名称"
    },
    "platforms": [
      { "platform": "xiaohongshu", "accountId": 12 }
    ]
  },
  "publishChannel": "cloud",
  "idempotencyKey": "optional-idempotency-key"
}
```

- `platform` 取值：`xiaohongshu` / `douyin` / `kuaishou` / `shipinhao` / `weibo`。
- `contentType` 常见取值：`note`（图文）/ `video` / `article`，以 `mzg_schema_fields` 返回为准。
- `scheduleTime` 为 ISO-8601 带时区字符串（如 `2026-12-20T08:30:00+08:00`）；不传表示立即入队。
- 不支持批量指令：每个账号单独提交。

## 7. 通道纪律

- 默认 `cloud`（云端执行）：不传 `publishChannel` 即走云端；此时 `clientId` 不生效。
- 使用 `local`（本机宿主执行）时必须同时提供 `clientId`（来自 `mzg_hosts` 的 `hostKey`，**不是账号 id**），且宿主在线、能力覆盖目标平台。
- 先 `mzg_hosts` 核对 `online`、`capabilities`、心跳时间，再选 `local`。
- **禁止静默回落**：`local` 失败不得擅自改成 `cloud` 重试；必须向用户说明并重新预检。

## 8. 禁止事项

- 禁止在工具未就绪时凭文档声明给出实测结论，或把「不可得/未知」当作完整交付。
- 禁止跳过 `validate` 或 `dry-run`；禁止把 `dry-run` 通过当成一定发得出去。
- **禁止未经用户明确同意调用任何写工具（`mzg_publish` / `mzg_upload` / `mzg_material_folder_create` / `mzg_material_folder_update` / `mzg_material_folder_delete` / 户外写工具），禁止替用户传 `confirm=true`**；`CONFIRMATION_REQUIRED` 是安全护栏，不得绕过；早鸟批量设置未经确认只能 `dryRun=true` 预览。
- 禁止用外链替代 `materialIds`；上传素材失败时不要跳过素材直接发布。
- 禁止使用 `usable=false` 的账号，禁止伪造账号 id、素材 id、宿主 id。
- 禁止在对话、日志或文件中回显完整 API Key；凭证只报"已配置"。
- 禁止编造平台规则、配额数字或发布时间；以工具返回为准。

## 9. 错误处置

| 错误码 | 含义 | 处理 |
| --- | --- | --- |
| `AUTH_INVALID` | 凭证无效、停用或过期 | 停止操作，引导用户重新生成 API Key 并更新连接器凭证 |
| `OPEN_SCOPE_DENIED` | 403 且业务码 15025：非商户级 Key 或携带 `X-Mer-Id` | 停止操作，提示到媒掌柜「设置 → API Key」重新生成店铺级开放 Key |
| `OPEN_PERMISSION_MISSING` | 403 且业务码 15024：Key 缺少 `merchant:mzg:open`（含复用的 AI 工具 Key） | 停止操作，提示重新生成商户级 `mzg_open` Key 并更新连接器凭证 |
| `PERMISSION_DENIED` | 其他 403 | 先 `mzg_whoami` 自检，按提示核对 Key 类型与权限，不盲目重试 |
| `RISK_DISCLOSURE_REQUIRED` | 业务码 15023：商户未签署当前版本自动化运营风险告知书 | 引导商户到媒掌柜后台完成签署后再重试；不得代签、不得自动重试 |
| `NOT_FOUND` | 404（接口不存在或对应能力开关未开） | 按错误信息核对后端 `ulolo.mzg.open.outdoor-write.enabled` / `ulolo.mzg.open.render.enabled` / `ulolo.mzg.open.provision-enabled` 与连接器开关；不要反复重试 |
| `PROVISION_PERMISSION_MISSING` | 403 且业务码 15026（非渲染路径）：Key 缺少 `merchant:mzg:provision` | 让平台管理员为 Key 签发该权限；不要改用其他 Key 或绕过 |
| `CONFIRMATION_REQUIRED` | 写工具未传 `confirm=true`（含早鸟设置 `dryRun=false` 未确认） | 向用户展示预检/预览结果并取得同意后再提交，不得擅自确认 |
| `BAD_REQUEST` / `VALIDATE_FAILED` | 字段或参数不合法 | 按 `errors` 修正后从第 5 步重跑 |
| `RATE_LIMITED` | 触发限流或配额不足 | 告知用户，稍后再试或检查配额 |
| `UPSTREAM_TIMEOUT` | 上游超过超时时间 | 明确告知未确认受理；如需重试先查 `mzg_task_status` |
| `UPSTREAM_ERROR` / `UPSTREAM_UNREACHABLE` | 上游异常或不可达 | 告知用户服务暂不可用，不盲目重试 |

## 10. 汇报格式

- 工具未就绪：按 §0.5 如实收尾，列出补齐步骤，不给实测字段值。
- 发布前：预检结论 + 账号/平台/通道/定时/素材数 + 配额余量；每个关键字段按 §5 标注来源。
- 发布后：`taskId`、各平台状态；失败项附平台原始错误摘要。
- 只给计数、id、关键状态，不贴整段原始响应或凭证。
