# 双 loop 观察与 OMA 共性需求

创建：2026-10-28（Asia/Shanghai）。来源：用户明确指定当前 session 监控 HugWBC 与 BeyondMimic，提取共性需求及待优化项，等待任务结束后优化 OMA。

## 1. 当前阶段与观察边界

- 当前阶段：两条 loop 已于 2026-11-05 获 owner 验收并正式归档，用户随后明确授权实施新 loop 前的前三项，已合并到安装核对与统一启动准入；其余候选不自动实施。2026-10-31 关闭的定时观察继续保持暂停。
- 范围例外：用户先授权 X14 目标对齐，后明确授权 X10 → X12 → X06 → X11，要求同步整理重复机制。两批分别见 [目标对齐](goal-alignment-implementation.md) 与 [执行实现](execution-implementation.md)；后者基座核心及本地回归已完成，真实平台 / 框架适配仍待验证。其他候选仍按原条件等待，任务实例不升级。
- 新增专项授权（2026-10-31）：用户确认按建议实施 X04 →（X01＋X08）→ X07 → X09；派生摘要机器实现、共用判定 / 产物 / 诊断规则及模板已整理并完成本地验证，见 [实现记录](review-implementation.md)。规则遵守、真实归档恢复与跨任务行为仍待验证，其他候选不自动实施。
- 新增专项授权（2026-11-03）：针对部署资料已给出、关键可得性仍延迟到训练后检查的问题，用户要求补齐 X02 / X03 的训练准入。本批共享实现、本地隔离回归与分发验证已完成，见 [执行实现增量](execution-implementation.md)；不把它等同于完整环境平台预检、真实机器人闭环或自动升级实例。
- 对任务实例只读。读取已有设计、账本、配置、日志摘要和验收结果；不启动、停止、重试任务，不接管训练看护，不运行评估，不修改任务代码、状态或数据。
- 不访问账号池、不打印凭据、不改变全局登录、不向执行 session 发送额外任务。训练操作与即时终态通知由原执行 session 负责。
- 观察方式：后续按用户请求恢复观察时，先比较小型状态 / 账本 / 判定文件，发生变化才深入读取相关证据；无实质变化不反复扫描大日志或视频，不制造重复快照。
- 后台执行：heartbeat“OMA双Loop观察与迭代”（`oma-loop`）已于 2026-10-31 按用户明确指令置为 PAUSED；不自动恢复，不重复创建。关闭定时任务不表示任一 loop 总体结束，也不操作其训练或外部看护。
- 静默更新候选和证据；仅在新共性问题、影响证据可信性的冲突、重大阻塞、总体目标收束或用户需决策时报告。普通轮次进度不播报。
- 读取失败、文件正在写入或材料缺失时标记未知，保留上次有效观察；不把本地文件陈旧直接判成云端任务失败。
- [维护主旨](README.md) 规定当前 session 的主要任务；[HugWBC 候选](candidate-capabilities.md) 保留其专项证据与历史扫描边界。

## 2. 观察实例与初始位置

以下是本地文件记录，不是本 session 的独立云端查询。初始来源指纹见 [基线记录](evidence/dual-loop-baseline-2026-10-28.md)。

| 实例 | 目标与技术边界 | 初始观察游标 | 总体收束状态 |
|---|---|---|---|
| [HugWBC][h-readme] | G1 仿真直立行走、自然垂臂、减少持续屈膝；Isaac Gym 路线 | [loop][h-loop]：r32 / exp-20261028-002 / train / running_reconciled | [恢复包][h-resume] 明确总体目标仍开放、部署门未开 |
| [BeyondMimic][b-readme] | G1 连续站立、起步、行走、停稳、再次起步；Isaac Lab 训练与既有 MuJoCo 回放 | [loop][b-loop]：exp-20261028-007 / train / run_acknowledged | [恢复包][b-resume] 明确尚无行为成功基线、部署门关闭 |

BeyondMimic 的 README 当次仍指向较早接入轮；loop 内还保留先前 pauseReason / resumeFrom 和不同命名的更新时间。恢复包与当前配置提供较新上下文。这里记录为摘要一致性问题，不据此自行判定当前处于暂停或运行失败。

### 最新有效观察（2026-11-05，归档后复盘）

- HugWBC：[归档记录](../../oma-runs/hugwbc-g1/.oma/archive.json)与[任务终判](../../oma-runs/hugwbc-g1/.oma/cards/hugwbc_g1/VERDICT.md)记录 owner 确认当前模型已上真机、表现与仿真一致，授权完成归档。R41 / R42 保留，历史未过门不追改；实际真机被测版本、SHA 与新增原始日志未提供。
- BeyondMimic：[归档说明](../../oma-runs/beyondmimic-g1/ARCHIVED.md)与[验收记录](../../oma-runs/beyondmimic-g1/.oma/archive/20261105-owner-real-robot-acceptance/owner-acceptance.json)记录 owner 真机接受并批准 owner-tolerance 收束；原量化未命中保留。当前稳定 / 流畅双模型保留，未指明实际真机被测模型，不推断两版分别通过。
- 两条任务均正式结束，不再沿用下文历史“等待真机反馈”的当前状态。没有查询云任务、重跑评估或操作机器人；本次只读归档及相关总结。

归档后候选与本批状态（复用已有机制，不新增同义管理系统）：

| 修缮点 | 已有基础与剩余范围 | 依据 |
|---|---|---|
| 新实例版本一致性 | 已实现：CLI 源码指纹与实际安装资产核对；普通安装保留差异并阻塞，显式升级保留业务状态。新实例仍需实际运行核对 | [setup](../src/commands/setup.js)按现有文件跳过；[实现范围](review-implementation.md)明确未升级原实例 |
| 真实最小执行闭环 | 已接启动准入：实际运行字段与来源绑定、真实最小训练 / 交付 / 加载 / 回放证据；具体环境 / SDK / 框架适配仍需实跑，不内置项目镜像或数值 | [执行实现](execution-implementation.md)、[BeyondMimic 阶段复盘](../../oma-runs/beyondmimic-g1/BeyondMimic_算法与OMA工作说明.md) |
| 额度准入与账号隔离 | 已合并 X13 / X05：实际需求、余额 / 占用 / 时效与请求权限检查，足额候选选择和命令级账号绑定；旧全局登录路径移除，真实平台数据适配仍待验 | [train Phase 3](../skills/train/SKILL.md)、[gradmotion 多账号规则](../skills/gradmotion/SKILL.md)、本文件 X13 |
| 评测与审计工具自检 | 复用已有 evidence / readiness，自检指标对象、阶段覆盖、配置解析及原生索引；区分工具故障与算法失败，不再新增并行报告链 | [HugWBC 总结](../../oma-runs/hugwbc-g1/HugWBC_算法与OMA工作说明.md)、[BeyondMimic R29 反思](../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261103-001/framework-reflection.md) |
| 统一归档与交付绑定 | 复用 loop / verdict / 现有模型 manifest，归档统一关闭自动执行且重开需 owner 明确授权；验收绑定实际模型、配置和部署版本，缺失记未知，不要求补造数据 | 两条归档记录；[controlState](../src/utils/execution.js)目前主要解释暂停范围，未统一识别归档终态 |
| 公共训练经验收尾与使用 | 已接团队路径与主动提炼规约；补归档时核对新增 / 修订 / 不入库原因及下一任务检索使用。先核对历史结论是否已覆盖，不能以 memory 更新冒充公共入库 | [consolidate](../skills/consolidate/SKILL.md)、[接入与验证边界](review-implementation.md) |

以上是归档后的原候选评估。用户随后明确授权并完成前三项的基座实现 / 本地验证，见 [执行实现记录](execution-implementation.md)；具体平台与原生动态闭环仍须任务适配器提供真实证据。其余候选未因此自动实施，也未批量提炼历史公共训练 lesson。

### 历史观察（2026-10-31，用户要求在 BeyondMimic 暂停后复盘）

| 实例 | 本次已读位置 | 证据与边界 | 后续观察点 |
|---|---|---|---|
| HugWBC | [loop][h-loop] 为 r42 / exp-20261030-004 / paused_by_owner_awaiting_real_robot_feedback；[账本][h-ledger] 已回填未达标 | [R42 终判][h-r42-verdict] 记录身体 / 摆臂 / 形态等门通过，但躯干摆动改善伴随速度跟踪退化，联合适配进展门失败；[保全索引][h-preserved] 与 README / RESUME 一致：owner 保留 R41 / R42，自行真机测试，暂停新增训练和看护、不自动恢复 | 暂停并等待数据反馈，不算正式总体收束；不重挂看护、不启动下一轮、不操作真机。保留版本不改写原冻结判定；本观察继续只读 |
| BeyondMimic | [loop][b-loop] 为 exp-20261030-004 / paused_await_owner_real_robot_feedback；[RESUME][b-resume] 与 [本轮终判][b-contact-verdict] 明确保留两版、等待 owner 真机反馈 | 本轮终判记录冻结功能 / 接触质量门通过，owner 认为视觉相近、两版均保留，不自动替换原基线。[双模型包][b-retained-models] 保存模型 / 参考 / 控制 / 源码 / 视频和逐文件哈希，明确 actor 导出和有限回放不等于在线速度参考 / 部署闭环已验收 | 停止新训练、迭代、自动评估和心跳，待 owner 明确恢复；暂停不算总体完成。根 README 仍为首轮，loop 的 trainingMustContinue / futureWakeupPolicy 残留旧含义，以最新明确暂停范围为准。本观察不操作实例 / 真机 |

两个 loop 均为 owner 暂停等待真机反馈，均未据此判总体完成。BeyondMimic 候选已有完整阶段终判，但量化改善、视觉接受和总体 / 部署能力分别记录；补 X02 / X04 / X07 / X09 / X14，不新增同义候选。全部执行和验收描述来自本地材料，未独立查询云端、重跑评估或接管执行。

### BeyondMimic 暂停后的候选整理（2026-10-31）

- 已落地的 X10 / X12 / X06 / X11 不重复登记为新能力；本轮要求是复盘候选，未授权据暂停自动实施全部剩余项。
- **X03 环境 / 平台预检**：复用已验证接入路径，先完成最小训练 → 新权重回收 → 加载 → 实际回放闭环，再投入正式计算。**X02 执行契约**：训练、回放与部署核对观测、归一化、关节映射、参考生成和控制状态；[双模型包][b-retained-models] 明确只换 policy.onnx 不能获得在线手柄行为，具体运行时逻辑留在适配层。
- **X01 / X14 完整验收覆盖**：持续行走、转向、停稳、再起步及相应质量逐项检查；现有 X14 流程继续使用，补真实适配验证，不另建目标系统。**X02 评测器自检**：无效评测不能证明算法失败，诊断新增遥测须保持原协议与原轨迹可比，奖励中的足体速度代理与真实接触点滑移分开。
- **X07 / X09 接受基线与候选晋升**：[本轮终判][b-contact-verdict] 中量化改善和 owner 视觉相近并存，保留原基线及候选，不凭单项数值自动宣布全面胜出。复用既有判定 / 接受记录，补明确比较与替换条件。模型保全包应包含恢复行为所需参考 / 控制 / 归一化 / 源码与验收证据；actor 文件存在不代表完整交付。
- **X04 当前状态与摘要**：本轮 RESUME 已更新，但根 README 与 loop 个别旧字段仍陈旧；应由当前有效状态派生摘要并整理失效字段。**X09 诊断与有限续训**：先分清接入 / 评测 / 原生行为 / 迁移问题，再决定修工具、改算法或有限续训，行政中断不计成算法证伪。**X13 / X05 资源准入与隔离**：启动前按实际额度依据核对需求、占用和账号上下文，未知不伪报足额；本次未查询账号或账单。

### X02 / X03：部署可得性未成为训练前置条件（2026-11-03 复盘）

用户报告：早期已提供部署代码，训练后接入部署才发现 actor 依赖不可靠的实际状态估计，导致重新设计观测并重训。本次仅核对本地材料，不执行实例脚本或查询云端。

- **不是缺少部署来源**：[修订前需求](../../oma-runs/beyondmimic-g1/.oma/requirements.before-observable-actor.md) 第 21 行已引用部署配置，第 26 行却保留“完整状态估计观测”；[首版设计](../../oma-runs/beyondmimic-g1/.oma/designs/design-beyondmimic-g1-001.md) 第 8 行直接复用完整 actor/critic。[实现检查表](../../oma-runs/beyondmimic-g1/.oma/impl/impl-checklist.md) 第 10 / 16 行已列估计器传递和部署限幅闭环待验，但没有成为后续正式优化的前置条件。文件中的旧部署路径当前不存在；只能确认当时记录已提供来源，不能把当前修改后的代码倒推为早期完整实现。
- **接口匹配不能代替信号可用**：本地训练 tracking_env_cfg.py 的 policy 包含 motion_anchor_pos_b / base_lin_vel；[部署 core](../../oma-runs/beyondmimic-g1/.oma/impl/deploy-beyondmimic/deploy/include/beyondmimic/core.h) 的旧完整观测路径以腿式里程计提供位置 / 线速度，代码明确依赖非滑动支撑脚假设。[baseline](../../oma-runs/beyondmimic-g1/.oma/impl/deploy-beyondmimic/docs/validation/walk/baseline.json) 与 [truth diagnostic](../../oma-runs/beyondmimic-g1/.oma/impl/deploy-beyondmimic/docs/validation/walk/baseline_truth.json) 记录同模型 / 协议下，前者协议未完成、触发 live_anchor_error_guard，后者完成。支持实际状态来源及其保护链是部署问题；不单独证明策略输入误差是唯一原因，也不证明真机可靠性。
- **还包括动作执行**：[后续观测修正轮终判](../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261031-002/verdict.md) 记录同权重 / C++观测 / 保护下，原生目标与真实部署目标处理的行为差异，随后将部署限幅纳入训练。故不把候选缩成“删掉某项观测”，也不通过撤保护弥补契约不一致。
- **拟补入原 X02 / X03，优先级提高**：从部署实现反向确定 actor 各输入的传感 / 估计 / 参考来源、语义 / 坐标 / 时序及有效条件；真值仅在明确的 critic / 奖励 / 评分或 teacher 范围使用。正式部署导向训练前解决关键输入可得性与动作 / 保护差异；允许有界接入诊断，最小新权重尽早走真实部署观测构造、归一化、动作后处理与保护的离线闭环，再开展正式优化。关键未知不得以“维度相同”“代码能拼出”“ONNX parity”或 advisory 放行。实际估计器路线可以保留，但须有对应验证依据；不能一律规定所有 actor 禁用线速度。
- **基座缺口与范围**：现有目标对齐不等于技术假设已验证，交付门不等于可部署门；当前 OMA 仍缺上述部署契约准入。本次只补证据与方案，不声称已实施拦截器，不新增同义候选 / 独立文件。应复用 design 组件映射、impl 检查表和 train 准入，关键契约变更后失效重验，普通调参不重复全审。

随后用户明确授权落实上述机制：已在既有 config.deployment / results.assessment.readiness 与 decision / run 中实现训练准入，规则统一进入 train/execution.md；新登记先核对范围 / 来源 / 契约，部署导向 formal 须有同契约实际新权重的闭环记录，probe 必须有注册上限与失败分支，相关源码 / 证据变化失效。前段“仍缺 / 只复盘”是当次历史状态，当前实现与验证范围见 [执行实现](execution-implementation.md)。不自动检查报告的物理真实性或拦截任意 flux 调用，真实适配器验证、环境 / 平台全预检继续保留待验。

本次另读到 [观测修正设计](../../oma-runs/beyondmimic-g1/.oma/designs/design-beyondmimic-g1-003.md) 和最新 [RESUME](../../oma-runs/beyondmimic-g1/.oma/RESUME.md)：原线已进行新 actor 训练及后续 owner 选模，原两版保留为历史；早期暂停游标不再代表最新执行状态。最新材料仍未声明总体 / 真机行为门通过，本观察未独立验证选模包或操作部署。

### X07 实例文件必要性复核（2026-10-31）

2026-11-03 用户又对齐了经验出口：各 loop 的 memory 留原处；公共训练技术结论进入已有团队 lessons，OMA 编排机制留基座。旧 consolidate 只把 memory 更新当完成，公共入库是独立 XP 操作，旧 README 还描述“用户确认后 CLI 归档”，没有必经的候选提炼 / 处理 / 报告闭环，属于机制缺口，不以“用户没触发”解释责任。现已替换个人库后端，复用团队格式 / 索引，并在 consolidate 规约补主动候选检查与结果报告；执行遵守仍待真实循环验证。两条 loop 的 memory 改动不等于公共入库，未发现入库不能直接归因于没有合格训练教训。本次未批量抽取历史条目、未改任务文件，见 [经验接入实现](review-implementation.md)。

用户要求评判 HugWBC 大量脚本 / JSON / Markdown 是否必要；[只读评审](evidence/hugwbc-file-necessity-2026-10-31.md) 区分当前状态、历史证据、通用工具、一次性生成脚本与缓存，并核验重复诊断副本。指定的 write_round_recovery.py 是文档 / 指针生成器，包含与当前暂停不符的旧看护文案和失效的 README 分隔符假设；不作为当前运行入口。此前 X07 完成的是规则 / 模板，尚未对该实例做依赖全审计或迁移清理；继续记录生成端收拢需求，不把规则完成宣传成历史文件已精简。本次未运行或修改任务文件。

2026-11-03 增量：用户明确授权后，已删除上述评审逐项核验的临时 JSON 清单，执行结果见原评审，授权不扩展到其他历史文件。随后用户授权将生成 / 消费 / 收尾机制接入基座：共享 review 替换原保留规则，decision 支持 stdin，doctor 按单轮 results.artifacts 检查未归类项、必需引用 / 依赖和 work 残留；没有另建索引或清理服务。独立验证见 [实现记录](review-implementation.md)。此次基座改动不删除或升级两条任务实例，真实循环中的文件增长与恢复可行性仍待验证。

## 3. 共性需求与待优化项

状态口径：**双实例记录支持**表示两边都有相关需求或规则；不代表机制已跨任务自动验证。X14 已落地流程 / 模板；X10 / X12 / X06 / X11 基座核心与本地回归已完成。X04 派生摘要、X07 文件准入检查及 X01 / X08 / X09 规则整理见 [摘要与判定实现](review-implementation.md)。X02 / X03 的部署契约训练准入已完成共享实现与本地验证，完整框架 / 环境 / 平台适配和真实循环仍待验；X05 / X13 保留候选。不据此宣称实机或真实跨任务行为已验证。

| ID | 共性需求 / 待优化项 | HugWBC 证据 | BeyondMimic 证据 | 拟提炼与限制 |
|---|---|---|---|---|
| OMA-X01 | 明确区分基础设施接入、算法训练、行为验收与总体目标 | [r23 判定][h-r23-verdict] 分离双臂阶段与总体自然走姿；[r32 恢复包][h-resume] 保留总体质量门 | [pilot 判定][b-pilot-verdict] 分离子门与整体门；[exp008 判定][b-exp008-verdict] 明确行政误停中断非算法判定，exp009 为原配置恢复 | 本批流程 / 模板已整理：results 分层判定与有效算法轮口径，技术故障 / 行政恢复不机械计入算法结论；真实执行遵守与统计核验仍待验证 |
| OMA-X02 | 模型、观测、归一化与评估协议的一致性核验 | [HUG-C02 / C06](candidate-capabilities.md) 记录同权重协议对照和续训语义限制；[R38 反思][h-r38-reflection] 区分几何可行、参考辅助执行与正式学习策略 | [原生诊断终判][b-native-final-verdict] 已完成同权重、参考相位一致的有效原生对照，原生也未过，不能仅归因于 MuJoCo 迁移 | 部署契约训练准入、同契约闭环证据与变更失效已实现并完成本地回归；框架实际观测 / 归一化 / 推理 / 跨仿真核验仍由适配器实测，不以门通过推导行为或总体成功 |
| OMA-X03 | 执行环境、资产及平台版本作为显式任务适配配置 | [HugWBC 需求][h-requirements] 与恢复材料体现 Isaac Gym / 固定服务器执行链；[早期账本][h-ledger] 也有导入、配置与实际维度修复 | [BeyondMimic 账本][b-ledger] 记录入口、资产准备、镜像 ABI、转换 worker、日志 API 与归一化兼容的逐项接入修复 | 部署关键依赖、有界接入 / 正式训练分支和来源新鲜度已接入准入；完整环境 / 资产 / SDK 自动预检、平台参数与实际执行上限绑定仍待具体适配，不把某项目镜像 / 数值设为通用默认 |
| OMA-X04 | 单一权威状态与自动派生的人类摘要 | [R33 恢复包][h-r33-resume] 同文保留暂停前看护说明和后追加的暂停节，需按最新有效范围解释 | README 仍停留旧接入轮；[pause.json][b-pause] 同时保留误停旧任务与纠正后的 activeTrainingTask / activeTrainingExpId，[loop][b-loop] 也保留早期上下文 | 本地机器实现已完成：oma resume --write-summary 生成 README / RESUME 当前区块，保留手写内容、核对来源新鲜度，跨卡不能消歧则 manual；不自动删未知业务字段，真实新任务使用待验 |
| OMA-X05 | 多实例执行隔离与恢复约束 | [r32 恢复包][h-resume] 绑定本任务 checkpoint、分支、taskId，禁止重复启动 | [任务卡][b-card]、[恢复包][b-resume] 要求命令级凭据、不改 HugWBC 全局登录与目录 | 双实例规则支持；拟验证凭据上下文、资源命名、远端输出与分支隔离。没有证据证明已经发生实例互相干扰 |
| OMA-X06 | 训练终态先通知，独立进行后续验收 | [监控契约][h-monitor]、[策略][h-policy] 和 [r32 恢复包][h-resume] 记录终态通知 / 确认 / 验收顺序 | [恢复包][b-resume] 明确训练结束先通知再评估 | 核心已实现 / 本地回归通过：终态持久记录、待通知恢复、实际发送出处与验收入口分开；不自行发送或保证消息严格去重，真实通知适配待验 |
| OMA-X07 | 产物索引、依赖和保留生命周期 | [HUG-C10 与 JSON 盘点](candidate-capabilities.md) 记录输入、原始数据、派生诊断和缓存混存 | [本轮本地检查][b-local-checks]、冻结门、本地 / 云端响应也以多份结构化文件落盘 | 2026-11-03 补生成端与机器检查：复用文件、stdin、work 生命周期和参数化脚本规约；doctor 只读核对单轮归类 / 引用 / 残留，继续使用 results.artifacts / 已有 manifest，无独立索引或自动删除器；真实循环遵守与恢复仍待验 |
| OMA-X08 | 指标阈值、用户目标与机制假设保持来源边界 | [HugWBC 候选 C01 / C05](candidate-capabilities.md) 记录归因撤回、单权重证据限制与目标范围 | [本轮行为门][b-behavior-gates] 明确门是设计设置且 response_deadline_s=null；[恢复包][b-resume] 说明用户未指定停止时限 | 本批流程 / 模板已整理：结果 claims 区分事实 / 工程目标 / 假设 / 更正，memory 更新有效条目并保留纠正链；不新增来源认证器，结论真实性与实际遵守待验 |
| OMA-X09 | 基于实际阶段进展的有限续训与停止分支 | [R33 判定][h-r33-verdict] 记录局部收益但整体门失败后转诊断；[R35 判定][h-r35-verdict] 在协调均值改善而存活退化时转起步接触审计，未放宽约束 | [最终续训判定][b-continue-verdict] 记录中途到最终改善有限且部分姿态退化，未自动继续原配置延长；[新轮登记][b-native-row] 转入零更新诊断 | 本批共用规则已整理：先鉴别问题、续训有限且有改善 / 保护门、无增益仅计同范围有效轮、候选不自动覆盖接受基线；不新增自动调参或晋升系统，真实循环待验 |
| OMA-X10 | 分层暂停、取消与恢复权限（高优先级） | [R33 恢复包][h-r33-resume] 的暂停节明确只停止本地看护，保留已提交训练，等待用户手动唤醒 | [exp008 结果][b-exp008-results] 标记 stoppedByAssistantInError=true、userRequestedLoopPauseOnly=true；[pause.json][b-pause] 记录用户纠正；[exp009 恢复确认][b-exp009-recovery] 记录行政恢复后 loop 仍暂停 | 核心已实现 / 本地回归通过：单一 pausedScopes、分层恢复、暂停时登记拒绝及恢复扫描保留暂停；无云 stop 路径。直接平台操作仍须执行方遵守授权，真实执行链待验 |
| OMA-X11 | 训练产物交付与实际可消费验收（高优先级） | [HUG-C06 / C07](candidate-capabilities.md) 与 [R35 恢复包][h-r35-resume] 要求核对终端模型身份，不得代入其他任务或 smoke 的同编号权重 | [exp009 判定][b-exp009-verdict] 记录 PPO 自然完成且精度通过，但仅父 checkpoint 被平台列出；[短程验证判定][b-delivery-verdict] 及 [检查文件][b-delivery-inspection] 记录修正 SDK 中继目录后新权重实际下载、可加载且训练状态推进 | 通用核验核心已实现 / 本地回归通过：任务 / 终端编号 / 实际 SHA / 父子计数与篡改失效；不把合成字节或 loaded 声明格式核验算真实加载。SDK 保存 / 下载、框架加载及跨任务完整交付仍待适配验证 |
| OMA-X12 | 统一人类可读轮次标识与日志展示 | [loop][h-loop] 以 round=rXX 展示当前实验，README / 恢复包沿用该形式；用户明确偏好这一方式 | [loop][b-loop] 主要依靠 lap / exp_id 定位，用户难以从日志直接了解当前第几轮 | 核心已实现 / 本地回归通过：显式映射贯通 CLI 与技能输出约定，缺失 / 冲突显示未知；内部 ID 保留，不重编号运行实例。README 和真实阶段消息的一致使用仍待新任务验证 |
| OMA-X13 | 训练启动前足额检查与账号预选 | 基座已有训练期间额度耗尽后切换账号的规则；用户要求提前判断，避免本轮中断 | 两实例共用账号池需核对现有占用 / 预留，并绑定本轮实际账号上下文 | 用户于 2026-10-29 确认需求；2026-11-05 已实现启动前实际报价 / 余额 / 占用 / 时效检查与足额候选选择、公开账号绑定，移除全局登录切换；真实平台适配仍待实跑，未知不估算 |
| OMA-X14 | 用户目标逐项覆盖与需求版本追溯 | [任务卡][h-card] 的 owner 补充要求实际双侧 / 对侧协调；[R37][h-r37-verdict] / [R38][h-r38-verdict] 不以关节误差或辅助动作代替实际手端 / 身体效果 | [长走覆盖修订][b-longwalk-delta] 明确短 GO 不覆盖持续行走；[任务卡][b-card] / [需求][b-requirements] 当前又要求手柄速度闭环，旧轨迹跟踪仅为局部证据 | 流程 / 模板部分已实现：交付复述、方向验收、增量纠正 / 修订与逐阶段覆盖，跨技能引用及安装验证通过；机器强制与真实任务行为仍待验证，见 [实现记录](goal-alignment-implementation.md) |

### OMA-X14 — 目标覆盖与需求变更（流程 / 模板部分落地）

- **新增缺口**：X01 解决阶段层次，X08 解决阈值来源；本项补充验收是否完整覆盖用户实际要的能力。命令持续为 GO、关节跟踪改善、未发生 reset 或轨迹播放完毕，都不能单独代替目标行为。
- **来源与范围**：[BeyondMimic 长走修订][b-longwalk-delta] 记录用户指出此前只有短段行走视频；[覆盖摘要][b-longwalk-coverage] 保留实际 / 参考低速区间，明确连续 GO 不自动等于实际持续走路。随后 [需求][b-requirements] 与 [任务卡][b-card] 修订为外部速度指令下的持续直行、变速、转向、回中停稳和再起步；这是执行目录记录的 owner 修订，本观察未读取聊天原文。
- **跨任务证据**：HugWBC [任务卡][h-card] 明确对侧协调要求；[R38 反思][h-r38-reflection] 指出时钟 / 旧轨迹相位不能替代当前实际脚运动，参考动作覆盖必须披露。这里支持检查目标与代理量是否对应，不推断两个算法应采用同一控制设计。
- **已落地流程**：在 requirements.md / 任务卡中登记用户交付行为、来源 / 生效版本、控制输入、适用工况、协议、实际证据与缺项；新增规约规定投入前、首次行为可见与修订后的对齐点。区分理解纠正、细节补充与目标变更，已有明确指令不重问。缺协议或质量证据不派生通过；持续时长与阈值仍须有依据，不指定通用值。
- **历史保护**：BeyondMimic 任务卡明确 exp001—006 按原预注册门收口，不追溯改成摇杆控制结果。旧实验有效性与新目标覆盖分别记录；总体目标判定使用当前有效需求及 owner 决策。
- **验证范围**：独立工作区的多平台安装、共享规约可达、模板分发、重复安装保留用户目标、原生技能格式与打包预览已通过。规约中的任务场景做了人工流程审查，未做真实新 loop / 独立模型行为测试，未实现 CLI 强制门；不能把结构验证当成目标理解能力已被实跑验证。
- **逐阶段质量覆盖补充（10-30 15:44）**：[BeyondMimic 质量报告][b-gait-report] 确认现有 GO 只判速度 / 进度 / 倾角 / 航向，接触滑移只用于 STOP；原量化通过并未覆盖行走脚底质量。覆盖表应展开目标 × 行为阶段 × 工况 × 质量维度，明确未设门 / 未观察 / 未通过的区别，保留 owner 视频反馈与量化结果分别判定。新增诊断与后续门单独登记，不回改已冻结结果；不从 STOP 通过推导 GO 质量，也不将正常滚动 / 推蹬一律作为滑动惩罚。

### OMA-X13 — 训练启动前足额检查与账号预选（用户已确认）

- **来源**：用户在当前聊天要求“训练前提前判断账号额度是否足够训练，不够的话，直接用新账号训练避免中途中断”。这是主动准入检查要求，不是仅在余额耗尽后恢复训练。
- **检查时机**：每轮创建 / 启动云训练前，以及实际启动等待较久或本轮配置改变后重新核对；选择账号后再绑定对应项目、任务与凭据上下文。
- **判断依据**：读取平台实际可用额度、资源计费 / 报价或可验证的预留信息，对照本轮已预注册的资源与执行范围；历史数据若用于推导，逐项引用真实配置、耗时和账单来源，区分历史事实与本轮未知部分。禁止经验估算、固定余量倍率或只判断余额非零。
- **不足时动作**：不在已知不足的账号上启动本轮；从现有账号池选择额度明确、能覆盖本轮需求的新账号，复核后直接使用。若所有可用账号都不足，记录缺口；所需额度无法由实际依据确定时标记未知，不宣称足额或保证不中断。
- **多任务一致性**：核对同账号其他任务的实际占用 / 已确认预留，避免重复计算可用额度；最终 create / run 使用刚核对的账号，不切换全局登录、不输出密钥。
- **审计记录**：保留检查时间、非敏感账号引用、可用额度及来源、本轮需求及出处、足额 / 不足 / 未知结论和切换原因；价格或计费规则变化时重新核对。预检结果不是任务实际完结的证明，已有 checkpoint 保全机制继续保留。
- **与基座现状关系**：已有 [train](../skills/train/SKILL.md) 的中途耗尽切池规则作为失败兜底；新增本轮前置足额准入，不改变总实验预算不设限的原则。当前只记录，未访问账号池、查询余额、充值 / 注册账号、切换账户或改任务代码。
- **后续验收**：隔离测试覆盖已知足额、余额非零但不足、额度未知、并发预留、预检后额度变化、切换后账号上下文一致及全池不足；已知不足时不得启动，也不能以未知数据伪造足额结果。
- **本次恢复证据补充**：[HugWBC R38 判定][h-r38-verdict] 记录平台中断后用原父权重重新执行完整注册训练，余额只是 owner 怀疑，CLI 没有提供余额数值；[BeyondMimic exp005 判定][b-interruption-verdict] 同样记录平台未供原因。两例不能归因为已证实的额度耗尽，也不能把账号切换后的完成当作足额预检已存在。
- **有界核查与例外**：BeyondMimic 上述判定记载 owner 明确要求直接换账号启动、不再调查账单。后续能力须保留任务级明确覆盖指令及来源，区分预检、失败归因与恢复授权，避免反复查账阻塞已授权恢复；未核实的额度仍记未知。此条只记录该实例的例外，不撤销本聊天确认的默认前置足额要求，也不授权本观察查询账号或启动任务。

### OMA-X12 — 统一人类可读轮次标识（用户已确认）

- **来源**：用户在当前聊天明确要求“维护到文件中，我更喜欢 hugWBC 的标识方法，让我知道现在是第几轮，我更易于理解”。这是明确的用户展示偏好，不依赖后续算法效果验证。
- **展示要求**：各任务 README 当前状态、运行日志、阶段切换 / 完成消息及恢复摘要，统一以 `rXX（第 XX 轮）` 显示轮次，并附任务名、阶段、状态。
- **建议输出模板**：`{任务名} | r{轮次}（第 {轮次} 轮） | {阶段} | {状态}`。占位符仅说明格式，不代表实际运行数据；需要追溯时再附 `exp_id` 和云任务 ID。
- **内部记录**：继续保留 `round`、`lap`、`exp_id`、执行尝试和任务 ID 的对应关系。人类展示序号与独立训练数量、算法实验数量分开，技术诊断 / 行政恢复按类型标注。
- **一致性要求**：显示序号从同一权威轮次记录派生，轮询刷新、重新打开会话或重挂看护不增加轮次；历史编号和重试如何映射须核对真实记录，不直接假定不同实例的 `lap` 与 `rXX` 等价，也不重写历史账本。
- **实施与验收**：在后续基座优化中定义统一字段与派生格式，并检查 README / 日志 / 通知 / 恢复摘要轮次一致；用户无需自行换算日期型实验 ID 就能知道当前第几轮。本批仅记录需求，不改在跑 loop 或日志脚本。

### OMA-X10 的证据边界与后续验收

- 本次对“误停”的认定来自原执行方 [exp008 verdict][b-exp008-verdict]、[results][b-exp008-results] 和纠正记录；本观察 session 未读取另一个聊天全文、未独立查询平台，也没有执行任何停止或恢复动作。
- exp009 的 [recovery-confirmed.json][b-exp009-recovery] 只证明该文件记录时已观察到训练更新和权重加载；不能据此推断当前仍运行或恢复了全部进程状态。原记录明确较新未上传状态无法还原。
- OMA 当前已有“恢复 / 可撤销”原则；缺口在于动作目标和权限的结构化表达、调用前核对以及纠正后有效状态的可派生摘要。
- 后续在隔离测试工作区验证暂停 loop / 暂停看护不会调用任务 stop，明确取消训练才进入取消分支；按用户授权分别处理训练继续、评估暂停、下一轮暂停，保留行政事件与算法结论的区别。
- 当前只读文档观察仍按本聊天授权执行；它不会唤醒暂停的训练决策 session。若用户另行暂停本观察任务，再停止本心跳。

### OMA-X11 的证据边界与后续验收

- [exp009 verdict][b-exp009-verdict] 将问题定位为 SDK 绑定首个 PT 目录、而本线中继落点不匹配；这是原执行方源码与日志归因，本观察未重跑上传链。其“没有关闭容器文件导出入口”的说明不等于底层文件被永久删除。
- [短程 checkpoint 检查][b-delivery-inspection] 明确 `actor_weights_changed`、reference 哈希与父权重一致、optimizer / normalizer 状态推进，scope 仅为交付与状态恢复验证；不能作为短程策略行为通过证据。
- 已有 OMA 要求 config 先落盘、结果归档和模型下载；候选新增的是明确的可消费产物门、不同 SDK 中继行为的适配检查，以及旧权重 / 同名权重不能顶替新结果的校验。
- 后续独立测试需覆盖任务正常结束但新产物不可下载、只列出父权重、同编号不同内容和中继目录不匹配；验证失败时保留执行成功与交付失败的区分，禁止进入行为改进结论。

### 本次诊断补充的范围限制（2026-10-29，11:51 心跳）

- [R35 判定][h-r35-verdict] 的接触分析来自原执行方追加的实际姿态与隔离 PhysX 网格；本观察未重跑。有限网格对某些已测姿态清空接触，不证明全状态可行；r36 仍需动态验收，碰撞 / termination 保留。
- [BeyondMimic exp002 判定][b-continue-verdict] 已有正式未命中，补足前次仅中途权重趋势的证据；当前 exp003 的 [登记][b-native-row] 只是预注册原生 / 跨仿真鉴别实验，未产出结果，不将新假设写作主因。
- 两边都在训练未达标后转向更窄的诊断，分别补充已有 X02 / X09 的分层检查与失败分支证据。本批不为每个诊断脚本单独增加一个通用能力，也不向执行 session 追加任务。

12:48 增量：[R36 判定][h-r36-verdict] 进一步提供“局部跟踪机制门通过，但实际参考仍未充分执行，存活 / 业务协调门仍失败”的记录。作为 X01 / X02 现有分层验收要求的补充，不新增同义候选；本观察未独立核对原轨迹或视频。

### 故障感知对照与 OMA-X03 的前置检查要求（2026-10-29）

用户询问 BeyondMimic 是否比 HugWBC 更容易出故障。本次对照各自账本与 BeyondMimic 已终判轮次，按原因与阶段解释，不计算未统一口径的“总故障率”。

| 对照项 | 文件依据 | 解释与限制 |
|---|---|---|
| 工程接入故障密集出现 | [BeyondMimic 账本][b-ledger] 的 exp-20261027-001 至 exp-20261028-006 记录 Git 入口、资产准备、镜像 ABI、FK worker 生命周期、日志 API、归一化和严格推理一致性问题；[接入判定][b-api-verdict]、[归一化结果][b-normalization-results] 分别给出对应 scope | 多个适配边界接连暴露，容易形成“运行一直报错”的感受；其中包含主动中断和技术门未过，不能全记为平台崩溃或算法失败 |
| 观察阶段不对称 | [HugWBC 早期账本][h-ledger] 的 exp-20260928-002 / 003 / 004 / 005 同样记录路径导入、配置接线及维度对齐问题；最近 [R33][h-r33-verdict] / [R34][h-r34-verdict] 是训练后的行为门未达 | 最近 BeyondMimic 接入期与 HugWBC 较后期不应直接比较；HugWBC 的历史单模态执行阶段也不同，不从表面报错数量推断模型优劣 |
| 数据与跨运行时链路不同 | [BeyondMimic 需求][b-requirements]、[恢复包][b-resume] 涉及动作参考 / FK / NPZ、Lab 训练及 MuJoCo 连续启停回放；[HugWBC 需求][h-requirements] 为 legged_gym / Isaac Gym 同族移植 | 可推断新增适配边界会增加接入检查面；尚不能据此定量归因故障增加，也不能判定某个算法本身较不稳定 |
| 存在可避免的执行缺陷 | [误停判定][b-exp008-verdict] 明确是助手误解暂停范围；[交付失败判定][b-exp009-verdict] 指出现有 G1 源码已有 SDK 中继目录做法 | 不把它们全部解释为新框架必经成本；应转化为 X10 权限范围检查、X11 可消费交付门，以及 X03 复用既有验证路径的前置核对 |
| 已有进展仍须保留 | [pilot 判定][b-pilot-verdict] 记录训练 / 精度通过、站立与停止子门通过；[短程交付判定][b-delivery-verdict] 只验交付与恢复 | 接入问题清单不代表没有进展，也不能掩盖尚未通过的 GO / 再起步行为门 |

后续基座优化候选：在正式行为实验前，先独立核对实际镜像与库接口、离线资产 / 参考转换、原生配置是否生效、最短 PPO 保存 / 交付 / 下载 / 加载 / 推理对照，以及既有回放适配。每层有可核对结果，保留技术修复与算法实验的不同统计口径。这里是有实例证据支持的前置要求，尚未实施统一 preflight 工具；不为当前任务新建评测基础设施。

14:54 评测接入补充：BeyondMimic [exp003 results][b-native-failed-results] 的 `validContinuousProtocol=false`、`diagnosticBundleDelivered=false` 与 [verdict][b-native-failed-verdict] 说明，固定权重和参考校验虽已通过，评测 reset / step 张量生命周期仍失败，首步终止也没有实际终止项遥测。执行方已 [登记评测修复][b-native-fix-row]，但冷启动派生目标问题只是源码支持的待验解释，尚未隔离为真实机制。

- **补入 X03**：评测器本身须有最短生命周期自检，覆盖冷启动、真实首步、协议间 reset、派生目标初始化、时钟 / root / 关节不被改写、真实终止原因与可交付轨迹。单次模型 forward / 环境创建成功不能替代这些检查。
- **补入 X01 / X02**：CSV 即使记录了“未命中”，统计时仍须读取 scope / valid-protocol 字段。本次是技术接入失败、原诊断预测尚未得到有效检验，不计作动力学迁移主因被否定，也不据此改奖励、放宽 termination 或评价算法优劣。
- 本次没有读取大日志、重跑原生评测、改动执行目录或替执行方实施修复。原生 / 跨仿真假设继续等待有效实际状态证据。

### 10-30 增量证据与范围更新

15:44 补充：

- **X09：联合改善门与候选保全**。[R42 终判][h-r42-verdict] 的匹配混合基线对照显示身体稳定指标改善而速度跟踪误差增加，因此即使身体 / 存活 / 摆臂 / 形态等门通过，适配联合门仍未过。owner [保留两版][h-preserved] 供后续测试，不等于撤销“未达标”、替换接受基线或证明真机有效；不继续自动加时。
- **X10 / X04：暂停与看护交接**。HugWBC loop / README / [R42 RESUME][h-r42-resume] 明确暂停并等待 owner 真机反馈，禁自动恢复。[BeyondMimic loop][b-loop] 新字段记录 owner 禁用执行心跳、外部 AI / 用户负责后续看护；旧 RESUME 仍保留自动唤醒授权，不能据旧说明重新创建心跳。本观察不接管云看护、不通知其他聊天、不改任何任务自动化；暂停 / 看护转交均不代表总体目标结束。
- **X01 / X09**：[BeyondMimic 前向最终判定][b-command-pilot-verdict] 补足最终名义及留出协议的实际量化通过；中途失败没有演变为算法不可能，不能据早期权重推断最终结果。仅前向量化范围命中，不覆盖整体自然度、转向、其他轴或部署接口；[新轮登记][b-yaw-row] 针对缺失转向域，不默认延长旧训练或同时调整接触质量奖励。
- **X02 / X14：质量缺口的有效证据**：[质量报告][b-gait-report] 记载相同权重 / 协议扩展接触遥测后，原数值字段重放一致；区分落脚瞬间滑动、摆腿脚尖擦地与整个支撑期滑动，不能用踝点速度代替真实接触点质量。原量化 GO 门没有覆盖该缺口，owner 的顿感反馈也未被接受为自然度通过。报告没有隔离顿感的唯一根因，未证明循环接缝为主因；本观察未复看原视频、重算轨迹或独立重跑遥测。

14:37 补充：

- **X01 / X02 / X14：接受对象须明确**。[R41 正式判定][h-r41-verdict] 仍为纯策略未达标；[接受快照 manifest][h-accepted-manifest] 与 [控制披露][h-accepted-scope] 记录 owner 接受的是原腿腰模型配合参考双臂的仿真视频，包括当前屈膝。不能回写为全关节策略学习通过、独立训练复现、真机验收或所有原门通过。本观察仅核对落盘声明，未重看视频或独立验证快照文件 SHA。
- **X07 / X09：接受基线与可选改进分开**。快照保存模型、控制脚本、参数、视频及指纹；[R42 登记][h-r42-row] 明确保护接受版本，只执行 owner 要求的一轮适配。新旧训练 / 使用控制分工不同，须显式披露；新轮与匹配零更新混合基线比较实际稳态 / 跟踪改善，奖励增长不替代效果，不增加用户已接受的膝部精进目标，也不因新轮失败自动覆盖接受版本或继续训练。
- **X04：作用域与时间胜于文件名**。本次首读实例 README 尚写“已接受、无 R42、停止训练”，复核时同一 README 已改为 R42 当前任务，loop / row / RESUME 也一致绑定新轮；这是读取期间更新，未将瞬时差异判成违规或擅自停任务。快照内“未创建 R42 / 停止”仍属冻结时点，不是后续授权的全局否定。派生摘要需分开 accepted baseline、当前授权与执行中任务，不能仅靠最近修改时间或一个 accepted 状态推导全部动作权限。
- **结束判断**：接受声明证明该视频 / 控制版本被 owner 接受；后续又有明确一轮适配登记，故继续观察其验收与 owner 后续决定。此时不需要重复请求是否允许训练，也不由本观察推断整个 loop 已正式收束。BeyondMimic 的 loop / RESUME / 账本与中途摘要未见变化，未重复扫描大日志或视频。

13:36 补充：

- **X02 / X08 / X14**：[HugWBC R40 终判][h-r40-verdict] 与 [R41 恢复包][h-r41-resume] 将腰部容忍带的副作用和 pelvis / torso 目标覆盖分开。R41 虽保留原 reward 组件名与尺度，已明确改变测量对象及聚合语义；后续基座应追溯指标 / 成本的对象、坐标、参考、聚合方式和版本，不能仅用组件名称判断“未变”，也不能由静态重算推导训练必然有效。具体双体 max 公式留在任务适配层，不设为通用默认。
- **X01 / X03 / X09**：[BeyondMimic 指令接入终判][b-command-smoke-verdict] 补足原生 / portable actor 一致性通过与实际初始站立失败的分离证据。没有进入的行走 / 停止 / 再起步阶段是缺少有效观察，不能把初始站立失败时的汇总误差当成这些阶段已被完整检验；几何匹配与静态 PD 探针不证明动态稳定支撑。
- **X09 / X14**：BeyondMimic 新轮 [中途摘要][b-command-pilot-interim] 明确同一训练的已保存 checkpoint 对照，并非独立训练复现；model500 完成协议仍未过用户指令速度门。当前训练规模 / 持续指令课程作为已登记功能单元，不作单变量因果解释，不凭早期改善自动延长。执行方要求后续 / 最终权重及留出协议，本观察没有启动、重复或覆盖评测。
- 两边仍没有总体完成或 owner 批准终止 / 收束记录。上述变化属于已登记试验推进，补充现有候选，不新增同义项；未查询云端、读取大日志 / 视频或修改任务实例。

10:40 补充：

- **X01 / X09 / X14**：[HugWBC R39 终判][h-r39-verdict] 明确保留实际手端对称 / 反相 / 对侧协调和原身体多数子门进展，同时标明骨盆与关节分工未过。完整门失败不能被表述为毫无进展，也不能因局部门通过而晋升总体成功。[R40 恢复包][h-r40-resume] 保留匹配父权重与原门，零更新非 pitch PD 诊断未被采用；既有腰带的有限探针不是自动延长或已证明有效。
- **X02 / X03 / X11**：BeyondMimic [原生资产审计][b-command-native-audit] 与 [下载模型检查][b-command-checkpoint] 将上次待验的新资产重算和交付链推进为局部实际证据；保留 `kinematic_candidates_only=true`、`dynamic_feasibility_verified=false` 和 `behavior_acceptance=false`。不能从周期接缝 / 模型有限性推断支撑动态可行或行为成功；本观察没有重跑这些检查。
- **X14**：[BeyondMimic 本轮登记][b-command-row] 明确新命令 / 参考 / 原生任务 / runtime / play 接口需成组变更，前向指令只是阶段范围；不把功能单元组实验统计成某个奖励或单组件的独立因果验证，也不把不支持的转向 / 侧向等主目标内容静默计为已覆盖。当前等待正式回放判定，未读取大日志或视频。

09:37 补充：

- **X02 / X14**：HugWBC [r39 登记][h-r39-row] 将 owner 的肘尖后置 / 前臂方向 / 主要摆动关节形态要求落成新轮显式门，与原身体 / 存活 / 实际协调门共同验收；新参考下的角误差不冒称同目标因果改善。辅助诊断只有部分改善，正式训练仍保留全部学习动作。本观察仅核对登记和恢复摘要，未复核诊断原轨迹、碰撞网格或视频。
- **X09 / X14**：BeyondMimic [exp006 正式终判][b-exp006-verdict] 补足最终权重与实际回放，不再只是中途趋势；短 STOP 子门通过，但 GO / restart 和长 GO 完整门仍失败，不采用奖励精度改动，也不据此作普遍无效结论。旧参考实验按旧门收口，继续 [新目标设计][b-command-design]，不自动延长旧配置；自然训练完成不等于总体 loop 结束。
- **X03 / X14**：BeyondMimic 新设计明确指令坐标层通过只覆盖参考输入契约；真实足端 FK、完整左右步态周期 / 接缝、原生任务、指令回放和实际 CSV / 视频尚待验。新资产须重新核对关联 FK 与续训兼容性，不能复用旧派生张量或绕过旧参考身份守卫。作为已有适配 / 覆盖候选的待验分支，不将新设计说明视为已验证能力。
- **X04**：BeyondMimic loop 已清空当前任务、记录前轮结束并绑定 goalRevision，但仍保留旧 trainingMustContinue / lapChangeReason / 迭代字段；恢复包已在历史段之前新增当前目标节，README 仍停首轮。当前状态按新字段及明确作用域读取，不能凭残留旧字段重启旧任务。本项是摘要派生需求的补充，无需本观察修改实例。

08:33 记录（保留历史时点，当前状态以上述最新补充为准）：

- **X01 / X09**：[BeyondMimic 原生终判][b-native-final-verdict] 已形成有效原生轨迹，先前评测技术失败的等待项已解除；原生跟踪也失败，执行方据此登记匹配父权重 / 预算的奖励精度对照。[exp005][b-interruption-verdict] 是未完成注册训练的行政中断，exp006 为原配置重跑，不能按账本“未命中”字面计为奖励预测失败，也不构成独立种子复现。当时只有中途验收，不能给新奖励作最终结论。
- **X02 / X09**：[HugWBC R37][h-r37-verdict] 与 [R38][h-r38-verdict] 未通过实际完整门；[框架反思][h-r38-reflection] 已转入实际腿位驱动参考的有限诊断，不继续增加奖励 / PD 或从失败终端自动加时。显式参考覆盖须与正式策略分开，不能把辅助诊断结果称作策略已学会。
- **X04**：HugWBC README / RESUME 保留启动看护说明，而账本与 verdict 已终判、loop 已转诊断；BeyondMimic README 和卡级 VERDICT 仍停首轮，恢复包 / loop / 观察摘要进度不同，且当前需求晚于这些摘要。较新 [observation.json][b-exp006-observation] 只证明其记录时的本地观察，不证明现在仍在训练。后续派生摘要需要各字段来源时间和需求版本，无法协调的部分标记未知，不能恢复旧指令。
- **收束检查**：本次已读两边任务卡，BeyondMimic 卡级 VERDICT 为陈旧首轮文本；两边最新实验与需求都没有总体达成或 owner 终止 / 收束记录。继续观察，不启动 OMA 运行代码优化；日志不更新不构成结束证明。没有读取大日志 / 视频、凭据或账号文件，也未执行诊断脚本。

## 4. 什么时候转入基座优化

1. 逐个读取任务卡、最终 verdict / 收束记录与 owner 决策，确认总体目标达成，或 owner 明确批准该 loop 终止 / 收束。
2. 单个云任务 finished、smoke 完成、阶段门通过、暂停、断线、余额不足或日志不更新，都不等于 loop 正式结束。
3. 只有一个 loop 结束时继续观察另一个；两者正式结束后汇总共性证据、优先级和基座现状，再在独立测试工作区实施可逆的 OMA 改进。
4. 结束状态不明确、目标曾变更但缺最终确认，或证据之间矛盾时报告具体缺项，等待所需决策；不擅自替执行方收束任务。
5. 优化范围优先采用已有证据支持的通用机制；任务专用算法、阈值、机器人资产与训练配置留在适配层。在跑实例不自动升级，也不自动发布、合并或改外部资源。

用户后续明确授权的专项按其范围先行：X14 以及 X10 → X12 → X06 → X11 已实施，不能从专项授权扩到其余候选，也不把本地测试完成当作两个 loop 收束。

## 5. 增量记录方法

- 每次恢复先读本文与维护主旨；依次定位两边 loop、账本和新 verdict。
- 对新增问题记录来源文件 / 字段、观察时间、影响范围、基座已有机制、修正候选与未验证项。
- 有变化才更新游标和候选；无变化不新增产物。维护文档的文件修改不接管原执行方的监控或通知。
- HugWBC r24 以后的效果复盘尚未补齐；本次只定位当前轮和共性材料，不把浏览到最新轮等同于全量审计。
- BeyondMimic 已补读 pilot、误停纠正、行政恢复后交付失败及短程交付修复判定；当前训练中间权重对照只作为同训练趋势，未独立运行验收或复看原视频。
- 下次增量游标：HugWBC 保留上次 R42 暂停游标，本次未重扫。BeyondMimic exp004 verdict / 最新 RESUME / loop 的 owner 暂停与双模型包 README 已读，候选阶段命中、保留两版；根 README 和个别 loop 旧字段陈旧。后续只在用户请求时核对明确恢复 / 新反馈及其模型身份，不自动查询云端、重挂看护或扫日志 / 视频。

## 6. 观察记录

| 批次 | 日期 | 记录 |
|---|---|---|
| 双实例基线 | 2026-10-28 | 登记两条任务及初始游标，建立共性候选与转入优化条件；两个总体目标均无收束证据 |
| 18:02 心跳增量 | 2026-10-28 | 补读 HugWBC r32 终判与 r33 有限续训设计、BeyondMimic pilot 正式行为未命中与运行精度证据；更新 X01 / X02 / X04，新增 X09。两个 loop 均未正式收束；任务文件只读 |
| 09:47 心跳增量 | 2026-10-29 | 两 loop 均处于 owner 暂停；补读 BeyondMimic 误停纠正与行政恢复证据，新增高优先级 X10，更新 X01 / X04；暂停不等于收束，未恢复任务或实施基座代码改动 |
| 10:50 心跳增量 | 2026-10-29 | 原执行方已恢复两 loop；补读 HugWBC r33 / r34 未达标、BeyondMimic 交付失败及短程修复验证；更新 X09、新增高优先级 X11。两条总体目标均未收束，任务文件保持只读 |
| 用户故障对照询问 | 2026-10-29 | 对照 BeyondMimic 接入轮 scope 与 HugWBC 早期账本，扩展 X03 前置检查要求；区分接入成本、可避免执行错误与行为未达标，未计算跨任务故障率或归因模型优劣 |
| 11:51 心跳增量 | 2026-10-29 | 补读 HugWBC r35 终判与 r36 碰撞参考修正、BeyondMimic 完整续训终判与零更新诊断登记；补充 X02 / X09 证据，更新观察游标。没有总体收束或新增需用户处理事项，未操作执行目录 |
| 12:48 心跳增量 | 2026-10-29 | 仅补 HugWBC r36 终判 / r37 恢复包，保留局部机制与完整质量门区别；BeyondMimic 未见新判定或诊断产物，不重复登记候选。未发现总体收束或新增需用户处理事项 |
| 14:54 心跳增量 | 2026-10-29 | HugWBC 未见新正式判定；BeyondMimic 原生诊断因评测生命周期错误终判技术未命中并登记修复。补 X01 / X02 / X03 的有效协议与评测器自检要求，不将技术失败当机制证伪；任务目录只读 |
| 用户确认轮次展示 | 2026-10-29 | 新增 X12：所有任务面向用户统一采用 rXX（第 XX 轮），覆盖 README、日志、阶段通知和恢复摘要；维护主旨同步记录偏好，未修改运行代码或重编号任务 |
| 用户确认启动前额度检查 | 2026-10-29 | 新增 X13：训练前核对足额性，不足直接选择池内足额新账号，保留真实数值来源、并发占用与账号上下文检查；仅更新基座文档，未查询或切换账号 |
| 08:33 心跳增量 | 2026-10-30 | 补齐 HugWBC r37 / r38 未达标、BeyondMimic 有效原生诊断和行政恢复；新增 X14 目标覆盖与版本追溯，记录持续行走遗漏及手柄速度控制主目标修订。扩展 X02 / X04 / X09 / X13，保留中断原因与当前云状态未知；未修改任务实例或运行代码 |
| 09:37 心跳增量 | 2026-10-30 | HugWBC r39 已登记启动、待验；BeyondMimic 前轮最终回放未命中，新手柄目标进入设计实现、无当前任务绑定。补 X02 / X03 / X04 / X09 / X14 的证据范围，未新增候选或总体收束判断；任务目录只读，无需用户行动 |
| 10:40 心跳增量 | 2026-10-30 | HugWBC r39 协调有实际进展、完整门未过，r40 单字段腰带探针待验；BeyondMimic 新指令接入已登记，原生 FK / 新权重交付有局部证据、行为仍待验。补现有候选范围，不增同义项、不判总体成功，任务目录只读 |
| 13:36 心跳增量 | 2026-10-30 | 补读 HugWBC R40 未达标与 R41 测量适配登记、BeyondMimic 指令接入行为失败与新轮中途回放；补测量语义追溯、未到达阶段的证据缺口和同训练阶段进展范围。两 loop 均无总体收束依据，未操作实例或通知普通进展 |
| 14:37 心跳增量 | 2026-10-30 | HugWBC 出现 owner 接受的 R41 混合控制快照，随后明确登记仅一次 R42 适配；保留接受版本与原纯策略未达标记录，补接受作用域、冻结产物及后续有限授权边界。README 读取期间更新已复核，不判瞬时冲突为违规；BeyondMimic 未见变化。未操作实例 |
| 15:44 心跳增量 | 2026-10-30 | HugWBC R42 联合适配门未过，owner 保留两版、暂停等真机反馈；BeyondMimic 最终前向量化通过但自然度未接受，报告暴露 GO 接触质量未覆盖，新增转向轮待验。补 X09 / X10 / X14：保留冻结判定、尊重监控交接、逐阶段质量覆盖；未修改实例或接管看护 |
| 用户授权 X14 专项落地 | 2026-10-30 | 将初始交付澄清、首次行为方向验收、增量纠正 / 修订接入 requirement / design / implement / train / tune 与模板。独立安装 / 打包 / 技能结构检查通过，真实任务行为仍待验；不升级两实例，不扩大到其他候选 |
| 09:17 心跳续接与专项完成 | 2026-10-31 | 按用户明确授权完成 X10 → X12 → X06 → X11 的共享 CLI / 规约与旧机制整理，独立回归、安装及打包检查见执行实现记录；未升级实例。增量补读 BeyondMimic owner 局部接受、冻结基线与 exp004 终态待收集，补 X07 / X09 / X14；HugWBC 暂停未变，两 loop 均未正式总体收束，继续观察 |
| 用户关闭定时任务并完成专项收尾 | 2026-10-31 | oma-loop 已置 PAUSED；继续完成本批一致性 / 分发验证，补齐打包遗漏的现有 tools，使用 npm 选出的实际文件验证登记 lint、通知与交付链。不再自动轮询任务证据，保留上次观察游标 |
| BeyondMimic 暂停复盘 | 2026-10-31 | 按用户请求补读 exp004 终判、两版保全包与最新暂停范围；提炼剩余候选，特别补齐 actor 导出 / 有限回放与完整在线控制的契约边界、量化改善但视觉相近时保留基线。仅改基座观察文档，未实施剩余候选或恢复定时任务 |
| 状态 / 判定 / 产物 / 续训专项 | 2026-10-31 | 用户授权 X04 →（X01＋X08）→ X07 → X09 后，在独立工作区实现本地派生摘要、整理共用规约与模板，并回写基座；Node / 安装 / 技能结构 / 包内运行检查通过。未修改任务实例、恢复定时任务或实施其余适配 / 账号自动化 |
| 文件生命周期接入 | 2026-11-03 | 用户授权基座文件控制机制后，以既有 review / results.artifacts / doctor 收拢生成与收尾；增加 stdin 输入并取消新账本递归重读，单轮只读检查不生成报告文件。隔离回归 / 分发 / 包内验证见实现记录；不迁移任务库存，不恢复心跳 |
| 部署契约训练准入 | 2026-11-03 | 用户明确授权解决部署可得性 / 执行差异发现过晚的问题；共用 config / results 和 run preflight，登记硬检查范围、有限 probe、同契约新权重闭环及证据 / 源码变更失效。隔离验证见执行实现增量；不执行真实训练 / 评估、不升级两条实例、不恢复心跳 |

[h-readme]: ../../oma-runs/hugwbc-g1/README.md
[h-loop]: ../../oma-runs/hugwbc-g1/.oma/loop.json
[h-requirements]: ../../oma-runs/hugwbc-g1/.oma/requirements.md
[h-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261028-002/RESUME.md
[h-r23-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261026-004/verdict.md
[h-monitor]: ../../oma-runs/hugwbc-g1/.oma/MONITORING.md
[h-policy]: ../../oma-runs/hugwbc-g1/.oma/monitoring-policy.json
[b-readme]: ../../oma-runs/beyondmimic-g1/README.md
[b-loop]: ../../oma-runs/beyondmimic-g1/.oma/loop.json
[b-requirements]: ../../oma-runs/beyondmimic-g1/.oma/requirements.md
[b-card]: ../../oma-runs/beyondmimic-g1/.oma/cards/beyondmimic_g1_walk_stop/TASK_CARD.md
[b-resume]: ../../oma-runs/beyondmimic-g1/.oma/RESUME.md
[b-local-checks]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-007/local-checks.json
[b-memory]: ../../oma-runs/beyondmimic-g1/.oma/memory.md
[b-behavior-gates]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-007/behavior_gates.json
[h-ledger]: ../../oma-runs/hugwbc-g1/.oma/cards/hugwbc_g1/decision_log_hugwbc_g1.csv
[h-r32-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261028-002/verdict.md
[h-r32-reflection]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261028-002/framework-reflection.md
[h-r32-continuation]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261028-002/continuation-evidence.json
[h-r33-design]: ../../oma-runs/hugwbc-g1/.oma/designs/design-hugwbc-g1-r33.md
[h-r33-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261028-003/RESUME.md
[b-ledger]: ../../oma-runs/beyondmimic-g1/.oma/cards/beyondmimic_g1_walk_stop/decision_log_beyondmimic_g1_walk_stop.csv
[b-pilot-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-007/verdict.md
[b-pilot-results]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-007/results.json
[b-first-parity]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-007/first-save-parity.json
[b-final-parity]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-007/final-save-parity.json
[b-exp008-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-008/verdict.md
[b-exp008-results]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-008/results.json
[b-exp009-recovery]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-009/recovery-confirmed.json
[b-pause]: ../../oma-runs/beyondmimic-g1/.oma/pause.json
[h-r33-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261028-003/verdict.md
[h-r34-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-001/verdict.md
[h-r35-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-002/RESUME.md
[b-exp009-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-009/verdict.md
[b-delivery-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-001/verdict.md
[b-delivery-inspection]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-001/checkpoint-inspection.json
[b-interim-comparison]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-002/evaluation/interim-comparison.json
[b-api-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-004/verdict.md
[b-normalization-results]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-005/results.json
[h-r35-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-002/verdict.md
[h-r36-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-003/RESUME.md
[b-continue-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-002/verdict.md
[b-native-row]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-003/row.json
[h-r36-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-003/verdict.md
[h-r37-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-004/RESUME.md
[b-native-failed-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-003/verdict.md
[b-native-failed-results]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-003/results.json
[b-native-fix-row]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-004/row.json
[h-card]: ../../oma-runs/hugwbc-g1/.oma/cards/hugwbc_g1/TASK_CARD.md
[h-r37-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-004/verdict.md
[h-r38-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-005/verdict.md
[h-r38-reflection]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261029-005/framework-reflection.md
[b-native-final-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-004/verdict.md
[b-interruption-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-005/verdict.md
[b-exp006-observation]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-006/observation.json
[b-longwalk-delta]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-006/longwalk-coverage-delta.md
[b-longwalk-coverage]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-006/evaluation/longwalk_2500/full_reference/coverage-summary.json
[h-r39-row]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-001/row.json
[h-r39-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-001/RESUME.md
[b-exp006-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261029-006/verdict.md
[b-goal-revision]: ../../oma-runs/beyondmimic-g1/.oma/goal-revision.json
[b-command-design]: ../../oma-runs/beyondmimic-g1/.oma/designs/design-beyondmimic-g1-002.md
[h-r39-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-001/verdict.md
[h-r40-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-002/RESUME.md
[b-command-row]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-001/row.json
[b-command-native-audit]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-001/native-gait-audit.json
[b-command-checkpoint]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-001/checkpoint-inspection-model_63.json
[h-r40-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-002/verdict.md
[h-r41-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-003/RESUME.md
[b-command-smoke-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-001/verdict.md
[b-command-pilot-interim]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-002/interim-evaluations.json
[h-r41-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-003/verdict.md
[h-accepted-manifest]: ../../oma-runs/hugwbc-g1/.oma/accepted/r41-reference-arms-20261030/manifest.json
[h-accepted-scope]: ../../oma-runs/hugwbc-g1/.oma/accepted/r41-reference-arms-20261030/assistance-scope.json
[h-r42-row]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-004/row.json
[h-r42-resume]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-004/RESUME.md
[h-r42-verdict]: ../../oma-runs/hugwbc-g1/.oma/experiments/exp-20261030-004/verdict.md
[h-preserved]: ../../oma-runs/hugwbc-g1/.oma/preserved-r41-r42.json
[b-command-pilot-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-002/verdict.md
[b-gait-report]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-002/evaluation/gait_diagnostics/REPORT.md
[b-yaw-row]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-003/row.json
[b-yaw-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-003/verdict.md
[b-accepted-manifest]: ../../oma-runs/beyondmimic-g1/.oma/baselines/g1_joystick_20261030_exp003/manifest.json
[b-contact-row]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-004/row.json
[b-contact-verdict]: ../../oma-runs/beyondmimic-g1/.oma/experiments/exp-20261030-004/verdict.md
[b-retained-models]: ../../oma-runs/beyondmimic-g1/models/20261031_g1_29dof_walk_stop_compare/README.md
