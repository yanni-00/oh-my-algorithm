# 会话恢复入口

恢复和执行规约统一在 [执行、通知与模型交付](skills/train/execution.md)，安装后位于对应平台的 train 技能目录。

```bash
oma resume --no-query --json  # 先核对本地权限、轮次、待通知及交付门
oma resume                   # 仅在看护权限允许时只读查询现有绑定任务
```

按报告处理暂停、通知、交付或行为验收；`--apply` 只修本地镜像 / 断点，不能恢复权限或创建、停止、重试云任务。权限 / 真源损坏的 manual 结论先人工核对，禁止写入修正。

旧的 `bash tools/poll_task.sh <taskId> [interval] [instance_cwd]` 仅为 `oma run watch` 的兼容入口，默认使用当前实例目录；不再维护第二套轮询状态。
