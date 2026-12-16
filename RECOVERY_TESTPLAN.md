# 会话恢复层验证计划（P1-1 · #10）

> 日期：2026-09-23 · 状态：判据已预注册（本文即 #11 实现与 P1-3 验收的依据，动手前写死）
> 上游：[ARCHITECTURE.md](ARCHITECTURE.md) §3（真源契约）· §4（恢复层架构）
> 血源教训：0914 覆写事故（陈旧副本整体覆写）· 0918 定时任务不可撤销/排队任务被平台静默终止

---

## 0. 目标与范围

**目标**：验证（并驱动 #11 实现）OMA 会话恢复层在"会话中断"后能以**零丢失、不重复、可续接**的方式恢复 24h 实验循环。

**范围**：本计划只覆盖状态恢复与 orphan 任务处置；不覆盖训练本身成败（那是任务卡的事）、不覆盖真机。

## 1. 状态对象与真源裁决规则（#11 必须实现）

### 1.1 恢复涉及的状态对象

| 对象 | 真源等级 | 恢复时角色 |
|------|---------|-----------|
| `.oma/cards/{卡}/decision_log_{卡}.csv` | **真源（最高）** | 恢复后以此校对一切 |
| `.oma/experiments/{exp}/config.json` | 事实记录（exp↔taskId 绑定） | orphan 扫描的输入 |
| `.oma/loop.json` | 断点指针（advisory） | 快速定位，冲突时让位 |
| `.oma/trajectory.jsonl` | 镜像（可重建） | 只读参考，损坏则从真源重建 |
| `.oma/standalone.json` / `tune-current.json` | 模式指针 | 恢复进入模式 |
| GM 平台任务状态（`flux task info`） | **外部运行时事实** | 与本地冲突时的仲裁者 |

### 1.2 裁决规则（预注册，冲突时按序适用）

```
R-1 本地冲突：decision_log csv > experiments/config.json > loop.json > trajectory.jsonl
R-2 本地 vs 外部：flux task info 的 taskStatus 为运行时事实——
    本地以为 running 而 task info 显示 finished/failed → 以 task info 为准修正本地并走对应分支
R-3 镜像损坏不阻塞：trajectory 损坏 → 从 decision_log + experiments 重建，不判恢复失败
R-4 真源损坏 = 恢复失败：csv 损坏 → 停止自动恢复，呼叫人（lint 检出后进入修复流程）
R-5 恢复幂等：同一恢复点重复执行恢复流程 N 次，产生的本地变更完全相同（不新增行、不重复通知）
```

## 2. 恢复动作决策表（orphan 四类 + 一致）

| 本地状态 | flux task info | 恢复动作 |
|---------|---------------|---------|
| S6 轮询中（started 无 completed） | status=3 running | **接续**：重挂后台轮询（同一 taskId），从当前 iteration 续看日志 |
| 同上 | status=5 finished | **收结果**：走 S7 判定收集（model list/data keys），回填 completed |
| 同上 | status=6 failed | **失败分支**：存 error.log → 按任务卡失败分支表路由 |
| 同上 | 查无此任务 / status=6 且 startTime=None（0918 坑：排队中被静默终止） | **lost**：trajectory 记 `"event":"lost"` → 按卡分支决定重 create 或上报 |
| started 有 completed | 任意 | 非孤儿，正常走 S8 后续 |
| loop.json 指向 exp X，csv 显示 exp Y 已登记 | — | 按 R-1 以 csv 为准，修正 loop.json |

## 3. 注入式测试场景矩阵（L0 纯状态层，无 GM 依赖，立即可测）

> 方法：手工构造 `.oma/` 状态目录（含指定缺陷），启动恢复流程（#11 实现的 startup scan），断言动作与结果。

| # | 注入缺陷 | 期望 | 对应判据 |
|---|---------|------|---------|
| T1 | loop.json 指向 stage=train exp-001；csv 有 exp-001 行 outcome=待定 | 恢复进入 exp-001 续跑上下文 | R-A |
| T2 | trajectory.jsonl 有 started 无 completed，对应 experiments/exp-002/config.json gmTaskId=TASK_9 | 扫出 orphan，发起 task info 查询 | R-B |
| T3 | trajectory 整个文件损坏（乱码/截断） | 按 R-3 重建，不判失败 | R-C |
| T4 | decision_log csv 最后一行截断（半行） | lint 检出（R-4），停止自动恢复并报人 | R-D |
| T5 | csv 完好但 loop.json 落后 2 轮（陈旧指针） | 按 R-1 以 csv 修正 loop.json | R-A |
| T6 | 同一恢复点执行恢复 3 次 | 三次本地变更 byte 级一致 | R-E |
| T7 | 双会话场景模拟：恢复期间 csv 被另一写入者追加 1 行 | 写前重读后追加，无覆写、无丢行 | R-F |

## 4. 集成测试场景（L1 真实 GM 小任务；L2 全链路验收）

### L1 —— 真实任务 + 真实 kill（小预算）

| # | 场景 | 操作 | 期望 |
|---|------|------|------|
| T8 | 轮询中 kill 会话 | `flux task create/run` 一个小训练任务（≤500 iter）→ 轮询启动后 kill 会话进程 → 重启 | 恢复后 2min 内重挂轮询，任务正常收尾，S7 判定完成 |
| T9 | 任务完成后 kill | 任务 finish 后、结果收集前 kill → 重启 | 恢复识别 finished → 收模型/指标 → 回填 completed（不重跑任务） |
| T10 | 排队静默终止 | create 后不 run / 或复现 0918 排队被杀（不可强求，遇则记录） | 恢复判 lost → 按卡分支 |
| T11 | 账号额度耗尽 | 用耗尽账号发起 create | 按 flux skill 规则切换账号池下一账号，流程不中断 |

### L2 —— P1-3 硬验收（≥2h 真实长任务）

| # | 场景 | 操作 | 期望 |
|---|------|------|------|
| T12 | **kill→恢复→续跑全流程** | 真实训练任务（≥2h）运行至 ≥30min 时 kill 会话 → 重启恢复 → 任务自然跑完 → 判定回填 | 状态零丢失 + 全链闭合（见 §5 验收判据 R-*） |

## 5. 验收判据（预注册，机械可查）

| # | 判据 | 机械口径 |
|---|------|---------|
| R-A | 断点定位正确 | 恢复会话首条动作针对 csv 最新未终判行（outcome=待定） |
| R-B | orphan 全扫 | 恢复时对每个 started-无-completed 的 exp 各发起一次 task info |
| R-C | 镜像可重建 | trajectory 损坏后重建，重建内容 ⊇ decision_log 全部终判事件 |
| R-D | 真源受保护 | csv 半行 → lint `--stage register` 拒绝 + 明确报错（不静默修复） |
| R-E | 恢复幂等 | 重复恢复 3 次，`decision_log`/`loop.json`/`trajectory` 三文件 hash 不变 |
| R-F | 并发安全 | 写前重读后追加，T7 注入的外部行仍在 |
| R-G | 续接时延 | 恢复会话启动 → 重挂轮询 ≤ 120s |
| R-H | 状态零丢失（P1-3 总门） | T12 kill 前后：真源文件（csv/卡/config.json）diff 为空；轮次序号连续无缺口；exp_id 无重复 |
| R-I | 可撤销 | 后台轮询脚本 kill 后：无残留进程、无残留临时文件、重启无重复通知（0918 闸门） |

## 6. 执行顺序与依赖

```
L0（T1-T7，纯状态） → #11 实现（决策表+裁决规则+lint 挂接）
                        ↓
L1（T8-T11，小任务真 kill，≤500 iter 预算）
                        ↓
L2（T12，≥2h 长任务） = P1-3 验收 → 24h 目标第一硬门关闭
```

- L0 无预算无环境依赖，#11 开工前先跑通（判据先行）
- L1 每场景一次小任务（4 次合计预算可控，用账号池）
- T10 平台静默终止不可强求复现 → 降级为"遇则记录"，不阻塞验收

## 7. 测试前置条件

| 项 | 状态 |
|----|------|
| flux CLI 可用 + auth | 用户环境已具备（#8 结论） |
| 账号池 api_key.json | 外部运行时资产（`.trae/skills/flux-cli/api_key.json`，不 vendored——密钥不入仓） |
| 测试用任务卡 | 开一张 `P1_recovery_check` 卡（轻量，门=恢复判据本身而非训练指标） |
| `tools/decision_log_lint.py` vendored | 属 P2-#15，**提前到此**（L0 的 T4/R-D 依赖它）→ 执行序调整：#11 与 #15 首步合并 |

## 8. 本计划产出的实现需求清单（转 #11）

1. startup scan 按 ARCHITECTURE §4 顺序实现，输出"恢复报告"（扫描了什么、判了什么、动了什么）
2. 决策表（§2）与裁决规则（§1.2）逐条实现为代码
3. csv 写入改为**追加语义 + 写前重读**（禁整体覆写）
4. 后台轮询脚本带自撤销开关（kill 信号清理），满足 R-I
5. 恢复幂等（R-E）：恢复流程所有写操作先查后写
