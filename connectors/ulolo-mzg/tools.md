# ulolo-mzg 连接器工具清单

> 版本 1.11.0（MCP streamableHttp）｜服务地址 `https://mcp.youluo.live/mcp/ulolo-mzg`
> 本文件由连接器源码 `src/tools/*.ts` 的 `server.registerTool` 定义生成，共 **53** 个工具（只读 33 / 写 20）。
> 读写级别以服务端 title 的显式标注为准；未标注的按只读处理（写工具按惯例会写明“写操作，默认仅预览”）。

## 鉴权前提

- 必须使用**商户级** API Key（`keyType=mzg_open`，权限含 `merchant:mzg:open`），请求头 `X-API-Key`。
- 平台级 Key 或携带 `X-Mer-Id` 会被拒绝（业务码 15025）。
- 写工具还需服务端开关：核心写 `MZG_MCP_ENABLE_WRITE=true`，户外写 `MZG_MCP_ENABLE_OUTDOOR_WRITE=true`，渲染 `ULOLO_MZG_OPEN_RENDER_ENABLED=true`，建场 `ULOLO_MZG_OPEN_PROVISION_ENABLED=true`。
- 发现阶段先调 `mzg_whoami` 确认 `keyType` 与 `perms`，再调其它工具。

## 只读（33）

| 工具 | 用途（服务端 title） | 模块 |
|---|---|---|
| `mzg_account_groups` | 账号分组及组内账号 | `accountGroups` |
| `mzg_accounts` | 发布账号列表（脱敏） | `accounts` |
| `mzg_audio_selectable` | 可选音频列表（只读） | `audioSelectable` |
| `mzg_channel_status` | 接口直发通道状态（只读） | `channelStatus` |
| `mzg_check_similarity` | 发布前相似度查重（无副作用） | `checkSimilarity` |
| `mzg_dry_run` | 发布试运行（不建任务、不占配额） | `dryRun` |
| `mzg_hosts` | 本机发布宿主列表（只读） | `hosts` |
| `mzg_material_folders` | 素材目录列表（只读） | `materialFolders` |
| `mzg_materials` | 素材列表（只读） | `materials` |
| `mzg_outdoor_activity_detail` | 户外活动只读详情 | `outdoorActivityDetail` |
| `mzg_outdoor_activity_list` | 户外活动只读列表 | `outdoorActivityList` |
| `mzg_outdoor_audit` | 户外活动只读审计（统一入口） | `outdoorAudit` |
| `mzg_outdoor_popular_activities` | 户外热门活动排行（只读） | `outdoorPopularActivities` |
| `mzg_outdoor_preflight` | 户外写操作预检（无副作用，判断能否自动完成） | `outdoorPreflight` |
| `mzg_outdoor_signup_export` | 报名名单脱敏导出（只读） | `outdoorSignupExport` |
| `mzg_outdoor_today_todos` | 今日待处理事项聚合（只读） | `outdoorTodayTodos` |
| `mzg_ping` | 媒掌柜接口探活与工具清单 | `ping` |
| `mzg_probe_login` | 探测账号登录态（真实预检） | `probeLogin` |
| `mzg_provision_batches` | 建场批次列表（只读） | `provision` |
| `mzg_provision_detail` | 建场批次详情（只读） | `provision` |
| `mzg_proxies` | 代理列表（只读） | `proxies` |
| `mzg_publish_metrics` | 按日期批量取发布指标（只读） | `publishMetrics` |
| `mzg_publish_records` | 发稿记录分页（只读） | `publishRecords` |
| `mzg_publish_task_stats` | 发布任务状态统计（只读） | `publishTaskStats` |
| `mzg_publish_tasks` | 发布任务分页（只读） | `publishTasks` |
| `mzg_render_preview` | 渲染同步预览（只读，不建任务） | `renderPreview` |
| `mzg_render_task` | 查询渲染任务（只读） | `renderTask` |
| `mzg_render_templates` | 渲染模板列表（只读） | `renderTemplates` |
| `mzg_schema_fields` | 发布字段 schema 与平台约束 | `schemaFields` |
| `mzg_task_status` | 发布任务详情（只读） | `taskStatus` |
| `mzg_topics_check` | 话题校验与候选查询（只读） | `topicsCheck` |
| `mzg_validate_publish` | 发布前校验（不落库） | `validatePublish` |
| `mzg_whoami` | 当前 API Key 身份与权限 | `whoami` |

## 写（20）

> 写工具默认仅预览，需明确确认后才落库（`confirm=true` 一类的二次确认参数由各工具定义）。

| 工具 | 用途（服务端 title） | 模块 |
|---|---|---|
| `mzg_account_update` | 更新账号属性：发布时段/人物画像/常用地点（写操作，需二次确认） | `accountUpdate` |
| `mzg_material_folder_create` | 新建素材目录（写操作） | `materialFolderCreate` |
| `mzg_material_folder_delete` | 删除素材目录（写操作，需二次确认） | `materialFolderDelete` |
| `mzg_material_folder_update` | 更新素材目录（改名/移动，写操作，需二次确认） | `materialFolderUpdate` |
| `mzg_outdoor_activity_content_update` | 活动正文/价格局部更新（写操作，默认仅预览） | `outdoorActivityContentUpdate` |
| `mzg_outdoor_cover_process` | 户外活动封面图处理（写操作，需二次确认） | `outdoorCoverProcess` |
| `mzg_outdoor_early_bird_rollback` | 户外早鸟价按批次回滚（写操作，需二次确认） | `outdoorEarlyBirdRollback` |
| `mzg_outdoor_early_bird_set` | 户外早鸟价批量设置（写操作，默认仅预览） | `outdoorEarlyBirdSet` |
| `mzg_outdoor_group_category_write` | 团期票档增量写入（写操作，默认仅预览） | `outdoorGroupCategoryWrite` |
| `mzg_outdoor_group_form` | 团期成团/刷新团期状态（写操作，需二次确认） | `outdoorGroupForm` |
| `mzg_outdoor_group_update` | 团期字段局部更新（写操作，默认仅预览） | `outdoorGroupUpdate` |
| `mzg_outdoor_group_virtual_signup_rollback` | 团期虚拟报名人数按批次回滚（写操作，需二次确认） | `outdoorGroupVirtualSignupRollback` |
| `mzg_outdoor_group_virtual_signup_set` | 团期虚拟报名人数设置（写操作，默认仅预览） | `outdoorGroupVirtualSignupSet` |
| `mzg_outdoor_material_process` | 户外活动素材三规格处理（写操作，需二次确认） | `outdoorMaterialProcess` |
| `mzg_provision_create` | 批量建场：生成指纹浏览器环境与账号（写操作，需二次确认） | `provision` |
| `mzg_publish` | 提交发布（写操作，需二次确认） | `publish` |
| `mzg_render_task_create` | 创建渲染任务（写操作，需二次确认） | `renderTaskCreate` |
| `mzg_task_cancel` | 取消/清理发布任务（写操作，需二次确认） | `taskOps` |
| `mzg_task_retry` | 重试发布任务（写操作，需二次确认） | `taskOps` |
| `mzg_upload` | 上传素材（写操作） | `upload` |
