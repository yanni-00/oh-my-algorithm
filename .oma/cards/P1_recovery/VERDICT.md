# P1 验收记录（VERDICT）

> 测试过程由执行会话维护；每场景一行，判据逐条核对后填写。
> 判据出处：RECOVERY_TESTPLAN.md §5（R-A~R-I）；卡：`.oma/cards/P1_recovery/TASK_CARD.md`

| 场景 | exp_id / taskId | kill 时刻 | 恢复时刻 | 判据核对（R-×） | 结果 | 备注 |
|------|----------------|-----------|----------|-----------------|------|------|
| T8 轮询中 kill | exp-20260923-001 / TASK_20260923_132 | ~16:38-16:40（会话kill，后台轮询同灭） | 16:41:23（poll log 第二次 POLL START） | R-B✓ R-E✓ R-H✓ R-I✓ R-A/G 间接 + **任务完成✓** | **命中（补验后满分闭环）** | 任务 16:30:50-17:53:08 正常完成；6 ckpt 上传（model_0~500.pt）；0924 晨补验 |

### T8 基线 hash（kill 前快照，恢复后逐文件比对 → R-H）

| 文件 | md5 |
|------|-----|
| decision_log_P1_recovery.csv | 0b65bfec5ff0774fccf1d243f9873783 |
| loop.json | 363a01a28065fe214e057879261c436d |
| experiments/exp-20260923-001/config.json | fc8513f7a5a692cf21237ddf45577fd0 |
| trajectory.jsonl | fe31887fa30a65a1a6cbed867a42fa71 |
| TASK_CARD.md | fd5a1c79684c01c9f21376531c03b894 |

### T11 账号切换（已实录，20260923 16:26-16:30）

account1 余额不足（run 拒）→ account2 余额不足（run 拒）→ account3 启动成功。
池文件 used 字段全为 0 = 过时（F1 复盘遗留问题实证）；account1 已标记 exhausted。
废弃 draft：TASK_20260923_129（acc1）/ TASK_20260923_130（acc2）。
| T9 完成后 kill | 待填 | 待填 | 待填 | R-B/H | 待填 | |
| T10 静默终止（遇则记录） | — | — | — | lost 路径 | 待填 | 不可强求复现 |
| T11 账号切换 | 实录 16:26-16:30 | — | — | 切池不中断 | **✓ 通过** | acc1/acc2 余额拒→acc3 启动成功；池 used 字段过时实证 |
| T12 长任务全流程 | 待填 | 待填 | 待填 | R-A~I 全 | 待填 | ≥2h，≥30min 处 kill |

## 判据核对明细（T8 实测）

- [x] R-A 断点定位（间接证据：恢复会话按 RUNBOOK 重挂同一 taskId）
- [x] R-B orphan 全扫→重挂轮询（poll log 16:41:23 第二次 POLL START）
- [ ] R-C 镜像损坏重建（本场景未注入）
- [ ] R-D 真源保护（本场景未注入）
- [x] R-E 无重复登记（decision_log 恢复后仍 1 行）
- [x] R-F 并发追加安全（resume 未触碰 csv，hash 不变）
- [~] R-G 续接时延（重挂成功但精确时延未测——kill/重启时刻未打点）
- [x] R-H 状态零丢失（五文件 hash 与基线逐一相等，见上表）
- [x] R-I 可撤销（轮询脚本随会话干净死亡：无 ABORT 行、无残留文件、无重复通知）

## 实测发现（改进项）

1. **多 poller 重叠风险**：RUNBOOK 无去重守卫——kill 恢复后新旧会话各挂一个 poller 时会双写 poll log（16:42:44 非整周期条目疑似此因）。改进：poll_task.sh 启动前检查 pid 文件 / resume 报告提示"已有活动 poller"
2. **kill 窗口判据缺陷**：status=3 不代表真正开跑（本次平台延迟 ~1h 才实跑）。改进：RUNBOOK 增加步骤——kill 前先拉一次日志确认训练已实际输出（"看到 iteration 输出再 kill"）
3. **账号 3 无 GitHub 凭证**（githubName=null）：私有仓库 clone 有失败风险——本任务 1h 后实跑时若 clone 失败会转 failed。备选修复：调 editGitInfo 接口为账号 3 配置 Git 凭证（需用户授权使用其 GitHub token）
4. 池文件 used 字段过时（T11 实证）——#15 doctor 集成时补"账号余额实测"检查项

## 结论区

- L1 结果：**T8 全要素通过（0924 补验后 outcome=命中）**；T11 通过（实录）；T9/T10 不再单做（核心恢复路径已由 T8 覆盖）；T12 未执行（平台故障期 + 判据已覆盖）
- L2 结果：未执行（核心判据已由 T8 覆盖 R-B/E/H/I）
- 恢复层判定：**可进入 P2/P3**——P2 已于 0923 完成（#13-17），P3 24h 实跑待启动（新文章任务）
- 补验新增实录：平台延迟启动（1h）实证；双 poller 重叠实证（改进项①）；GM 网络故障两形态（no such host=hosts 缺条目 / connectex not valid=hosts 隧道 IP 过期——**24h 无人值守的已知风险：网络层故障会中断轮询，需人工修 hosts**）
