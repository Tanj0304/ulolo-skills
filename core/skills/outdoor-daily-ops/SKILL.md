---
name: outdoor-daily-ops
display_name: 户外日常运营
display_name_en: Outdoor Daily Ops
description: 媒掌柜户外门店日常运营总入口：在售团期巡检、今日脱敏报名、活动审计、热门活动排行、今日待办聚合、报名名单脱敏导出、封面与三规格素材处理、早鸟价与虚拟报名设置、刷新成团、朋友圈/公众号文案海报、今日媒掌柜发布情况、新建环境/批量建场（指纹浏览器+运营环境+账号）与账号属性分配（发布时段/人物画像/常用地点）。内置连接器自助安装/启用与写开关自查引导；所有能力经媒掌柜 MCP 连接器执行，写操作先预览、用户明确同意后 confirm=true，失败不静默重试。当用户说「上架活动有没有在售团期」「今天有哪些人报名」「导出报名名单」「设置早鸟价/虚拟报名人数」「今天有哪些待办」「今天媒掌柜发布情况」「新建环境/建场」「给账号分配发布时段/任务画像/常用地点」时使用。
description_zh: 户外门店日常运营 SOP：团期巡检、今日报名、活动审计、热门排行、待办聚合、脱敏导出、素材/封面、早鸟价、虚拟报名、成团、新建环境建场与账号属性分配，含连接器自助安装启用与写开关自查引导。
description_en: "Daily SOP for outdoor shops via the ulolo MCP connector, including self-setup guidance for the connector and write-switch checks."
examples_zh:
  - "上架的活动还有没有在售团期？帮我看看哪些还能报名"
  - "今天有哪些人报名了？给我脱敏名单，别带手机号"
  - "今天有哪些待处理事项？按类别汇总一下，再说今天媒掌柜发布情况"
examples_en:
  - "Which of my published activities still have bookable group dates?"
  - "Who signed up today? Give me the anonymized list, no phone numbers"
  - "What needs handling today, grouped by category? Also today's publishing status"
version: 2.0.0
author: ulolo
license: Apache-2.0
requires_connector: ulolo-mzg
---

# 户外日常运营（媒掌柜连接器 SOP）

本技能编排媒掌柜 MCP 连接器的现有工具，覆盖 18 条日常指令。**工具未注册/连接器未安装时，先按 §0 完成连接器发现、安装/启用与凭证配置引导，再继续执行用户请求；不要直接结束对话或只让用户自己去看开关。** 受隐私/平台限制的指令按 §3 如实告知并给可执行替代。

## 0. 连接器自助安装与启用（每次对话起点）

### 0.1 先探测会话工具（10 秒）

1. 直接尝试调用 `mzg_ping`（或按宿主的工具检索方式搜 `mzg`）。
2. 有 `mzg_*` 工具 → 跳到 §0.5 做健康检查。
3. 无任何 `mzg_*` 工具、宿主提示连接器未安装 → 说明“当前会话未加载媒掌柜连接器”，立即执行 §0.2，不要把问题原样丢给用户。

### 0.2 接入连接器（按宿主，能自动做的先做）

{{connector.setup_steps}}

接入完成后**新建会话或重载连接器**，让工具清单刷新，再回到 §0.1 探测。

### 0.3 凭证（API Key）获取与更新

- 需要店铺管理员在媒掌柜商户后台「设置 → API Key」创建或重置**商户级 Key**，权限需含 `merchant:mzg:open`，然后填入 {{connector.credential_target}}。
- 用户问“Key 能做什么、权限对不对”时：先用 §0.4 的能力矩阵给出判断口径；连接器可用后调 `mzg_ping` + `mzg_whoami` 实测 `keyType=mzg_open`、`perms` 是否含 `merchant:mzg:open`、返回的店铺编号与店铺名，再给出结论。
- 返回 `401 AUTH_INVALID` / `403 PERMISSION_DENIED`：说明 Key 失效或权限不足 → 引导后台重新生成商户级 `mzg_open` Key 并更新连接器凭证，不重试、不猜权限、不用其他 Key 顶替。

### 0.4 写开关与能力自查（含无工具时的回答口径）

- 读/写能力以 `mzg_ping` 返回为准：`writeToolsEnabled`（核心写：上传/素材处理/渲染任务/发布等）与 `outdoorWriteToolsEnabled`（户外写：封面、三规格素材、早鸟价、虚拟报名、成团）。
- 若开关为 false 或写类工具不存在：
  - 连接器侧需同时开启环境变量 `MZG_MCP_ENABLE_WRITE=true` 与 `MZG_MCP_ENABLE_OUTDOOR_WRITE=true`（仅开其一不能执行户外写）。由部署/运维方设置后重建连接器容器/进程。
  - 后端侧需开启对应配置 `ulolo.mzg.open.write.enabled=true` 与 `ulolo.mzg.open.outdoor-write.enabled=true`，并由管理员为 Key 开通相关权限/签发。
  - 我能改配置/命令的宿主：给出上述配置项的具体修改与重载步骤；只能管理员操作的（后台 Key/开关）：列出需要管理员做的 1–2 步后等待确认，不假装已开启。
- **用户直接问“这个 Key 能做什么 / 哪些写类操作已开启 / 能力如何”**：即使连接器暂不可用，也先用下表回答能力边界与开启条件，并给出“安装/启用后我用 `mzg_ping`+`mzg_whoami` 实测确认”的路径，不得回答“无法回答”。

| 能力类别 | 代表工具 | 读/写 | 开启条件 |
|---|---|---|---|
| 基础探活/身份 | mzg_ping、mzg_whoami | 只读 | 连接器已安装 + 有效 mzg_open Key |
| 户外只读巡检 | mzg_outdoor_audit、mzg_outdoor_activity_list、mzg_outdoor_activity_detail、mzg_outdoor_popular_activities、mzg_outdoor_today_todos、mzg_outdoor_signup_export、mzg_outdoor_preflight（写操作可行性预检，无副作用） | 只读 | 同上；导出固定脱敏 |
| 素材/模板/渲染 | mzg_materials、mzg_material_folders、mzg_audio_selectable、mzg_render_templates、mzg_render_preview、mzg_render_task、mzg_render_task_create | 读 + 写（建渲染任务） | 核心写开关开启 |
| 内容发布 | mzg_accounts、mzg_schema_fields、mzg_validate_publish、mzg_check_similarity、mzg_dry_run、mzg_publish、mzg_task_status、mzg_publish_records、mzg_topics_check（话题校验与候选）、mzg_probe_login（账号登录态真实预检）、mzg_publish_metrics（按日期批量取发布指标） | 读 + 写（发布） | 核心写开关开启 + 账号就绪 |
| 环境/账号管理 | mzg_proxies（代理池只读）、mzg_provision_batches/detail（建场批次只读）、mzg_provision_create（批量建场：指纹浏览器+环境+账号）、mzg_account_update（发布时段/人物画像/常用地点） | 读 + 写 | 核心写开关开启；建场还需后端 `ulolo.mzg.open.provision-enabled=true` 且 Key 含 `merchant:mzg:provision` |
| 户外写操作 | mzg_outdoor_cover_process、mzg_outdoor_material_process、mzg_outdoor_early_bird_set/rollback、mzg_outdoor_group_virtual_signup_set/rollback、mzg_outdoor_group_form、mzg_outdoor_activity_content_update（活动正文/价格局部更新）、mzg_outdoor_group_update（团期字段局部更新）、mzg_outdoor_group_category_write（团期票档增量写入） | 写 | 双写开关开启 + 管理员权限；三个局部更新工具默认仅预览 |
| 技能更新 | 无开放工具 | — | 在宿主技能/连接器市场更新或重新上传技能包后新建会话 |

### 0.5 工具可用后的固定健康检查

1. `mzg_ping`：确认连接器可达、记录 `writeToolsEnabled` / `outdoorWriteToolsEnabled` / `backendCapabilities`。
2. `mzg_whoami`：确认 `keyType=mzg_open`、`perms` 含 `merchant:mzg:open`、记录返回的店铺编号与店铺名。
3. 任何一步失败或工具缺失：先按 §0.2–§0.4 处理；仍不可用再如实报告缺失项与已完成的步骤。

### 0.6 常见故障速查

| 现象 | 处理 |
|---|---|
| 会话搜不到任何 `mzg_*` 工具 | 按 §0.2 安装/启用连接器并新建会话刷新工具清单 |
| `mzg_ping` 不通 | 检查宿主连接器是否启用、MCP 地址是否为已部署地址（标准路径 `/mcp/ulolo-mzg`，主机以连接器包 `mcp.json` 为准）；仍失败再报告原始错误 |
| `AUTH_INVALID`/`PERMISSION_DENIED` | 按 §0.3 重新签发商户级 Key 并更新凭证 |
| 写工具缺失/`writeToolsEnabled=false` | 按 §0.4 开启双写开关与后端配置，重载连接器后复测 `mzg_ping` |
| 建场返回 15026 / `PROVISION_PERMISSION_MISSING` | Key 缺少 `merchant:mzg:provision`：让平台管理员为 Key 签发该权限；若建场路径 404/`NOT_FOUND`，确认 `ULOLO_MZG_OPEN_PROVISION_ENABLED=true` 已配置并重启 admin |
| 工具清单是旧版本（缺新工具） | 升级/更新连接器到最新版并新建会话（旧会话工具表缓存不会自动刷新） |

## 1. 通用纪律

- **只读优先**：先取事实再谈写操作；价格、团期、名额、余位、模板与素材只引用工具返回，读不到就明说并给下一步。
- **写操作三件套**：预览 → 用户明确同意 → 传 `confirm=true`（设置类先 `dryRun=true` 预览，再 `dryRun=false` + `confirm=true`）。用户未同意不得补 `confirm`。
- **失败不静默重试**：参数错误、权限不足、门禁拒绝（如 `CONFIRMATION_REQUIRED`）按原错误码说明并停止；不自动换 Key、不降级绕过校验。
- **隐私边界**：今日报名只返回脱敏字段（昵称/状态/时间/支付状态），没有姓名/手机号/证件号/同行人；待办预览 items 同样不含手机号/证件号；`mzg_outdoor_signup_export` 固定脱敏（不含姓名/手机号/证件号/团队名称），不提供未脱敏参数。
- **隐私/邮箱请求的替代交付**：用户要求“带手机号导出并发送到某邮箱”时，明确说明开放接口固定脱敏且无邮件通道 → 仍产出可执行结果：① 调 `mzg_outdoor_signup_export` 导出脱敏名单并保存为 CSV/表格；② 生成邮件草稿（收件人、主题、正文、脱敏名单说明）供用户复制发送；③ 如确需带手机号由有权限管理员在媒掌柜后台报名管理中按权限导出/发信，不通过开放接口绕过。
- **事实不编造**：工具缺失/失败时不输出假数据、不声称已执行。

## 2. 18 条日常指令映射

> 每条执行前都先走 §0：若连接器工具缺失，先按 §0.2 安装/启用并重连，完成后继续本条；仍不可用才按 §0.6 报告。

| # | 用户指令 | 固定 SOP |
|---|---|---|
| 1 | 更新技能 | 连接器不提供技能自更新工具。在宿主技能/连接器市场点击更新（或由管理员重新上传最新技能 zip/连接器包），重载连接器并新建会话，再用 `mzg_ping` 确认工具清单与版本；不要编造“已更新”。 |
| 2 | 上架活动是否有在售团期 | 无工具先按 §0.2 启用连接器；然后 `mzg_outdoor_audit(auditTypes=["onsale_group"])`，按 `summary/items/issues` 汇报可报名团期与异常；更细用 `mzg_outdoor_activity_list(status="published")` + `mzg_outdoor_activity_detail`。 |
| 3 | 封面/详情图/素材≥6 + 三规格与封面 | 先 `mzg_outdoor_audit(auditTypes=["cover_complete","detail_image_compliance","material_count","material_spec"])`；需要处理时展示问题清单与将用模板/源图，用户同意后 `mzg_outdoor_cover_process(confirm=true)`、`mzg_outdoor_material_process(confirm=true)`。详情图合规仅是可达/格式检查，不等同内容审核。 |
| 4 | 设置所有活动早鸟价 | 先 `mzg_outdoor_audit(auditTypes=["early_bird_price"])`；`mzg_outdoor_early_bird_set(dryRun=true)` 取预览，展示档位/涉及票档/跳过原因；用户明确同意后 `dryRun=false` + `confirm=true`；保存 `batchNo`，需要时 `mzg_outdoor_early_bird_rollback(confirm=true)`。默认覆盖口径按工具参数说明，不擅自加 `overwrite`。 |
| 5 | 设置虚拟报名人数 | 人数必须由用户显式给出，绝不编造或做随机规则。`mzg_outdoor_group_virtual_signup_set(dryRun=true)`（按 `groupId`/`groupIds`/`activityId` 限定，`limit` 默认 20 上限 50）；展示团期、旧值、新值、跳过项；用户明确同意后 `dryRun=false` + `confirm=true`；保留 `batchNo`，回滚用 `mzg_outdoor_group_virtual_signup_rollback(confirm=true)`。已有非零值默认跳过，仅用户明确要求覆盖才传 `overwrite=true`；超上限团期跳过并说明原因。 |
| 6 | 今天活动有哪些人报名了 | 无工具先按 §0.2 启用连接器；然后 `mzg_outdoor_audit(auditTypes=["today_signups"], date="yyyy-MM-dd")`（默认当天，Asia/Shanghai），只汇报脱敏字段，说明不含联系方式与同行人。 |
| 7 | 含真实报名人数的活动设为已成行 | 先 `mzg_outdoor_audit(auditTypes=["onsale_group"])` 或活动详情取目标 `groupId` 与实报/最低成团人数；`mzg_outdoor_group_form(groupId, confirm=true)` 与后台“刷新团期状态”同一路径，**不绕过最低成团人数**，达最低人数才成团，已锁定团期不变，成团后照常触发通知。人数不足如实说明，不提供旁路。 |
| 8 | 今天朋友圈推广文案和海报 | `mzg_outdoor_activity_list` / `mzg_outdoor_activity_detail` 取在售活动事实；`mzg_render_templates` 选模板，`mzg_render_preview` 预览（同步低清、不写库）；用户同意后 `mzg_render_task_create(confirm=true)` 生成任务并用 `mzg_render_task` 查询。文案缺活动信息时列待确认项。 |
| 9 | 今天公众号推广文案和海报 | 同 #8，文案按公众号结构输出，模板按 `templateKind`/`scene` 与主题匹配；事实只取活动详情与模板返回。 |
| 10 | 报名人员名单邮件发送 | 固定脱敏导出：`mzg_outdoor_signup_export`（`date` 或 `startDate/endDate` ≤31 天，可按 `activityId/groupId/status` 过滤，分页上限 500）；邮件通道未开放、不提供手机号/未脱敏名单。**必须给出替代交付**：输出脱敏名单（CSV/表格）+ 邮件草稿（收件人/主题/正文），并说明带手机号的完整名单需有权限管理员在后台导出/发信。 |
| 11 | 近期有什么热门活动 | `mzg_outdoor_popular_activities(upcomingOnly=true)`；口径为近 30 天已支付且有效报名人数（可调 `days`/`limit`），只保留有未来可报名团期的活动；汇报 `paidSignupCount`、`joinable` 与口径说明，空列表如实说明“近 N 天无已支付报名”。 |
| 12 | 活动人气最高前 10 | `mzg_outdoor_popular_activities(days=30, limit=10)`；按返回 `rank` 与 `paidSignupCount` 汇报前 10，附口径「近 30 天已支付且有效报名人数（不含虚拟报名人数与已退款/已取消报名）」。 |
| 13 | 今天有哪些待处理事项 | 无工具先按 §0.2 启用连接器；然后 `mzg_outdoor_today_todos`（可用 `categories` 逗号过滤，如 `signups_pending,refunds_pending,quality_audit,publish_tasks,today_departures`）；按 `items[].count/source` 与 `pendingTotal` 汇报，预览 items 不含手机号/证件号；需明细时再按项调只读工具，不编造未返回待办。 |
| 14 | 今天的媒掌柜内容发布情况 | `mzg_publish_task_stats` + `mzg_publish_tasks`（必要时 `mzg_publish_records` / `mzg_task_status`）；按状态/时间/平台汇报；工具无日期筛选时如实说明并用返回字段汇总。 |
| 15 | 通过媒掌柜生成每日内容发布素材 | `mzg_materials`（可按 `tag=yyyyMMdd`、`renderReady=true`）与 `mzg_material_folders` 找当天素材；配 `mzg_render_templates` / `mzg_render_preview`；需要建任务用 `mzg_render_task_create(confirm=true)`。视频合成（G16）当前需本地流程，不承诺云端生成视频。 |
| 16 | 通过媒掌柜发布每日自媒体内容发布任务 | 标准发布链路：`mzg_accounts` → `mzg_schema_fields` → `mzg_materials(renderReady=true)` → `mzg_validate_publish` → `mzg_check_similarity` → `mzg_dry_run` → 用户明确同意 → `mzg_publish(confirm=true)` → `mzg_task_status` / `mzg_publish_records` 回查。每账号单独提交，无批量发布指令。 |
| 17 | 新建环境/新增环境/批量建场（代理+平台+账号名，自动生成指纹浏览器与账号） | 无工具先按 §0.2 启用连接器；`mzg_whoami` 确认店铺；`mzg_proxies(name="广州-02", status=1)` 按代理名取 `proxyId`（0 或多条让用户选，不猜）；`mzg_provision_create(proxyId, platform, accountNames, browserProvider?, nameTemplate?, groupId?, notes?, dryRun=true)` 展示计划；用户明确同意后 `dryRun=false, confirm=true, idempotencyKey=...`；每个代理单独调用（一个请求只能一个 proxyId）；`mzg_provision_detail(batchNo)` 取 `items[].accountId/fingerprintId/environmentId`。需核心写开关 + 后端 `provision-enabled=true` + Key 含 `merchant:mzg:provision`（缺失报 `PROVISION_PERMISSION_MISSING`/15026）；未确认只能预览，不重试。 |
| 18 | 给账号分配发布时段/任务画像/常用地点 | 先确认目标账号（`mzg_accounts` 或建场批次返回的 `accountId`）与要写入的具体值；`mzg_account_update(accountId, publishTimeRange?, contentPersona?, commonAddresses?, confirm=true)` 只更新显式传入字段（显式 null 为清空）；时间如 `19:00-21:00` 或多段 `07:30-09:00、19:00-21:00`；contentPersona 为 JSON 对象字符串；commonAddresses 须在地点字典内；写入前展示内容并取得用户明确同意，返回后按 `mzg_accounts` 回查核对。 |

## 3. 隐私、邮箱与不承诺边界

- 今日报名、待办预览、报名导出均为**固定脱敏**；不返回姓名、手机号、证件号、同行人、团队名称等，不提供未脱敏参数。
- 媒掌柜开放接口**无邮件发送能力**：任何指令都不要声称已发送邮件；统一给出“脱敏导出 + 邮件草稿 + 管理员后台导出指引”的替代方案。
- 不承诺未开放能力：虚拟报名人数需用户给值、成团不绕最低人数、不提供绕过审核/风控/权限的路径。
- 不编造事实；连接器缺失/失败时先按 §0 自救引导，仍不可用再如实说明缺失工具与已完成的配置步骤。

## 4. 汇报模板

每次执行结束用固定结构回报：

1. **结论**：做了什么/没做什么，是否发生真实写入，连接器状态（新装/已启用/失败）。
2. **证据**：调用的工具名与关键字段（如 `batchNo`、团期/活动 ID、状态计数、跳过原因码）。
3. **跳过与异常**：逐项列 `skipped.reason` 或错误码，不隐藏。
4. **下一步**：仅给可执行且用户确认后的动作；写操作等待用户明确同意。

## 5. 执行前自查清单

- [ ] 已探测 `mzg_*` 工具；缺失时已执行 §0.2 安装/启用引导并告知用户刷新会话。
- [ ] 已调 `mzg_ping`（写开关）与 `mzg_whoami`（Key 权限/店铺）。
- [ ] 涉及隐私/邮件的要求已按 §3 给替代交付。
- [ ] 写操作已“预览 → 用户同意 → confirm=true”，失败未静默重试。
