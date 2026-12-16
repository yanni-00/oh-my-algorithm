# 任务卡：P1_recovery（会话恢复层验收）

> RECOVERY_TESTPLAN.md §7 预置卡：本卡不追求训练指标，门=恢复判据本身。
> 日期：2026-09-23 · 状态：active

## 0. 身份

- 适用问题模式：验证 `oma resume` / `oma decision` 恢复链在真实 GM 任务 + 会话中断下**零丢失、不重复、可续接**
- **总目标硬约束**：L1（T8-T11 小任务）+ L2（T12 长任务 kill→恢复→续跑）全过；训练本身只需正常完成出模型
- 代码基座：`yanni-00/x1-training` main 分支（S6 执行链复用，x1_dh_stand 任务）
- code repo：https://github.com/yanni-00/x1-training.git

## 1. 指标集

无训练指标门；判定对象 = 恢复判据 R-A~R-I（出处 RECOVERY_TESTPLAN.md §5）
- 附带观察项：任务产出 model_*.pt 存在（GM 只在正常完成时上传模型——flux skill 已验证知识）

## 2. 判定门（预注册）

| 门 | 判据 | 通过标准 |
|----|------|---------|
| L1 门 | T8-T11 | 各场景处置正确（接续/收结果/失败分支/lost/账号切换） |
| L2 总门 | T12 R-H | kill 前后真源 diff 为空；轮次序号连续；exp_id 无重复 |
| 续接门 | R-G | 恢复→重挂轮询 ≤ 120s |
| 可撤销门 | R-I | 轮询脚本 kill 后无残留进程/文件/重复通知 |

## 3. config 触点

| 改动 | 位置 | 说明 |
|------|------|------|
| GM 任务创建 | `.oma/experiments/exp-*/create-train.json` | 标准模板，--max_iterations 控制（T8=500，T12=全量） |
| 无代码改动 | — | 本卡不训练新结论，代码基座固定 main |

## 4. 失败分支表（预注册）

| 症状 | 判定 | 下一步 |
|------|------|--------|
| 任务 create/run 失败 | exit≠0 | 按返回码处置（2=参数/4=权限/1=网络重试）；账号额度耗尽→切池 |
| 任务 failed | status=6 | 存 error.log，记 failed 事件，重 create 一次（上限 2 次） |
| 任务被静默终止 | status=6 且 startTime 空 | 记 lost，重 create（0918 坑） |
| 恢复后重挂轮询失败 | flux 不可用 | 需人工重试（R-I 场景记录） |
| csv 真源损坏 | lint 拒绝 | 停止自动恢复呼叫人（R-4） |

## 5. 训练预算

- L1：4 次 ≤500 iter 小任务（账号池）
- L2：1 次全量任务（≥2h）
- 用户已授权（2026-09-23）

## 6. 执行协议

- 轮询：`tools/poll_task.sh <taskId>`（后台运行，主会话模式）
- kill 时点：任务 running ≥30min（T12）或 ≥5min（T8），由会话内明确告知
- 恢复入口：会话重启后执行 [RUNBOOK_RECOVERY.md](../../RUNBOOK_RECOVERY.md)

## 7. 沉淀钩子

- [ ] lesson 候选：恢复层真实可用性结论（L1/L2 通过与否及坑）
- [ ] 本卡更新：发现的恢复盲区 → RECOVERY_TESTPLAN 增补场景
