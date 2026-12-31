# ulolo-skills

**把户外活动组织与多平台内容运营的「日常活儿」，变成 AI 助手能照着做的技能。**

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Skills](https://img.shields.io/badge/skills-16%20ready-brightgreen.svg)](#技能矩阵)
[![Connector](https://img.shields.io/badge/connector-ulolo--mzg%201.11.0-green.svg)](connectors/ulolo-mzg/README.md)

---

## 这套技能解决什么问题

做户外俱乐部、活动报名、团建策划，或者一个人管几个自媒体账号的人，每天卡在三件事上：

1. **同一件事重复做，但每次说法都不一样。** 写活动帖、发小红书、回客户问价、导出当天报名名单——每样都有隐形的固定口径，靠人记、靠人盯，新人接手就掉质量。
2. **AI 会写漂亮话，但不知道你的规矩。** 它不知道你的退款政策不能乱承诺、不知道报名名单不能带手机号、不知道发布前必须先校验再查重。通用助手给的是"看起来能用"的答案。
3. **工具很多，串不起来。** 账号、素材、校验、发布、回查是五个动作，人要自己记住顺序。

这套技能干的事：**把「顺序、边界、口径」写成 AI 能执行的 SOP**，让它在你的规矩内把一件完整的事做完——而不是给你一段需要你二次加工的文本。

---

## 技能矩阵

状态口径：**已就绪**＝`core/skills/` 中可直接使用，当前版本 2.0.0。16 个全部落地，仓里不放设计稿或空壳。

| 域 | 技能 | 做什么 | 依赖连接器 | 状态 |
|---|---|---|---|---|
| 内容生产 | `outdoor-post-builder` | 零散线路信息 → 11 章节中英双语活动帖 + 行程费用报名话术 + 多平台短文案 | 否 | 已就绪 |
| 内容生产 | `social-copy-multi` | 一稿多投改写：事实卡锁定 + 六平台规格（小红书/抖音/视频号/朋友圈/公众号/微博），逐版回核 | 否 | 已就绪 |
| 内容生产 | `poster-brief` | 海报 / 封面 brief：尺寸用途、三级信息层级、主视觉四要素、验收清单（有生成能力则出图） | 否 | 已就绪 |
| 客户与订单 | `outdoor-daily-ops` | 门店日常运营总入口：团期巡检、今日报名、待办聚合、导出、封面素材、早鸟价、虚拟报名、成团 | 是 | 已就绪 |
| 客户与订单 | `outdoor-customer-service` | 四类工单分诊（咨询/退款/改期/投诉）+ 只读取证 + 退款口径表 + 四段话术；退款审批交后台人工 | 是（只读） | 已就绪 |
| 商品与活动 | `ulolo-team-building-planner` | 需求诊断 → 2–3 套方案对比、流程表、破冰游戏、预算、安全预案、通知文案 | 否 | 已就绪 |
| 商品与活动 | `outdoor-activity-launch` | 团期票档 → 早鸟价（含按批次回滚）→ 三规格素材 → 封面 → 成团，配 12 项上线自查与回滚矩阵；新建活动本体仍在后台 | 是（写） | 已就绪 |
| 自媒体矩阵 | `mzg-publish-sop` | 发布全流程：账号 → 字段 → 素材 → 校验 → 查重 → 试运行 → 确认发布 → 回查 | 是 | 已就绪 |
| 自媒体矩阵 | `mzg-account-matrix` | 账号/分组/宿主/代理盘点、发布时段、五维人物画像、常用地点、建场、登录态巡检与掉线处置 | 是（写） | 已就绪 |
| 数据与报表 | `daily-report` | 经营日报（七段）与周报（环比 + Top/Bottom + 发布产出），只读取数、缺口明示 | 是（只读） | 已就绪 |
| 数据与报表 | `data-reconcile` | 对账与异常分诊：三张对照表逐单比对 + 发布失败决策树，输出带单号的差异清单 | 是（只读） | 已就绪 |
| 通用办公 | `meeting-notes` | 会议纪要三层结构（发言归属 / 编号决议 / 六要素行动项）+ 三版分发稿 | 否 | 已就绪 |
| 通用办公 | `doc-builder` | 四段式文档（问题—判断—动作—验收）、SOP 与对外文书骨架、语言纪律与自检 | 否 | 已就绪 |
| 通用办公 | `sheet-analyst` | 先定口径 → 八项体检 → 口径对齐 → 四步异常定位 → 结论/证据/动作汇报 | 否 | 已就绪 |
| 通用办公 | `deck-builder` | 一句话主张 + 故事线 + 页数预算 + 逐页卡片（结论式标题/三要点/证据/口播） | 否 | 已就绪 |
| 通用办公 | `email-composer` | 五级语气、主题即结论的邮件骨架、四阶催办、通知模板、发送前检查 | 否 | 已就绪 |

> 16 个技能**全部已就绪**，不放空壳。通用办公五件套、一稿多投、海报 brief、团建策划不依赖连接器，克隆下来即可用；其余技能接入优啰连接器后生效，写操作默认仅预览、二次确认才落库。

---

## 它交付什么样子

不是一段要你再加工的文字，是一份有结构的结论。两个场景：

**有人要退款** → `outdoor-customer-service`

先给口径（谁的原因 × 进行到哪一步），再给话术：

| 场景 | 口径 | 理由 |
|---|---|---|
| 未成团被取消 | 全额退，优先给改期 | 未提供服务，收钱无据 |
| 恶劣天气官方取消 | 全额退或免费改期 | 不可归责于客户 |
| 客户个人原因，出行前 ≥ 规则时限 | 按页面规则退，能改期先推改期 | 规则已公示 |
| 客户个人原因，临期 | 按规则扣损，说明扣的是已发生成本 | 车、导、票钱已经花了 |
| 已出行后投诉 | 不现场定责，转人工 | 需事实核查 |

话术按四段走：共情（说具体的事，不说"理解您的心情"）→ 事实（只写查证过的）→ 方案（给两个选项，不给单选题）→ 下一步（时间 + 责任人 + 渠道）。**退款金额从不现场答应**——连接器里没有退款审批接口，技能只负责判断与话术，审批在后台人工。这是有意的边界，不是能力缺失。

**出今天的日报** → `daily-report`

固定七段：一句话结论 / 关键数字 / 异常 / 发布情况 / 今日待办 / 明日重点 / 数据缺口。数字必须带口径——写"报名 32 人（去重后 29，3 人重复提交）"，不写"报名 32 人"；接口没给的数据列进「数据缺口」，不估算、不推断。

---

## 为什么只有 16 个

不是没想过多做，是刻意收住的。一条判定标准：**这个技能能不能在没人盯着的情况下把一件事做完，并且做完之后能验收。**

因此砍掉的：通用"文案助手"（好坏无法判定）、通用"数据分析"（口径取决于业务，通用化只会产出废话）、"旅游攻略"（无边界，可以无穷尽）。

留下的 16 个有三个共同点——各自对应一件**有明确开始、明确结束、明确验收判据**的日常活儿；这件事在我们自己的店每天真的在做；做完的产物是**能直接交出去的东西**，不是待办清单。

同一标准也解释了为什么写操作技能只占 3 个：写错比写不出更贵。所有写操作默认仅预览、二次确认才落库、批量必须留回滚批次号，并且每个写动作后用只读工具回读确认真落了库——不以接口返回 200 作为完成判据。

---

## 30 秒上手

### 方式一：任意能读 `SKILL.md` 的助手（Cursor / Claude / 其他）

```bash
git clone https://github.com/Tanj0304/ulolo-skills.git
cd ulolo-skills
node build/build.mjs --platform generic
```

产物在 `dist/generic/skills/`，把它加入宿主读取技能的路径即可。

> 为什么要构建：`core/` 是源稿，里面的连接器接入方式、凭据位置用 `{{...}}` 占位，由平台词典注入。直接用源稿会看到未渲染的占位符。

### 方式二：Trae

```bash
node build/build.mjs --platform trae
node build/zip.mjs --platform trae
```

产物 `dist/trae/` 下两个包，zip 根即插件根（`package.json` / `.trae-plugin/plugin.json` / `assets/` / `skills/`）：

| 包 | 内容 | 连接器 |
|---|---|---|
| `ulolo-outdoor-ops-<version>.zip` | 户外运营十一技能（活动帖、一稿多投、海报 brief、团建、客服、上线自查、账号矩阵、日常 SOP、日报、对账、发布 SOP） | 需要 |
| `ulolo-office-kit-<version>.zip` | 通用办公五技能（纪要、文档、表格、演示、邮件） | 不需要 |

导入 Trae 的插件目录即可；需要连接器时也可按 `connectors/ulolo-mzg/mcp.template.json` 在 MCP 设置里手配。

### 方式三：WorkBuddy

```bash
node build/build.mjs --platform workbuddy
node build/zip.mjs --platform workbuddy
```

产物 `dist/workbuddy/` 下 18 个 zip（16 技能 + 连接器 + 专家），每个 zip 顶层是与资产同名的目录，按开放平台要求逐个提交：

| zip | 内容 |
|---|---|
| `mzg-publish-sop.zip` 等 16 个 | 单个技能（`SKILL.md` + 附带模板） |
| `ulolo-mzg-connector.zip` | 连接器（`connector-meta.json` / `token-schema.json` / `mcp.json` / 图标 / 内嵌技能） |
| `outdoor-activity-expert.zip` | 专家（`.codebuddy-plugin/plugin.json` / 人设 / 头像 / 内置技能） |

连接器的 `mcp.json` 已写真实服务地址，凭据只需按 `token-schema.json` 里的 `MZG_API_KEY` 填一次。

### 方式四：豆包

```bash
node build/build.mjs --platform doubao
```

`dist/doubao/<包名>/` 每个目录就是一个可上传工程（`plugin.json` + `project.json` + 图标 + `skills/`）；连接器包另含 `mcp.json` 与授权声明。`plugin.json` 里的 `id` 是平台分配的 `resourceId`，**不要手改**，否则上传后对不上已有条目。

---

## 连接器 `ulolo-mzg`

技能里带 `mzg_` 前缀的工具，都由「媒掌柜发布助手」MCP 连接器提供。

- **能力与权限清单**：[`connectors/ulolo-mzg/README.md`](connectors/ulolo-mzg/README.md)
- **全部工具与读写分级**：[`connectors/ulolo-mzg/tools.md`](connectors/ulolo-mzg/tools.md)
- **接入模板**：[`connectors/ulolo-mzg/mcp.template.json`](connectors/ulolo-mzg/mcp.template.json)
- **服务地址**：`https://mcp.youluo.live/mcp/ulolo-mzg`（streamableHttp）

### 拿一把 Key

技能不是魔法，写操作必须落到你自己的店铺数据上。Key 由店铺管理员在媒掌柜后台自助签发：

1. 后台「设置 → API Key」新建 **商户级** Key；
2. 权限勾选 `merchant:mzg:open`（需要建场再加 `merchant:mzg:provision`）；
3. 明文只在创建时返回一次，填进宿主的凭据设置，**不要贴进对话**。

租户隔离由 Key 本身决定：一把 Key 只能动它所属店铺的数据，跨店一律按「不存在」处理。

---

## 项目介绍与边界

优啰户外（湖北优啰科技有限公司）在做一套户外活动组织与多租户 SaaS 系统。这套技能是我们**日常自己在用**的作业规范，抽掉了门店专属信息后开源。

**开源的范围**：

- ✅ 技能文本、SOP、模板、判定口径
- ✅ 连接器的工具定义、权限说明、接入模板
- ✅ 构建与门禁脚本（把一份源稿产出多平台包的整套流程）

**不开源的范围**：

- ❌ 业务后端、数据库迁移、生产配置
- ❌ 运维类技能（发布、回滚、SQL 执行、服务器巡检）
- ❌ 任何真实凭据、商户数据、客户个人信息

换句话说：**给你「怎么做」，不给「我们的机器」**。技能可商用、可改、可再分发；连接器所连的生产服务与数据不在本许可的授权范围内，用服务请按正常商业流程接入。

---

## 联系方式

- 问题与建议：GitHub [Issues](https://github.com/Tanj0304/ulolo-skills/issues)
- 用法交流：GitHub [Discussions](https://github.com/Tanj0304/ulolo-skills/discussions)
- 镜像仓：Gitee [tanj0304/ulolo-skills](https://gitee.com/tanj0304/ulolo-skills)（国内访问更快；Issue 请统一提到 GitHub，两边共用一个待办池）
- 商务与接入咨询：在 [Issues](https://github.com/Tanj0304/ulolo-skills/issues) 里开一条并标注 `commercial`；能力与限制见 [开放技能页](https://www.youluo.live/open/)
- 官网：<https://www.youluo.live>

提安全问题时请不要开公开 Issue，走 [`SECURITY.md`](SECURITY.md)。

---

## 许可与商标

代码与文档均以 [Apache-2.0](LICENSE) 授权，附 [NOTICE](NOTICE)。

`ulolo`、`优啰户外`、`媒掌柜` 是湖北优啰科技有限公司的商标。你可以自由使用和修改本仓内容，但**不要在衍生分发中暗示官方背书或合作关系**。

---

## 参与

新增一个技能的最小步骤、字段约定、门禁要求见 [`CONTRIBUTING.md`](CONTRIBUTING.md)。提交前请本地跑：

```bash
node build/check.mjs
```

四项基础门禁（脱敏 / 宿主词隔离 / 占位符完整性 / frontmatter 与 manifest 一致性）＋ 第五项 **G5 能力对账**（技能声明的工具必须是连接器真实注册的工具，读写分级也不能错）全绿才提 PR。

G5 不是摆设：它上线当天就抓出 10 处真实缺陷——2 个技能漏声明实际会调的工具，8 处把只读工具声明成了写工具。这类错误光看文本看不出来，只有拿连接器源码生成的真值去比才会暴露。
