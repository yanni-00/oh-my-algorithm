# 执行边界、轮次、通知与交付：实现与验证

日期：2026-10-31（Asia/Shanghai）。来源：用户在当前聊天明确要求按 X10 → X12 → X06 → X11 完善 OMA，同时整理重复机制，避免只加不减。此批是等待双 loop 收束规则的专项授权例外，不升级运行实例。

## 实现范围

| 项目 | 当前行为 | 入口 |
|---|---|---|
| X10 分层暂停 / 恢复 | 分开控制 loop、看护、验收、重试；暂停 loop 保留已提交训练，恢复只解除指定暂停；暂停时机器拒绝新轮登记，已授权结果可回填 | `oma run pause/resume --scope …`、decision、resume |
| X12 轮次展示 | 显式 `rN（第 N 轮）` 贯通日志、状态、恢复、登记和终态输出；缺映射或冲突显示未知，不从 lap / 日期推算 | log、status、resume、run、decision 与 config 模板 |
| X06 终态先通知 | 结束 / 失败 / 停止先持久记录，再请求实际通知；跨会话保留待通知状态，实际发送后登记出处；查询失败不写训练失败 | `oma run watch/status/notified` |
| X11 最终模型交付 | 核对绑定任务、注册终端编号、实际文件 SHA、父模型身份和已注册计数推进；文件变化会失效。通知、交付及当前权限通过后才允许最终行为验收 | `oma run verify/status`、resume |

规则统一在 [执行规约](../skills/train/execution.md)。框架适配器负责真实模型加载及有限性检查；通用 Node 层校验检查报告、当前文件与身份，不自行加载任意 ML 模型。中途诊断保留独立范围，不能替代最终交付。

## 整理与状态归属

- 复用 `loop.json.pausedScopes` 存当前权限；显式编辑时兼容读取并移除同义旧布尔字段，不同时维护两套权限。只读兼容旧实例，不批量迁移。
- 复用每轮 `config.json.execution.terminal/delivery` 存终态与交付证据，没有新建持久 pause / notification / delivery JSON。
- [共享工具](../src/utils/execution.js) 统一权限、任务状态解析、轮次与交付核验；[run](../src/commands/run.js) 是共同 CLI 入口。
- 原 [poll_task.sh](../tools/poll_task.sh) 收为兼容启动器，移除其独立状态解析；resume 复用同一查询实现。[恢复说明](../RUNBOOK_RECOVERY.md) 收为入口，train / tune / gradmotion 引用同一规约，删除旧的重复轮询与恢复配方。
- 没有新增依赖或常驻服务；临时文件仅用于写锁、原子更新及现存 watcher 去重。异常锁保留供人工核对，不擅自清理别人的进程。

## 验证证据

历史验证归档：[execution-20261030-e4vnypkx](evidence/oma-maintenance-validation-2026-11-05.md#execution)。原 before / source / fixtures / 安装产物已于 2026-11-05 清理，必要验证结果保留于上述归档。

- [Node 回归结果](evidence/oma-maintenance-validation-2026-11-05.md#execution-execution-tests-tap)：`# tests 14 / # pass 14 / # fail 0`。覆盖暂停不取消训练、拒绝暂停时登记、权限损坏不恢复、看护去重、非终态和查询失败、通知恢复、旧恢复修正幂等、旧 / 新事件格式、轮次冲突、错误 / 父模型拒绝、文件篡改及任务重绑定失效、外部终态交接。测试用合成字节和模拟平台观察，没有查询云端。
- [安装结果](evidence/oma-maintenance-validation-2026-11-05.md#execution-distribution-results-txt)：Codex、Meta-Agent、Cursor、Claude Code 共享规约 / 路径 / 模板分发通过，普通重复安装保留已有用户目标与暂停权限。
- [原生技能格式](evidence/oma-maintenance-validation-2026-11-05.md#execution-skill-validation-txt)：Cursor / Claude Code 的 train、tune、gradmotion 均通过。顺带修正 gradmotion 原有未引用冒号导致的 YAML description 格式错误。
- [打包预览](evidence/oma-maintenance-validation-2026-11-05.md#execution-pack-dry-run-json)：新 CLI、共享工具、执行规约及 config 模板均包含；源码语法、变更行空白、回写前基座新鲜度与回写后测试副本一致性见 [最终检查](evidence/oma-maintenance-validation-2026-11-05.md#execution-final-verification-txt)。
- [包内运行检查](evidence/oma-maintenance-validation-2026-11-05.md#execution-package-results-txt)：补齐原打包清单漏掉的既有 tools，防止源码登记通过、分发后却缺 lint。按 npm 选出的文件另建隔离副本，实际执行 setup、Python lint 登记 / 回填、暂停及离线通知 / 合成交付门，均通过；未发布或安装到任务实例。

## 验证边界

上述项目标记为“基座核心已实现、本地回归通过”。尚未验证真实平台交接、不同框架的实际加载适配或新 loop 行为；合成 checkpoint 测试不等于真实模型加载。旧 Bash 恢复测试未运行，本机未发现 Bash；相关恢复路径由 Node 回归覆盖。

`notified` 记录实际发送事实，本命令不发送聊天消息，也不要求用户再批准一次验收；发送与记录之间的中断仍须核对消息，不能保证消息系统严格 exactly-once。直接 flux API 的启动 / 取消 / 重试仍由执行方按规约检查权限，通用 CLI 没有拦截平台 API。

未操作两条任务的文件、云任务、账号、看护或训练 / 评估；未提交、发布、合并或自动推广。2026-10-31 用户要求关闭定时任务、继续完善本批，oma-loop 已置为 PAUSED；保留观察游标，不自动恢复。其他候选仍等待原条件或新的明确授权。

## 2026-11-03：X02 / X03 部署契约训练准入

来源：用户在 BeyondMimic 复盘后明确授权完善关键缺口，要求考虑架构，避免部署条件晚发现造成重复训练。此批仅实现部署契约准入，不宣称 X02 / X03 所有适配能力已完成。

### 行为与架构整理

- **前置约束**：design 的组件映射先审实际部署信号 / 执行链，impl 检查表的关键未知不能延后到正式训练后；移除“实现完成即训练门自动打开”的表述，并明确 advisory / standalone 不豁免此准入。
- **唯一配置**：本轮 `config.deployment` 登记 target、用户范围出处的文件 / 哈希、stage、观测与 pipeline 契约。有界 probe 引用 config 中实际执行上限，附成功条件与失败分支；formal 引用已有 results 的同契约闭环证据。纯仿真 / teacher 范围须有明确来源，不默认豁免所有新轮，也不允许 agent 为绕门自行降格目标。
- **机器入口**：[共享准入](../src/utils/admission.js) 由 `oma run preflight` 与 decision register 共同调用；登记前检查、lint 后复核来源新鲜度。S4 先分配一次实验、写 config 再登记，S5 完善同一配置，平台 create / run 前重查。不产生并行 ready / preflight JSON，不查询云端或执行适配器脚本。
- **阶段分开**：probe 核对 actor 非仿真独有输入、来源 / 语义 / 有效条件、预处理 / 时序 / 动作 / 保护 / 状态机映射与有界计划；formal 还需要同契约、任务 / 模型身份一致的实际权重闭环声明、具体检查与哈希证据，静态 / parity-only 记录不能放行。它不要求接入权重已学会完整行为；未解释的技术差异不能用“策略不成熟”掩盖。
- **证据复用**：使用 `results.assessment.readiness.deployment`，模型身份复用已有 `results.checkpointInspection` 或 `config.execution.delivery`。checkpoint 文件须匹配检查哈希、已加载且有限、绑定来源任务，不能是未改变的父模型；早期权重保留实际迭代，不冒充最终交付。依旧不把技术准入当行为 / owner / 总体成功。
- **复用与失效**：后续轮直接引用原 config 的 contract 定义。契约对象键序不影响指纹；普通超参数调节可复用，相关源码 / 执行配置、接口条件或原始证据变化则失效；仅更新哈希不能使旧模型证明新契约。来源包括明确给出的外部训练 / 部署代码路径，结果与模型证据留在实例内；链接 / junction 不自动跟随。
- **减少重复**：路径约束从 artifacts 模块提取进既有 paths 工具，文件检查继续复用。暂停检查并入同一训练准入实现；终态看护、既有失败 backfill 与旧记录读取不受新增登记门阻断。未添加依赖、后台服务、独立登记系统或通用机器人估计器。

共享技能细则在 [train/execution.md](../skills/train/execution.md)，design / implement / train / gradmotion 只补各自必要入口；不复制整套条件。新模板默认 target=null，未知阻塞。非强制 setup 会保留旧技能 / 用户配置；新机制须在新安装或明确升级的版本中使用，本次没有自动推广到任何任务实例。

### 本地验证与边界

历史验证归档：[deployment-20261103-7f520d17](evidence/oma-maintenance-validation-2026-11-05.md#deployment)。原隔离工作区已于 2026-11-05 清理。原夹具、模型字节与动态数据均为合成，框架加载由测试声明模拟，不是真实模型验证。

- [Node 回归](evidence/oma-maintenance-validation-2026-11-05.md#deployment-tests-tap)：`# tests 37 / # pass 37 / # fail 0`。涵盖旧执行 / 摘要 / 产物回归及新增准入：未知拒绝、显式研究范围、有界 probe、actor / privileged 真值分组、静态 / 错契约 / 缺门拒绝、模型及源任务绑定、复用既有交付、普通调参复用、源码 / 证据变化失效、外部源码和链接边界、登记期间变化拒绝以及历史 backfill 不受阻。
- [四平台安装](evidence/oma-maintenance-validation-2026-11-05.md#deployment-distribution-results-txt) 与 [技能结构](evidence/oma-maintenance-validation-2026-11-05.md#deployment-skill-validation-txt)：当时最终安装目录为 distribution-release（现已清理）；Codex / Meta-Agent / Cursor / Claude Code 的同一规约、引用与默认未知模板通过，非强制安装保留已有目标和暂停。Cursor / Claude Code 的本批修改技能通过结构校验，验证器使用进程级 UTF-8。
- [打包预览](evidence/oma-maintenance-validation-2026-11-05.md#deployment-pack-dry-run-json) 与 [包内运行](evidence/oma-maintenance-validation-2026-11-05.md#deployment-package-results-txt)：使用 npm 实际选择的文件离线验证 lint / stdin、有限 probe、无证明拒绝 formal、同契约证据放行与源码修改失效，同时保留通知 / 交付 / 文件检查 / 摘要路径。不发布。
- [最终核验](evidence/oma-maintenance-validation-2026-11-05.md#deployment-final-verification-txt)：回写前原文件与本批基线一致，JS 语法 / JSON 格式及回写后与测试副本一致性通过。旧 Bash decision 夹具已补显式研究范围，Bash 套件未运行，其登记 / 回填行为由 Node 覆盖。

机器检查核对的是配置、来源新鲜度、身份与报告一致性，无法仅凭 JSON 证明观测真的可得、估计器误差达标、原生配置实际生效或报告来自真实动态闭环。任务适配器必须运行并如实记录这些验证，将注册上限绑定实际平台启动参数；直接 flux 调用不被此 CLI 拦截。需要相应证据时不得用“全 passed”自填状态代替验证，也不把门通过称为真机许可。未开展真实训练、评估、云平台、机器人或两个实例的升级验证，定时观察仍关闭。

<a id="startup-admission-20261105"></a>

## 2026-11-05：统一新 loop 的安装、最小闭环与资源准入

来源：两条 loop 正式归档后，用户明确授权落实新实例同版本、正式训练前真实最小闭环、启动额度预检与账号隔离，并要求从整体架构整理。未扩展到新的归档系统、后台调度或旧任务升级。

### 架构与实现

- 原部署准入模块整理为 [admission.js](../src/utils/admission.js)，保持一个入口：decision register 检查登记范围 / 部署契约，`oma run preflight` 在启动前完整检查安装、实际运行链与资源。登记通过不等于启动获准；旧记录 backfill / 终态收集仍可执行。
- [installation.js](../src/utils/installation.js) 共用一套资产生成与核对，替换 setup 中重复的 Cursor / Claude Code 分发逻辑。来源记录复用 config.toolchain，不新建版本清单；源码指纹覆盖 CLI / src / skills / templates / configs / tools / AGENTS / package。比较实际安装内容，源码同版本号但内容不同、缺文件或旧技能残留于应安装路径都会阻止启动。普通 setup 不覆盖本地差异且非零退出；显式 --force 只更新工具资产，保留 requirements / memory / config 业务字段、运行状态和标记的用户 overlay。
- 最小运行链仍用 config.execution.pipeline / results.assessment.readiness.runtime，与原 deployment 子项可共用同一验证轮结果。pipeline 钉住环境 / 资产 / 入口 / 归一化 / 保存下载 / 反馈回放来源，bindings 用 JSON pointer 直接引用实际消费的配置字段，指纹同时含解析值与部署契约。相关字段 / 源码 / 证据变化失效，普通学习率等调参可复用原闭环证据，不另开一份准备状态。
- formal 要求验证轮实际任务 finished、新权重身份 / 字节 / 有限性 / 加载及 training 状态、各运行链检查和实际证据；静态 / parity-only 或未完成训练不可放行。首次接入仅允许有明确上限与失败分支的 probe；部署任务沿用 deployment.probe，simulation_only 使用 execution.probe，避免重复配置两份上限。
- [resources.js](../src/utils/resources.js) 为同一启动门提供离线足额判断与账号环境构造。execution.plan 保存实际请求 / 命令，resource 绑定全轮计划指纹；需求、余额、占用、单位、时效均须有原始来源，不估算。候选还须验证同一请求 / 项目 / 资源的账号权限；不足时选择另一个已核验足额候选，未知不当零，错误账号不因余额足够入选。
- `oma run bind-account` 只在尚未创建任务时将候选公开身份写回 config.execution.account，不读账号池、不查询云端、不保存 key。平台适配器给每次子进程传专用 keyEnv / profile / baseUrl；watch / resume 共用该环境且拒绝全局凭据回退。已创建 taskId 不换账号，恢复任务保持原记录与 checkpoint 血源。
- 删除 gradmotion 的独立耗尽后全局登录 / 修改账号池 / 固定预算统计配方；train / tune 引用同一执行规约。移除实验模板中无来源的 estimated_gpu_hours 字段，由实际计划与资源依据替代，不增加另一套预算账本。

### 验证与边界

验证结果集中在 [本批精简证据](evidence/startup-admission-validation-2026-11-05.md)。Node 全量回归包含安装差异、四平台升级保全、同环境最小闭环、实际字段变更失效、部署与运行链共用结果、额度 / 占用 / 时效 / 单位 / 请求权限、账号绑定及查询环境；旧暂停 / 交付 / 摘要 / 经验库回归继续覆盖。另按 npm 实际选中文件验证包内四平台安装、升级保留状态、准入与差异拒绝。

这些是基座实现与本地验证。真实平台的报价 / 余额 / 占用 / 预留接口、原生启动参数消费与框架动态闭环仍由具体任务适配器执行，未在本 session 查询或训练。机器检查不认证 JSON 声明的物理真实性，离线额度观察也不保证并发原子预留；缺实际证据时阻塞，不能填假 passed。直接调用旧 CLI / flux 不受新入口拦截，执行方必须使用指定基座与命令级环境。旧实例缺新字段不迁移、不补造历史成功。

本批使用项目内按需临时工作区，最终只保存精简验证结果；源码副本、安装产物、夹具和 npm 缓存验证后删除，不恢复长期测试目录。未发布、提交、合并或自动升级两条已归档实例，定时任务保持关闭。
