# 状态摘要、判定证据、产物与续训：实现与整理

日期：2026-10-31（Asia/Shanghai）。来源：当前聊天在确认剩余共性候选后，用户授权“开始按照你的建议优化”。本批按 X04 →（X01＋X08）→ X07 → X09 实施；不因两条任务暂停而自动扩大到其他候选。

## 已完成的基座改动

| 项目 | 结果 | 实现边界 |
|---|---|---|
| X04 当前状态与摘要 | `oma resume --write-summary` 从已有账本、config、results、权限记录生成 README / RESUME 的当前区块；普通 resume 的 JSON 也输出 current 视图 | 本地机器实现；不查云端、不恢复权限。缺证据未知，跨卡不能消歧则 manual，不按目录顺序选任务 |
| X01＋X08 判定与证据 | 现有 results 模板分开接入、训练、行为、用户接受、总体、部署验收；绑定本轮实验 / 任务，事实、工程目标、假设和更正保留来源 | 流程 / 模板整合；摘要检查字段、身份与引用文件存在，不独立证明结论。移除伪样例成绩和种子计数 |
| X07 产物整理 | 必要产物并入 results.artifacts，已有 manifest 直接引用；区分冻结输入、原始证据、可重建派生结果与缓存，保护接受版本依赖 | 规则 / 模板落地；没有自动清理器、没有删除任务产物，完整归档恢复仍待实跑验证 |
| X09 诊断与有限续训 | 明确鉴别诊断、有限续训范围 / 改善与保护门、可比算法轮计数、接受基线替换条件；原生 / 迁移 / 技术故障不混判 | 整理既有工作流，不自动调参、调度、统计计分或晋升模型；真实循环遵守情况待验证 |

共享规则入口：[判定、产物与下一步](../skills/train/review.md)。train、tune、design、consolidate 引用同一份，收束档位仍只引用 AGENTS.md 原表，目标版本继续使用 X14 已有机制。

## 减少重复的具体处理

- 复用 [resume](../src/commands/resume.js)，仅增加一个写摘要选项和 [派生视图工具](../src/utils/summary.js)，没有新增 CLI 命令、数据库、依赖或后台服务。
- README 与 `.oma/RESUME.md` 使用同一生成区块，手写资料完整保留。区块外文字可能是历史；摘要不是授权来源，行动前重跑 resume。没有自动删除任务特有旧字段，当前权限优先使用既有 pausedScopes。
- JSON / Markdown 共用 [原子文本更新](../src/utils/execution.js) 的锁与新鲜度检查；源记录变化、损坏标记或 manual 裁决时拒绝写摘要。输入指纹覆盖运行记录，不是对所有外部证据内容的独立认证；两份 Markdown 更新不是跨文件事务，意外中断后可重跑修复。
- consolidate 不再重复整份 memory 模板，也不要求无限追加而保留互相矛盾的有效结论。更正原条目时保留原结论、适用范围和修正来源，历史实验判定不改写。
- 对齐原本不一致的 memory 模板 / 安装兜底与 consolidate：使用无增益追踪，移除旧 Budget Tracker、估计收益样例和无数据的默认计数。
- 删除 train 重复的收束档位表、重复判定说明；tune / consolidate 的统一 std 倍数和平台期默认数值改为引用任务卡真实注册标准。接受基线继续引用 best.json，必要产物继续引用 results / 已有 manifest，不再建平行账本。

## 验证证据

历史验证归档：[maintenance-20261031-5fnwahnz](evidence/oma-maintenance-validation-2026-11-05.md#maintenance)。原源码备份、测试副本与合成任务已于 2026-11-05 清理，必要验证结果保留于上述归档。

- [Node 回归](evidence/oma-maintenance-validation-2026-11-05.md#maintenance-maintenance-tests-tap)：`# tests 19 / # pass 19 / # fail 0`。保留上批执行回归，新增摘要保留手写内容 / 幂等 / 离线、分层未知与错任务拒用、损坏标记预检、来源及并发修改、跨卡消歧测试。
- [安装结果](evidence/oma-maintenance-validation-2026-11-05.md#maintenance-distribution-results-txt)：Codex、Meta-Agent、Cursor、Claude Code 的共享规约、路径、模板与已有用户目标 / 暂停保留通过；当时最终安装目录为 distribution-final，该临时产物现已清理。
- [技能结构](evidence/oma-maintenance-validation-2026-11-05.md#maintenance-skill-validation-txt)：Cursor / Claude Code 的 train、tune、design、consolidate 格式校验通过。
- [打包预览](evidence/oma-maintenance-validation-2026-11-05.md#maintenance-pack-dry-run-json) 与 [包内运行](evidence/oma-maintenance-validation-2026-11-05.md#maintenance-package-results-txt)：按 npm 选择的实际文件另建隔离副本，验证 lint、暂停、离线终态、合成交付及派生摘要；无发布。
- [改动增删](evidence/oma-maintenance-validation-2026-11-05.md#maintenance-change-sizes-txt) 与 [最终检查](evidence/oma-maintenance-validation-2026-11-05.md#maintenance-final-verification-txt)：记录文件范围、语法 / 格式、回写前新鲜度和回写后与测试副本一致性。

测试不证明 agent 在真实任务中必然正确判因、遵守停止条件或完成归档恢复。此批没有独立模型行为测试、训练 / 评估实跑、真实云平台调用或模型加载；旧 Bash 套件未运行，执行回归使用 Node 与模拟观察。

两条任务实例未修改或升级，原基座未提交改动保留；未提交、合并、发布。定时观察仍按用户指令关闭。X02 / X03 的完整适配、X05 的执行隔离和 X13 的自动额度 / 账号选择保留候选，不以本批完成代替这些能力的实跑验证。

## 2026-11-03：X07 文件生命周期接入

用户在文件必要性排查后授权维护生成端机制，并要求结合架构整理。本次沿用本记录和原 X07，不新增文件管理技能、清理命令、数据库、依赖或守护进程。

- **生成**：原 review 产物节改为生成 → 消费 → 收尾；先复用 config / results / verdict / 派生摘要。临时输入 / 一次性脚本集中本轮 work，重复脚本参数化进入项目已有工具目录，原件跨轮引用，可重建缓存按需生成。train / implement / gradmotion 引用同一规则，替换各处无条件“成功即删”说明。
- **消费**：decision register / backfill 的 `--file -` 直接读取 stdin，兼容 `--data` 和普通文件。去掉新账本递归调用，stdin 只读一次；错误 / 歧义输入拒绝，普通文件不由命令擅自删除。平台请求由生成方核实消费成功、必要参数与 taskId 落盘后清理，未知保留恢复用途。
- **检查**：`oma doctor --artifacts --exp-ref <id> [--json]` 复用 results.artifacts。缺省仅选 loop.exp_id，不扫全部历史或根目录，不读产物内容 / 视频 / 云端。检查约定核心文件以外的归类、条目字段、必需文件、依赖、目录 manifest 存在性及 work 残留；manifest 可覆盖整组产物且自身无需重复登记。拒绝整轮覆盖、越工作区引用及链接 / junction 遍历；缺索引、损坏、身份冲突或读失败保持未知。报告输出终端，无报告文件与删除副作用。
- **收尾**：train S8 / 轮转前调用同一检查。检查未通过就报告整理缺项，真实失败 / 中断事实仍可先回填，避免产物整理挡住真源记账。历史设计 / verdict 按既有目录追溯，接受版本及依赖保护；不凭新规则移动或清除旧路径。

历史验证归档：[artifacts-20261103-c8cf5ec8](evidence/oma-maintenance-validation-2026-11-05.md#artifacts)（原隔离工作区已于 2026-11-05 清理，保留必要结果）：

- [Node 回归](evidence/oma-maintenance-validation-2026-11-05.md#artifacts-tests-tap)：`# tests 26 / # pass 26 / # fail 0`，含原执行 / 摘要回归，以及分组索引、跨轮引用、缺项 / 残留、旧 / 损坏身份、链接隔离、stdin 首次登记 / 回填 / 拒绝后保留输入等检查。
- [安装分发](evidence/oma-maintenance-validation-2026-11-05.md#artifacts-distribution-results-txt)：Codex / Meta-Agent / Cursor / Claude Code 安装及非强制升级保留用户目标 / 暂停通过；核对 train / tune / design / consolidate / implement / gradmotion 均指向同一 review。
- [技能结构](evidence/oma-maintenance-validation-2026-11-05.md#artifacts-skill-validation-txt)：Cursor / Claude Code 的本次修改技能校验通过；验证器按 UTF-8 运行，不修改系统编码设置。
- [打包预览](evidence/oma-maintenance-validation-2026-11-05.md#artifacts-pack-dry-run-json)、[包内运行](evidence/oma-maintenance-validation-2026-11-05.md#artifacts-package-results-txt) 与 [回写核验](evidence/oma-maintenance-validation-2026-11-05.md#artifacts-final-verification-txt)：实际 npm 选中文件的隔离副本验证 stdin / lint、文件检查、暂停、离线终态、合成交付与摘要；写回前核对原文件仍与本批基线一致，写回后与测试副本一致。

限制：检查通过只表示该轮文件归类 / 存在性符合规约，不证明 manifest 内容完整、哈希正确、恢复成功或行为验收通过；不拦截任意外部脚本写文件，真实 agent 遵守与长期文件增长控制待实跑。自动清理仅保留现有内部 lint 临时文件的作用域；没有新增通用删除器。历史实例库存不在本次改动范围，两条任务与心跳状态均未操作。

## 2026-11-03：团队公共训练经验路径与原生格式接入

来源：用户明确区分项目 memory、团队公共训练技术经验、OMA 机制经验，并要求把公共训练经验默认路径改到 `D:/工作资料/02机器人/01F1项目/4_locomotion-lab_gitlab/experience/lessons/`，同时解释两条 loop 为什么未提炼公共训练经验。

### 原因与实际改动

- 旧 consolidate 的 Gate out 仅更新 memory；train / tune 虽要求阶段沉淀，公共入库却是独立 `oma xp add`。旧 README 将归档描述为“用户确认后”执行，没有从本地整理到公共候选筛选、入库 / 不入库及报告的必经闭环。因此根因是机制断点，而非用户每次都应手动唤起。落盘 memory 只能证明记录存在，不能证明完整调用了技能或已入公共库。
- 新 `configs/experience.json` 保存用户指定的默认 lessons_dir；已有实例 config.experience.lessons_dir 可明确覆盖。坏配置 / 路径 / 原生索引保持报错，没有个人 home 目录回退，也不另建 xp-index 或 experiences 目录。
- 重写既有 XP 后端，移除个人交互式录入和自己的索引格式；读取团队原生 `lessons_index.json`，用 category/name 派生只读 ID。index / list / search / show 使用同一真源，旧 stage 作为分类别名。缺失 / 损坏索引不伪装空库。
- 新增仍使用 `xp add --file <原生正文> --description <索引摘要>`：沿用 reward_design / training_dynamics / sim_to_real、YAML frontmatter、validated / directional_only、实际实验来源等字段，并复用该库已有 Python 解析器与校验器，没有增加 YAML 依赖或第二套 validator。来源和适用域的真实性仍需实际核验，格式检查不替代科研证据。
- 正文 / 索引写入复用现有索引锁、原子更新及新鲜度检查；重复路径 / 标题拒绝，临时候选索引留在同一共享仓库并清理，验证拒绝时只回滚本次未被他人改动的新正文，不删除源稿。意外进程崩溃仍可能留下未索引的新文件，应按团队校验器核对，不能称跨文件事务。
- 团队已有修订 / 作废流程保持唯一，旧个人 XP 的直接 delete / tag 禁用；旧 reindex 只读调用团队验证器，避免重建时丢失 index-only 的 summary 等信息。未自动修改既有团队 lesson，不提交 / 推送 Git。
- consolidate 补主动公共训练候选检查与处理报告：无须 human 每次另发起；合格结论按团队生命周期入库 / 增补，不足就留项目 memory 并说明原因。单轮可记录明确限定的 directional_only，不把所有局部观察当普适规律，也不因没有独立种子而完全忽略候选。OMA 编排机制明确留基座，不能进入训练 lessons。

### 验证与生效范围

历史验证归档：[lessons-20261103-cf014c6a](evidence/oma-maintenance-validation-2026-11-05.md#lessons)。原隔离工作区已于 2026-11-05 清理；原新增 / 拒绝 / 回滚测试只使用隔离共享库、合成条目和真实原生校验器副本。

- [回归](evidence/oma-maintenance-validation-2026-11-05.md#lessons-tests-tap)：`# tests 45 / # pass 45 / # fail 0`。新增覆盖 --cwd 配置、原生检索 / 正文读取、写入与重复拒绝、坏元数据 / 路径 / 索引、验证拒绝回滚、生命周期保护、无个人 / 平行库回退和包默认位置；保留前批执行、产物、摘要与部署准入回归。
- [分发](evidence/oma-maintenance-validation-2026-11-05.md#lessons-distribution-results-txt)、[技能结构](evidence/oma-maintenance-validation-2026-11-05.md#lessons-skill-validation-txt)、[打包](evidence/oma-maintenance-validation-2026-11-05.md#lessons-pack-dry-run-json) 与 [包内运行](evidence/oma-maintenance-validation-2026-11-05.md#lessons-package-results-txt)：四平台规约和目标 / 暂停保留、Cursor / Claude Code 修改技能结构、npm 选择的实际文件中默认配置及隔离原生入库 / 检索 / 校验通过。
- [最终核验](evidence/oma-maintenance-validation-2026-11-05.md#lessons-final-verification-txt) 与共享库 before / after 哈希：基座回写前新鲜度、写后测试副本一致性、真实共享库索引及文件不变。实际指定库原生校验通过，只读索引可读；没有把测试条目写入团队库。

本次完成路径 / 原生读写接入及沉淀规约补充，不等于已自动提炼两个历史 loop 的公共训练内容。候选归纳、证据判断和 agent 的实际流程遵守仍待真实任务验证；没有新增后台归纳器或机器强制的公共晋升门。原实例与其安装技能未自动升级，基座新版本 / 明确升级后使用新入口；未改训练、账号、云任务或心跳状态。

## 2026-11-05：启动准入统一整理

用户授权的新实例同版本、真实最小训练闭环、额度预检与账号隔离已接入同一启动准入。实现与适配边界统一见 [执行实现记录](execution-implementation.md#startup-admission-20261105)，本批结果见 [精简证据](evidence/startup-admission-validation-2026-11-05.md)。复用 config / results，不新增平行就绪状态或账号账本；替换重复安装逻辑并删除旧全局登录 / 耗尽后切换配方。真实云平台 / 框架验证仍须新任务提供，不能以本地回归代替。
