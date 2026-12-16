# HugWBC 文件必要性评审

日期：2026-10-31（Asia/Shanghai）。来源：用户要求评判 `hugwbc-g1/.oma/write_round_recovery.py` 所在执行目录大量 Python / JSON / Markdown 文件是否必要；本次只评判，不运行、搬移或删除任务文件。

## 盘点范围与事实

枚举 `oma-runs/hugwbc-g1/.oma/` 下全部普通文件，以相对目录和后缀统计；不含外层 x1-training 训练仓库，不代表整个 HugWBC 项目文件总数。没有打开模型、视频、训练大日志或凭据文件。

| 本地枚举项 | 文件数 |
|---|---:|
| `.oma/` 全部文件 | 2155 |
| JSON | 1016 |
| Python | 88 |
| Markdown | 118 |
| PNG | 501 |
| `.oma/` 根层 Python | 83 |
| `.oma/` 根层 `prepare_r数字.py` | 20 |
| `.oma/` 根层 `finalize_r数字.py`，不含登记专用文件 | 16 |

JSON 中 experiments 子树为 965 个、根层为 40 个；大量材料是历史实验包，不是 1016 份当前状态。PNG 中 500 张位于 `experiments/exp-20261030-003/reference-execution/r41-full-reference-g1pd/video/frames/`，另有一张 owner-pose-audit 图；未逐帧复核，不据数量判可删。

## 必要性判定

| 类别 | 实际样本 / 依据 | 判断 |
|---|---|---|
| 当前控制与冻结输入 | [loop](../../../oma-runs/hugwbc-g1/.oma/loop.json)、任务卡 / decision_log、本轮 config / row / gates | 必须保留权威记录；恢复只读取相关当前轮，不应把所有旧轮输入当当前指令 |
| 行为与接受证据 | [保全索引](../../../oma-runs/hugwbc-g1/.oma/preserved-r41-r42.json)、accepted 模型 / 控制 / 视频、原始 CSV、审阅和终判 | 属于可追溯成果，不因用户平时不看而失去价值；历史证据可归档但不能用摘要无条件替代 |
| 可复用执行 / 评分工具 | [finish_round.ps1](../../../oma-runs/hugwbc-g1/.oma/finish_round.ps1) 实际引用 score_upright.py、summarize_training.py、臂部诊断等 | 有实际调用关系，必要的是能力与可重现代码版本；可以统一入口，不要求一轮复制一套 |
| 一次性准备 / 收尾 / 状态写入脚本 | prepare_r24 / r42、finalize_r28 / r42、[write_round_recovery.py](../../../oma-runs/hugwbc-g1/.oma/write_round_recovery.py) | 当时执行有用途；已完成后通常不是持续运行依赖。适合归档或由参数化工具承接；部分包含本轮验收逻辑，不能全部当垃圾 |
| 临时请求 / 回填输入 / API 快照 | tmp_*、create_r*.json、backfill.json、cloud-status 等 | 属于工作或审计材料，必要性取决于是否是唯一回执、冻结输入或恢复依赖；无需一直散落当前根目录，未逐项证明可删除 |
| 重复副本 / 派生缓存 | source-* 副本、评分摘要、视频帧、__pycache__ | 存在可收拢空间；保留原始来源、重建方法与必要审阅证据后，再核对引用关系。字节相同或可重建不自动等于现在可删 |

## 指定脚本的具体评判

`write_round_recovery.py` 读取 config / row / gates，写本轮 RESUME、根 README 和 impl/github.json；不进行训练、模型推理或指标评分。它承担文档与指针更新功能，不是算法本体必需文件。

- 本轮 RESUME / 根 README / loop 当前明确为 owner 暂停等待真机反馈；脚本却固定写“Watcher started”“已有看护”，不能重新作为当前操作指令使用。
- 脚本假设 README 含 `\n---\n` 分隔符；本次读取的 README 不含该分隔符。该假设已经失效，并且脚本源码先写 RESUME、后解析 README，不能把它当安全的当前恢复入口。
- 本次在 `.oma`、`.claude`、tools 下 Python / PowerShell / Shell / JS / Markdown 中查精确文件名，未见其他文件对它的静态引用。手工命令和动态调用不在此证明范围内，不能推断它从未执行。
- 结论：属于历史文档生成工具，可考虑归档 / 由基座共享摘要功能接替；没有依据要求它必须永久留在活动根目录。本任务实例未升级新基座，也没有执行替换。

`finalize_r42.py` 不只是“写几行日志”：它读取冻结证据、核对模型 / 视频身份、聚合门、写 results / verdict / backfill 输入并更新指针与镜像。其功能有价值；该文件硬绑定本轮路径、目标和结论生成方式，因此宜保留为历史验收代码，后续提炼公共收尾工具，不能直接反复运行当作通用执行器。

## 已核验的重复样本

以下两对实际读取诊断 JSON 做 SHA256 比较，均为字节相同；没有读取 API 请求或凭据文件：

| 源文件与副本（均相对 `.oma/`） | SHA256 |
|---|---|
| `experiments/exp-20261027-001/foot-collision-audit.json` 与 `experiments/exp-20261027-002/source-foot-collision-audit.json` | `b00df48ed05b0181a2b1b9882640c4a00444dfabf0ec57cce48526e45ea384e3` |
| `experiments/exp-20261027-002/geometry-reference.json` 与 `experiments/exp-20261027-003/source-geometry-reference.json` | `83268fcf2212b2fba0a7497b5afd55c12c39063dc332318d18b28b12652fbe8b` |

它们支持“重复副本可以改成带指纹引用”的优化方向；已有冻结哈希、旧脚本路径或重放可能依赖副本位置，当前没有完成迁移与恢复验证，不列为已确认可直接删除清单。

## 结论与边界

并非所有文件都必须让 ChatGPT 长期保留在活动目录或逐轮阅读。必要成果、历史证据、通用工具、一次性胶水和可重建缓存混放，是当前目录膨胀与可理解性差的主要工程表现；本次没有计算“可删比例”或声称已逐文件审计全部依赖。

此前 X07 已落地的是产物治理规则 / 模板，不是该实例的历史文件迁移、合并或清理。后续需进一步约束“一轮一脚本 / 一诊断一份副本”的生成方式，并在实际迁移前核对消费者和保全包恢复。该工作延续 X07，不新建同义候选。


## 2026-11-03 续接：建议可删除的首批具体名单

本节最初记录用户要求的删除建议。随后用户明确授权“删除这31个文件”，已于 2026-11-03 执行；下表保留为删除操作记录，不代表全部可删文件已审完。

本次建议列入删除候选：**31 个 JSON**，其中根层临时输入 **8 个**、实验内已完成回填输入 **23 个**。逐一将 payload 字段与对应已终判 decision_log 行核对：note / note_append 已包含在当前 note，其他登记字段相符；原待定 outcome 已被终判替代的情况单独允许，不将待定原样冒称最终结果。唯一账本仍保留。

账本：`cards/hugwbc_g1/decision_log_hugwbc_g1.csv`；本次 SHA256：`4593587e032ed9ec64be9acabbdd2d70752f76048147295aaee0f23c523dbed1`。保全索引 / manifest / prelaunch-evidence 未发现这些候选的路径引用；根层临时输入未见脚本 / Markdown 精确文件名引用。回填脚本中可见 backfill.json 的写入生成逻辑，完成后的 CLI 输入不再作为训练、推理或评分的原始证据。本次静态检查不能穷尽仓库外消费者或其他聊天的手工命令。

删除建议只针对下表完整路径，不使用 tmp_* / backfill*.json 通配符。若后续实际删除，先复核文件哈希与账本是否仍匹配；保留原始结果、冻结输入、模型和审阅记录。

| 文件（相对 .oma） | 对应已终判实验 | SHA256 |
|---|---|---|
| `experiments/exp-20261021-001/backfill-fields.json` | `exp-20261021-001` | `84b5662d1faaf500b80a29551dcefe461977dd478042920909ba3e70f40db2c0` |
| `experiments/exp-20261026-001/backfill-fields.json` | `exp-20261026-001` | `dd72146769dd6fb5c6440ca6ebc3eba1a9edc7c141dd123f1fe2b58cfc83513a` |
| `experiments/exp-20261026-003/backfill.json` | `exp-20261026-003` | `899687c838cbf87ad840b77b7251a9fb35f259189b6fa09b994141c331cb6a8e` |
| `experiments/exp-20261026-004/backfill.json` | `exp-20261026-004` | `d687dea05da3ab4a7342063851415baec325c732b19ae79f5081239607cc5f1d` |
| `experiments/exp-20261027-001/backfill.json` | `exp-20261027-001` | `e5ee03eb858368db6fd85d33d5a348e67e160ede4d3b20a2ac4c16f4321b6418` |
| `experiments/exp-20261027-002/backfill.json` | `exp-20261027-002` | `8d8f6e9ddd3361fc5f32b62b73fac09f7ce527f0aeeacdb50d51e10e1f61e3f8` |
| `experiments/exp-20261027-003/backfill.json` | `exp-20261027-003` | `2d7175926b633fe1d3a011bd484ae84d06ab0bfc89ead158f1273ad6f1bacbae` |
| `experiments/exp-20261027-004/backfill.json` | `exp-20261027-004` | `73c3fccba151e0c89d72e97a236b2e0bb24ce2e8e516111a8e0adc87a5c0f52a` |
| `experiments/exp-20261027-005/backfill.json` | `exp-20261027-005` | `75601c4f4b0b64212e6ff7b3dd38025fe7224c2a10bf949a40bd832d2cbc868f` |
| `experiments/exp-20261027-006/backfill.json` | `exp-20261027-006` | `51d78c334815c76252dbde4eff94afffa8aaf0a84a3dfc599252fdfe5e3753aa` |
| `experiments/exp-20261027-007/backfill.json` | `exp-20261027-007` | `9bfe9e0011f047e2b1abdd549b4bdb309562649cffef2072edd707f8d41fd26f` |
| `experiments/exp-20261028-001/backfill.json` | `exp-20261028-001` | `ce1771017827719b034af9d3c445b3dabbcb485d89c3fd59f1953f17a9aaa33f` |
| `experiments/exp-20261028-002/backfill.json` | `exp-20261028-002` | `79301ecae5500d7b498f3164eac9181a7c4f9622481062c74e8a31a31e8f582d` |
| `experiments/exp-20261028-003/backfill.json` | `exp-20261028-003` | `e74f958ba1379876f7ee6ee2ac290cbff2597259a82e5db555b86e0f3a049f09` |
| `experiments/exp-20261029-001/backfill.json` | `exp-20261029-001` | `8b89e1c09f04f23c869a723594ff51cebab03b7cb6763719365d88d5a69d96ce` |
| `experiments/exp-20261029-002/backfill.json` | `exp-20261029-002` | `c1ee650325a240e1b9c35137da8ab41479ffcc9441ff1856eecb19bf215538dd` |
| `experiments/exp-20261029-003/backfill.json` | `exp-20261029-003` | `2627ce4c059a60b7b5e6b4defce42436bce0fe9ad8c4e61f022325e69a1f8c3c` |
| `experiments/exp-20261029-004/backfill.json` | `exp-20261029-004` | `25c6daf9ce1960a919f808bbfd80ca1ed62e46bdeac4ab59325739ef560332af` |
| `experiments/exp-20261029-005/backfill.json` | `exp-20261029-005` | `4c934e07bef58ba1e283587fd8cb56bc12247361ce76f7d3f191b7b2e985ea23` |
| `experiments/exp-20261030-001/backfill.json` | `exp-20261030-001` | `16b51f98b8ceae0984e0cb44510ae93980f8b4e806b72f90240e2588dbe3a97c` |
| `experiments/exp-20261030-002/backfill.json` | `exp-20261030-002` | `42dc0f95d9656110183332bf721ad0e9be8d167fc999e8b17a16d9a827c3ff04` |
| `experiments/exp-20261030-003/backfill.json` | `exp-20261030-003` | `98b20ab141b4501d512738388d23a8731ed18f4b2964e629238a00a5447804bd` |
| `experiments/exp-20261030-004/backfill.json` | `exp-20261030-004` | `1f42ca4145b2baf195462154abb280e7416a10068138ac0edc8afbfab046c2cd` |
| `tmp_fill14.json` | `exp-20261014-001` | `dd4433cda5a2cba6103bd600d82b74fc58b93f51af36ab7d2ae17fd362678ca8` |
| `tmp_fill_lap10.json` | `exp-20261020-002` | `2b72f6bc69fc53db3ce7c1dba1a0da43350a6d4487d7489e6247d8d0e5731368` |
| `tmp_fill_lap9.json` | `exp-20261019-001` | `530e8dcd80acacb64ef7dc50382d5501b8d3cf787928d170eb0b4ec966ff36d3` |
| `tmp_last_row.json` | `exp-20261026-002` | `6949745d2cdb81b219158df42e8b095394415897b6140cf75907b15f368274c9` |
| `tmp_r20_fill.json` | `exp-20261026-001` | `c608ecb8a5c116567ccecb6c1ec9ea13d59c3bfaf3da694b16b4696c5c5aa52b` |
| `tmp_r22_row.json` | `exp-20261026-003` | `cc6fdf697f78af8f0512019a84c4ad09d1c14524d2b9b6c88d535e59a99e5358` |
| `tmp_row_lap11b.json` | `exp-20261021-001` | `ae03ae0df103de068096721928a0d2075a0ccf041ae4970b9b30b367ae8a81c5` |
| `tmp_row_lap12.json` | `exp-20261026-001` | `c227cf65dc8208b8b44fa9de9629f47fc15f535a4266c80e43b3ead4c0d75d3b` |

暂不删除 `experiments/exp-20261026-002/backfill-fields.json`：其内容未能与当前账本匹配，可能涉及旧判定 / 更正历史，需先解释差异。`backfill-correction.json`、owner 接受记录等不在本批候选内，不能扩大成同名文件批量删除。

Python / Markdown 本批没有列出已确认可直接删除的文件。根层 `audit_reference_execution.py` 虽与接受快照副本字节相同，但 `freeze_accepted_reference.py` 仍引用根层源文件；全局与 R42 的 impl-checklist.md 虽字节相同，也分别承担当前入口与历史快照角色。一轮一份的 prepare / finalize、旧恢复与设计说明优先归档，之后再按来源完整性决定是否删除；不把它们全部说成运行必需，也不凭未见静态引用就断言可删。

### 执行结果（2026-11-03）

- 按用户明确授权，仅删除上表 31 个 JSON：根层临时输入 8 个、实验内已完成回填输入 23 个。逐路径确认位于指定 `.oma` 内、非目录、无路径重解析，并复核 SHA256、终判账本匹配及冻结清单引用后，以 LiteralPath 非递归删除。
- 删除后逐项确认这 31 个文件均已不存在；实际重新枚举 `.oma/**/*.json`：删除前 1016 个，删除后 985 个。
- 账本、loop、保全索引、R42 config / results / gates 和暂缓删除的旧 backfill-fields.json 均核对哈希未变；账本 SHA256 仍为本节记录值。
- 未删除 Python / Markdown、模型、原始数据或其他 JSON；未启动 / 停止训练或看护，也未恢复定时任务。

