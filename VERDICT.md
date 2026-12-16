# VERDICT — P1 恢复层验收记录（T8-T12）

> RUNBOOK_RECOVERY.md 「验收记录落点」：kill 时刻 / 恢复时刻 / 判据逐条结果由 Claude 在测试过程中维护。
> 所有数值均带出处；不可测项明示。

## T8 — 会话 kill 小任务（500 iter）

### 时间线

| 事件 | 时刻 | 出处 |
|------|------|------|
| GM 任务启动 | 2026-09-23 16:30:50 | `flux task info --task-id TASK_20260923_132` → taskBaseInfo.startTime |
| 轮询#1 挂载 | 16:37:27 | `.oma/poll_TASK_20260923_132.log:1` |
| kill 前最后已知 | 16:37:32 · status=3 | 同 log:2 |
| 会话被 kill | 时刻无记录，不可测 | — |
| 恢复会话首条命令 | 无时间戳，不可测 | 本会话（oma resume） |
| 重挂轮询#2 | 16:41:23 | 同 log:3 |
| 恢复后首查 | 16:41:28 · status=3 | 同 log:4 |

### 判据逐条（RECOVERY_TESTPLAN.md §5）

| 判据 | 结果 | 依据 |
|------|------|------|
| R-A 断点定位 | ✓ | resume 报告「断点 lap 1 · stage train · exp-20260923-001」；decision_log 唯一未终判行 exp-20260923-001 outcome=待定 |
| R-B orphan 全扫 | ✓（修复后） | 首跑误报「flux CLI 不可用」（盲区 #1）→ 人工仲裁 status=3；修复后复跑报「接续: 重挂后台轮询 · 平台状态 3 (running)」「恢复结论 auto-recoverable」 |
| R-E 恢复幂等 | ✓（2 次） | 两次 resume 均 dry-run 未修改任何文件（16:40 首跑 + 修复后复跑） |
| R-G 续接时延 | 部分可测 | 唯一可测锚点=重挂 16:41:23；用户输入时刻与会话首命令时刻均无时间戳。kill 前最后已知 16:37:32 → 重挂 = 3m51s（含人工重启间隔） |
| R-H 状态零丢失 | ✓ | decision_log 1 行未变（真源只读）；trajectory.jsonl 1 行 started；loop.json lap1/train 与 csv 未终判行一致；resume 裁决「无冲突」 |
| R-I 可撤销 | 未触发 | 轮询进行中；任务完成后 kill 轮询再判 |

### 盲区 #1（T8 发现）

- 现象：oma resume 对 orphan 判 `manual`——「查询失败: flux CLI 不可用——需人工 flux task info」
- 实际：flux CLI 可用（`which flux` → `/e/nodejs/flux`，`E:\nodejs\flux.cmd` 存在）；人工执行成功，taskStatus="3"
- 根因：`src/commands/resume.js:135` `execFileSync('flux', ['task','info','--task-id',…])` 在 Windows ENOENT——flux 以 .cmd 安装（npm 全局），execFileSync 无 shell 解析不了 .cmd → `resume.js:142` 把 ENOENT 误报为「flux CLI 不可用」
- 修复（2026-09-23，用户授权）：queryTask 在 win32 经 `cmd.exe /d /s /c` 中转调用 flux。实测依据：Node v20.15.1 下直接 `execFileSync('flux.cmd', …)` EINVAL；cmd.exe 中转返回 status=3。修复后复跑 resume →「接续: 重挂后台轮询（同一 taskId）· 平台状态 3 (running)」恢复结论 auto-recoverable
- 处置：按实际状态走 decision 表 attach 分支——第二节重挂轮询（同一 taskId TASK_20260923_132）✓ 16:41:23
- 影响面：T9-T12 若不修复，resume 的 flux 仲裁在 Windows 上将全部误报 manual → 已修复

### 任务收口（第四节，待任务完成后回填）

- [ ] `flux task model list --task-id TASK_20260923_132 --limit 5` → model_*.pt
- [ ] `node bin/oma.js decision backfill --card P1_recovery --exp-ref exp-20260923-001 --outcome 命中 --data '{…}'`
- [ ] trajectory 追加 completed 事件 + loop.json lap 更新
