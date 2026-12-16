# OMA v0.2 整合架构

> 定稿日期：2026-09-23 · 状态：**草案待用户确认**（确认后为本项目唯一架构真源）
> 上游文档：[INTEGRATION_PLAN.md](INTEGRATION_PLAN.md)（任务路线）· [README.md](README.md)（v0.1 叙事，P4-3 重写）
> 血源：`loop_agent/`（AGENT_SPEC v0.8 + 任务卡 + METRICS + tools，**只读，永不修改**）

---

## 0. 一句话定位与迭代叙事

**OMA v0.2 = loop agent 的安装器：壳是 OMA 的，血是 loop_agent 的。**

| 版本 | 时间 | 内容 | 验证状态 |
|------|------|------|---------|
| v0.1 | 2026 Q2 | 设计骨架（CLI + 门控 + skills 框架 + deploy 空模板） | train/tune 循环零执行；deploy 痕迹=崩溃期失败记录 |
| v0.2 | 2026 Q3（本迭代） | 注入实战验证的循环引擎 + 会话恢复层 + 24h 自主闭环 | 目标：kill-恢复验收 + 真任务多轮实跑 |

三层结构：

| 层 | 来源 | 职责 |
|----|------|------|
| 产品壳 | OMA v0.1 保留迭代 | CLI 状态机、四平台安装、阶段门控、会话恢复 |
| 自主引擎 | loop_agent 移植（vendored） | 八步循环纪律：预注册/证伪 prediction/收束语义/目标锚/考核/lint 机器门 |
| 执行手 | flux-cli 实战版（vendored） | GM 云训练、后台轮询、账号切换、服务器 play 流水线 |

## 1. 自包含原则（硬约束）

**本仓库 = 最终交付项目，必须独立可用。**所有外部资产 vendored 入仓并标注溯源；禁止引用仓库外路径。

### vendored 资产清单（P2 落地）

| 资产 | 源路径（只读） | 落点（本仓库） |
|------|---------------|---------------|
| 八步循环 spec | `loop_agent/AGENT_SPEC.md`（v0.8） | 内容拆入 `AGENTS.md`（纪律条文）+ `skills/train,tune/SKILL.md`（流程） |
| 任务卡模板 | `loop_agent/TASK_CARD_TEMPLATE.md` | `templates/task_card.md` |
| 指标体系 | `loop_agent/METRICS.md` | `templates/metrics.md`（或并入 task_card 引用） |
| 判定工具 | `loop_agent/tools/play_metrics.py` | `tools/play_metrics.py` |
| 相位诊断 | `loop_agent/tools/phase_diag.py` | `tools/phase_diag.py` |
| 登记机器门 | `loop_agent/tools/decision_log_lint.py` | `tools/decision_log_lint.py` |
| flux 实战知识 | `.trae/skills/flux-cli/SKILL.md`（Q3 版） | `skills/gradmotion/SKILL.md`（整体替换 gm 拷贝） |
| 交接件格式 | `loop_agent/EXECUTION_HANDOFF.md` | `skills/experiment-recording/SKILL.md` 内化 |

**外部运行时依赖（仅两项）**：Node ≥ 20（CLI）；`flux` CLI（训练执行，用户环境）。tools 三脚本用 python3 标准库。

**明确不迁入**：团队 lessons 库（`4_locomotion-lab_gitlab/experience/`）——留外部可选引用；xp 个人库保留但与 lessons 不合并。

## 2. 组件映射表（v0.1 → v0.2，逐组件处置）

| 组件 | v0.1 状态（审核结论） | v0.2 处置 | 验证状态标注 |
|------|---------------------|----------|-------------|
| `bin/oma.js` + `src/commands/`（9 模块） | CLI 用户实测全部可用 | **保留**；doctor 扩展 lint 调用 | [实战验证] |
| `AGENTS.md`（路由/门控） | 设计合理，未跑通全循环 | **重写**：嵌入八步循环纪律 + 红线 + 收束语义 + 目标锚 | [设计→P3 验证] |
| `skills/train` | gm 命令链（本机无 gm） | **重写**：S1-S6 流程 + flux 执行链 | [料源实战→整体 P3 验证] |
| `skills/tune` | 通用 ML val/test 语言 | **重写**：预注册 sweep + 机械判定 + 考核挂钩 | 同上 |
| `skills/gradmotion` | gm 拷贝且删了实战教训 | **整体替换**为 flux 实战版 | [料源实战] |
| `skills/experiment-analysis` | 假路径（脚本零存在） | **重写**：vendored play_metrics（M1-M9）+ phase_diag | [料源实战] |
| `skills/experiment-recording` | 旧 lab 布局路径 | **重写**：decision_log csv 真源 + lint + 卡归档 | [料源实战] |
| `skills/requirement/design/implement` | 通用 ML 倾向 | **轻改**：机器人 RL 化 + 对接开卡序列 | [设计] |
| `skills/deploy` | Q2 崩溃期产物 | **已删除**（2026-09-24 用户决定：当前硬件不足以让 AI 控制真机，真机操作由人完成）——出循环改为"人工真机验证：人操作 + AI 数据分析（walk_diag 模式）" | 已移除 |
| `skills/consolidate` | 结构真实 | 保留，对接 xp/沉淀钩子 | [设计] |
| `skills/evaluate` | 已废弃（README 声明） | 不动 | — |
| `templates/deploy-tests/`（8 类） | NotImplementedError 空壳 | **已删除**（随 deploy skill 一并移除，2026-09-24） | 已移除 |
| `templates/*.md` | 模板真实可用 | 保留 + 新增 task_card.md | [模板] |
| `tools/`（新目录） | 无 | **新增**：三脚本 vendored | [料源实战] |
| `configs/cursor-skill-meta.json` | 真实 | 保留，P4 补新 skill 描述 | [设计] |

## 3. 状态文件与单一真源契约

### 3.1 真源分层（整合红线，防覆写事故 2.0）

> 路径均为**工作区相对路径**（D7：工作区 = `oma-runs/{任务名}/`，非本仓库；以下 `.oma/` 指当前任务的）

| 文件 | 角色 | 写入者 | 门 |
|------|------|--------|-----|
| `.oma/cards/{卡名}/decision_log_{卡名}.csv` | **唯一轮次真源**（S4 登记 / S8 回填） | train/tune skill | `decision_log_lint --stage register/backfill` **硬门**（doctor 集成） |
| `.oma/cards/{卡名}/TASK_CARD.md` | 任务卡（§0 总目标锚/门阈值/失败分支） | 开卡时建，收束时更新 | 卡模板强制字段 |
| `.oma/loop.json` | 断点指针（lap/stage/exp_id/hypothesis） | 每次进 skill upsert | 恢复层读取 |
| `.oma/experiments/{exp_id}/` | 执行包与产物（config.json / create-train.json / results.json） | S5-S7 | config.json 在 create 前写入（crash-recoverable） |
| `.oma/trajectory.jsonl` | **降级为事件流镜像**（可由 decision_log+experiments 重建） | 各 skill append | 无门（非真源） |
| `.oma/leaderboard.json` / `best.json` | tune 输出（部署门依赖） | tune | 保留 v0.1 语义 |
| `~/.oma/`（xp） | 个人经验库（可选） | xp 命令 | 与团队 lessons 不合并 |

### 3.2 八步循环 ↔ OMA 阶段融合

| 步 | loop_agent 条文 | OMA 落点 |
|----|----------------|---------|
| S1 检索 | lessons_index 检索 + 命中记录 | `oma xp index` + 外部 lessons 可选；命中写 decision note |
| S2 假设 | 可证伪 prediction + 目标锚声明 | train skill Phase 0 提案模板（**无 prediction 不出提案**） |
| S3 预注册 | 门/阈值/失败分支动手前写死 | 任务卡 §2 + 失败分支表（模板强制） |
| S4 登记 | decision_log 行 + source + lint register | csv 追加（写前重读盘面）+ lint 硬门 |
| S5 执行配置 | 执行包（diff/命令/play 协议/产物路径） | `.oma/experiments/{exp}/` 执行包 |
| S6 执行 | flux 全链 + ≤15min 轮询 + 账号切换 | gradmotion skill（flux 实战版） |
| S7 判定 | play_metrics M1-M9 机械判定 + phase_diag 归因 | `tools/` 脚本；边界透明标注 |
| S8 回填 | outcome 回填 + lint backfill + 沉淀钩子 + 反事实自查 | csv 回填 + consolidate 触发 |

**移植的纪律条文（AGENTS.md 重写内容骨架）**：红线三条（上真机呼叫人 / reward 结构性新增不偏离卡面 §0 / 预算不设限+账号切换）；收束语义四级（预算收束 / 未达标单点 / owner-tolerance / 证伪须证据广度+单调性论证）；目标锚+漂移标记+连续 2 轮越界复核门；存在性结论证据广度门槛；框架反思触发器；考核 §7.2（命中率口径+降级后果）。

## 4. 会话恢复层架构（P1 主攻，24h 瓶颈）

**启动扫描顺序**（AGENTS.md STARTUP PROTOCOL 重写核心）：

```
standalone.json 存在? → standalone 模式
→ loop.json → 断点续跑本轮（lap/stage/exp_id/hypothesis）
→ tune-current.json → tune 会话恢复
→ trajectory.jsonl 扫 "started" 无 "completed/failed" 的 orphan
→ 逐个 flux task info → Running:接轮询 / Completed:收结果 / Failed:走失败分支 / 丢失:记 lost
```

**24h 运行形态**：主会话后台轮询脚本（0918 验证模式）+ 断点恢复 + 账号额度自动切换（flux skill 规则）。

**可撤销性前置闸门**（0918 教训）：任何周期性自动化创建前，必须先验证可 kill、可删除、失败会话不残留噪音。

**验收门（P1-3）**：运行中 kill 会话 → 重启 → 状态零丢失续跑 GM 任务。

## 5. CLI 演进（最小改动）

| 命令 | v0.2 变化 |
|------|----------|
| setup/go/status/log/xp/index/search/extract | **不变**（用户实测全部可用） |
| doctor | 扩展：+ decision_log lint 调用（register/backfill 两档）+ cards 目录完整性检查 |
| （新增无命令） | tools 三脚本由 skill 直接 `python3` 调用，不进 CLI |

## 6. 验证状态标注规范（诚实性制度）

每个 skill 头部与 README 组件表必须带三档标注之一：
- `[实战验证]` — 在真实任务上跑通过（注明来源战役，如 F1_min_reward cut00-07）
- `[运行时待验]` — 代码完整、待 P1/P3 验收
- `[设计未验证]` — 仅设计（真机验证环节即此档：人操作，AI 分析）

v0.2 禁止出现无标注组件；README 不得声称未验证能力。

## 7. 非目标（明确不做）

1. 不修改 `oh-my-algorithm/` 外任何文件（loop_agent/.trae/4_locomotion-lab 等全部只读）
2. 不做团队多用户协作与真源合并（个人使用场景）
3. 不自动化真机操作（红线①；demo 只引用既有 0921 数据）
4. xp 库与团队 lessons 不合并
5. 不自动化真机操作（红线①；deploy skill 已删——真机由人操作，AI 只做数据分析与 sim↔real 对齐）

## 8. 关键架构决策（已定，可否决）

| # | 决策 | 理由 |
|---|------|------|
| D1 | 自包含 vendoring（所有外部资产入仓） | 最终交付=本仓库独立可用；用户约束"只改本路径" |
| D2 | decision_log csv 唯一真源 + lint 硬门进 doctor | 0914 覆写事故既得教训；机器门优先哲学 |
| D3 | 主平台 = claude-code（codex/cursor 适配保留不优先） | 个人使用+竞赛场景；资源集中 |
| D4 | deploy/8 模板**删除**（原定后置重写，2026-09-24 升级为删除） | 当前硬件不足以让 AI 控制真机（用户决定）；真机环节=人操作+AI 分析（walk_diag 模式）；循环出口门（best.json）保留，指向人工真机验证 |
| D5 | trajectory.jsonl 降级镜像 | 消除双真源；可重建 |
| D6 | 新增 `tools/` 目录收三脚本 | skill 直接调用，保持零依赖原则 |
| D7 | **任务工作区分离**（2026-09-24 用户确认） | 执行不在源码仓库：每任务独立目录 `oma-runs/{任务名}/`（代码基座独立 clone + `.oma/` 状态 + `oma setup -p claude-code` 注入 CLAUDE.md/skills）；oh-my-algorithm 只承担构建。收益：失败隔离、整目录归档=证据包、代码分支隔离（GM codeUrl 指各任务分支）、OMA 升级与在跑任务解耦。源码仓库内 `.oma/`（T8）降级为开发期验收证据，随仓库归档不再增长 |
