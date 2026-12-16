# OMA 双 loop 观察基线

捕获时间：2026-10-28T17:03:02.459424+08:00

本地文件只读观察；未查询云端、未执行任务脚本或独立仿真 / 视频验收。顺序读取不是原子状态快照，源文件后续可继续变化。

## 初始位置

| 实例 | exp_id | stage | status |
|---|---|---|---|
| `hugwbc-g1` | `exp-20261028-002` | `train` | `running_reconciled` |
| `beyondmimic-g1` | `exp-20261028-007` | `train` | `run_acknowledged` |

## 已引用来源指纹

| 引用 | 项目内路径 | SHA256 |
|---|---|---|
| `b-behavior-gates` | `oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-007/behavior_gates.json` | `cb4148ff245206095a8c686b54336029468dafdcc47937e36a574ed8ef8b015c` |
| `b-card` | `oma-runs/beyondmimic-g1/.oma/cards/beyondmimic_g1_walk_stop/TASK_CARD.md` | `96ded79be18c61d68d67841c77e7f3e7b147e0ba77035a3cf4ded651116012e9` |
| `b-local-checks` | `oma-runs/beyondmimic-g1/.oma/experiments/exp-20261028-007/local-checks.json` | `e2aa19f5be02d9d2bd6eeda8890603fcf068165d20d3fe6641725326c67db3d5` |
| `b-loop` | `oma-runs/beyondmimic-g1/.oma/loop.json` | `ef555bac1d508d69dcad4f2350d0843b7de2a9af75998039b3284c76d97614d6` |
| `b-memory` | `oma-runs/beyondmimic-g1/.oma/memory.md` | `399a9d55bc7ac282d66bb54d3185764d498d699893162ba203c5d0c7ab4995e9` |
| `b-readme` | `oma-runs/beyondmimic-g1/README.md` | `dac1373da7da2aec8403c9902205c79c23b60b58b6e8fab9f200e27886139269` |
| `b-requirements` | `oma-runs/beyondmimic-g1/.oma/requirements.md` | `95739d412244d8626d2e6cce2fb76fc1f1f4378dfa7a5bbf0a8c494cc8d81ea3` |
| `b-resume` | `oma-runs/beyondmimic-g1/.oma/RESUME.md` | `9766617100700a841c453b442e10b5059afad61e55a2f44e788d47b1bc15d234` |
| `h-loop` | `oma-runs/hugwbc-g1/.oma/loop.json` | `3b080e40f623c2f72a4250a8d83cda06fbf4413108ed9d7b2f16d90493b406cb` |
| `h-monitor` | `oma-runs/hugwbc-g1/.oma/MONITORING.md` | `d752f6e2b00f610386f110040d66e1df7c3a8f8a57d9bf6c8c0a51ee1f4d93f1` |
| `h-policy` | `oma-runs/hugwbc-g1/.oma/monitoring-policy.json` | `66d67fd858a8bfe44f08c90ead5ba08cea996787db880ef9f74e024156867124` |
| `h-r23-verdict` | `oma-runs/hugwbc-g1/.oma/experiments/exp-20261026-004/verdict.md` | `3f7ea25a6702ef2fe1f86599a80519aac4d3ab67382fc24357590b13ed2d86e5` |
| `h-readme` | `oma-runs/hugwbc-g1/README.md` | `ebe1c26af6c7c826592f042b7bfd88db572b25a1f632e5f873e7effde6de514b` |
| `h-requirements` | `oma-runs/hugwbc-g1/.oma/requirements.md` | `24756af45ebbb055f5faf5cb9212602aa73dd802fca3f12f3ff6b91c27a14373` |
| `h-resume` | `oma-runs/hugwbc-g1/.oma/experiments/exp-20261028-002/RESUME.md` | `28cee63539c939170904f572ed07f73df7b475481ce2b20ef9fe3fc6e75cc7a4` |

## 边界

- 账本仍为原任务真源；本记录不写入任务目录。
- 共性需求是维护方候选，不是已完成的跨任务自动化验证。
- 模型行为、训练成功和总体收束不能由指针或文档存在直接推定。
