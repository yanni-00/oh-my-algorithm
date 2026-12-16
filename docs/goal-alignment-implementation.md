# 目标对齐机制：实现与验证

日期：2026-10-30（Asia/Shanghai）。来源：当前聊天讨论 X14 后，用户明确要求“将这一点优化到 OMA 中”，中断后再次要求继续。此授权仅覆盖目标对齐，不启动其他候选的系统改造。

## 已实现范围

这是技能流程与模板的实现，没有新增 CLI 强制门或目标 JSON。规则入口是 [目标对齐规约](../skills/requirement/goal-alignment.md)。

| 环节 | 改动与用途 |
|---|---|
| [宪法](../AGENTS.md) | 固定对齐触发点；明确目标版本、来源、接受范围与历史保护；目标补充 / 理解纠正路由至 requirement 增量路径 |
| [requirement](../skills/requirement/SKILL.md) | 从已有上下文复述可观察交付，只问影响路线的缺项；论文与项目目标分开；锁定后支持增量纠正 / 修订，不重开完整访谈 |
| [需求模板](../templates/requirements.md) | 复用原文件增加交付契约、逐阶段覆盖、方向验收、修订前片段及影响清单、版本接受与后续授权 |
| [设计](../skills/design/SKILL.md) / [实现](../skills/implement/SKILL.md) | 承接当前目标版本、实际输入与控制分工；提供论文不自动意味着复现，已有方法选择不重问；准备首次行为展示 |
| [训练](../skills/train/SKILL.md) / [调参](../skills/tune/SKILL.md) | 本轮登记 note / config / 判定绑定目标与覆盖范围；首次行为反馈、量化结果、用户接受及总体收束分开；待反馈 / 仅授权本轮时不自动扩成扫描 |
| [任务卡](../templates/task_card.md) / [设计模板](../templates/design.md) | 引用需求当前版本与目标 ID；列当前阶段缺项和实际证据，避免另建目标真源 |
| [技能元数据](../configs/skill-meta.json) | 使目标补充、理解纠正、目标变更可发现 requirement 的增量路径 |

理解纠正、细节补充、目标变更按证据分类；旧轮保留原冻结门与原结论，再单独说明对当前目标的适用性。暂不能量化的自然度保留视频 / owner 验收，未设门、未到达阶段和未通过分别记录。已有明确用户指令即为确认来源，不要求再次批准同一决定。

## 验证证据

历史验证归档：[goal-alignment-20261030-gyvuqmjn](evidence/oma-maintenance-validation-2026-11-05.md#goal-alignment)。原隔离工作区已于 2026-11-05 清理；必要结果迁入上述证据归档，源码副本与安装产物不再保留。

- [安装回归结果](evidence/oma-maintenance-validation-2026-11-05.md#goal-alignment-install-results-txt)：Codex、Meta-Agent、Cursor、Claude Code 安装通过；共享规约与模板内容正确、跨技能引用可达，普通重复安装保留已有目标和本地技能修改。
- [skill-creator 校验结果](evidence/oma-maintenance-validation-2026-11-05.md#goal-alignment-skill-validation-txt)：对 Cursor / Claude Code 安装生成的 requirement、design、implement、train、tune 技能执行 quick_validate.py，均通过。OMA 源技能沿用现有纯 Markdown 形式，原生 frontmatter 仍由 setup 注入。
- [打包预览](evidence/oma-maintenance-validation-2026-11-05.md#goal-alignment-pack-dry-run-json)：在源码副本运行 npm pack --dry-run --json --ignore-scripts，确认共享规约及需求 / 任务卡 / 设计模板在包内。没有生成发布包或发布。
- 修改文件的 Markdown 空白、代码围栏、共享规约链接及元数据 JSON 检查通过。规约末尾的场景表用于人工流程审查，覆盖已有目标不重问、首次方向反馈、agent 理解纠正、明确目标变更、量化 / 自然度冲突及已接受版本后的有限改进。

## 验证限制与后续

安装及结构检查不证明 agent 在真实新任务中必然遵守。此批没有训练 / 仿真、模型行为评估、独立模型行为测试或跨任务实跑；没有修改 decision CLI 的 CSV 格式、自动识别用户意图或新增机器拒绝规则。X14 标记为流程 / 模板部分落地，后续按实际使用再验证，不将其报为所有候选已完成。

两个运行实例没有安装或升级这批技能，未改其文件、账号、任务或看护。基座原有未提交改动保留；本批未提交、合并、发布，也不自动暂停仍有用的双 loop 观察。
