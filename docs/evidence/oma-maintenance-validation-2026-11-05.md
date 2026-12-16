# OMA 历史维护验证证据（精简归档）

整理日期：2026-11-05。依据用户授权，将已完成维护批次的必要验证结果归入基座，再删除原隔离测试目录。

## 保留方式与边界

- 每个来源记录原相对路径及原始字节 SHA-256；这些路径是历史标识，不是仍存在的文件链接。
- 小型结果日志保留全文；TAP 保留用例名、通过 / 失败行和计数，省略耗时及 YAML 诊断块；打包 JSON 只保留包身份与实际文件清单。
- 团队库 before / after 哈希清单逐字节相同时只保留一份，并列出两份原文件的 SHA-256。
- 删除源码备份、测试副本、合成任务、安装产物、缓存、一次性验证脚本和冗余中间结果；不再保留完整历史工作区，不能据本文件宣称能原样重放当时环境。
- 本次仅迁移历史证据并核对提取内容 / 引用，没有重新运行历史测试。原记录中的通过不扩展为真实训练、模型加载、云平台或真机验证通过。
- 正式回归测试继续保留在 [tests](../../tests/)，本地回归入口为基座根目录的 `npm test`；安装 / 打包可在按需创建的临时工作区验证，完成后仅保留必要结果。

## 批次索引

- [目标对齐](#goal-alignment)（goal-alignment-20261030-gyvuqmjn）
- [执行控制、轮次、通知与交付](#execution)（execution-20261030-e4vnypkx）
- [派生摘要、判定与续训](#maintenance)（maintenance-20261031-5fnwahnz）
- [文件生命周期](#artifacts)（artifacts-20261103-c8cf5ec8）
- [部署契约训练准入](#deployment)（deployment-20261103-7f520d17）
- [团队训练经验库接入](#lessons)（lessons-20261103-cf014c6a）

<a id="goal-alignment"></a>

## 目标对齐

原工作区：`oma-maintenance-tests/goal-alignment-20261030-gyvuqmjn/`。

<a id="goal-alignment-install-results-txt"></a>

### install-results.txt

来源：`oma-maintenance-tests/goal-alignment-20261030-gyvuqmjn/install-results.txt`；原始 SHA-256：`c07ce0951052c8cff54e05f1a1ccce301facdec8f66f09bf18fbfe6ec60397ec`。

```text
codex: install, shared-reference resolution, templates and non-overwrite PASS
meta-agent: install, shared-reference resolution, templates and non-overwrite PASS
cursor: install, shared-reference resolution, templates and non-overwrite PASS
claude-code: install, shared-reference resolution, templates and non-overwrite PASS
```

<a id="goal-alignment-skill-validation-txt"></a>

### skill-validation.txt

来源：`oma-maintenance-tests/goal-alignment-20261030-gyvuqmjn/skill-validation.txt`；原始 SHA-256：`d1d31cb8e68a6dc31f66416d7330556a92269be962b86470d14609db9d658294`。

```text
cursor/requirement: Skill is valid!
cursor/design: Skill is valid!
cursor/implement: Skill is valid!
cursor/train: Skill is valid!
cursor/tune: Skill is valid!
claude-code/requirement: Skill is valid!
claude-code/design: Skill is valid!
claude-code/implement: Skill is valid!
claude-code/train: Skill is valid!
claude-code/tune: Skill is valid!
```

<a id="goal-alignment-pack-dry-run-json"></a>

### pack-dry-run.json

来源：`oma-maintenance-tests/goal-alignment-20261030-gyvuqmjn/pack-dry-run.json`；原始 SHA-256：`dc4f36be2cf0db9f11207c9a5d2463cab038d1639703195fd03d9b58dd59444a`。

以下由原 JSON 提取包身份与文件路径；大小、模式与打包内部摘要省略。

```text
package=oh-my-algorithm@0.2.0
filename=oh-my-algorithm-0.2.0.tgz
files:
AGENTS.md
bin/oma.js
configs/skill-meta.json
package.json
skills/consolidate/SKILL.md
skills/design/SKILL.md
skills/experiment-analysis/SKILL.md
skills/gradmotion/SKILL.md
skills/implement/SKILL.md
skills/requirement/goal-alignment.md
skills/requirement/SKILL.md
skills/train/SKILL.md
skills/tune/SKILL.md
src/commands/decision.js
src/commands/doctor.js
src/commands/experience.js
src/commands/extract.js
src/commands/go.js
src/commands/index.js
src/commands/log.js
src/commands/resume.js
src/commands/search.js
src/commands/setup.js
src/commands/status.js
src/utils/paths.js
src/utils/print.js
templates/design.md
templates/experiment-config.json
templates/knowledge.md
templates/memory.md
templates/requirements.md
templates/results.json
templates/task_card.md
```

<a id="execution"></a>

## 执行控制、轮次、通知与交付

原工作区：`oma-maintenance-tests/execution-20261030-e4vnypkx/`。

<a id="execution-execution-tests-tap"></a>

### execution-tests.tap

来源：`oma-maintenance-tests/execution-20261030-e4vnypkx/execution-tests.tap`；原始 SHA-256：`84404d26cb981642f4f599c1ce5a73bf98e11e3304db2a5b492714e9a623c521`。

保留测试名、结果与汇总；耗时 / 诊断块省略。

```text
TAP version 13
# Subtest: pause/resume scope changes no task binding and preserves independent holds
ok 1 - pause/resume scope changes no task binding and preserves independent holds
# Subtest: paused loop refuses registration before creating a ledger, but preserves authorized backfill
ok 2 - paused loop refuses registration before creating a ledger, but preserves authorized backfill
# Subtest: paused monitoring makes zero queries; pausing during a watch prevents the next query
ok 3 - paused monitoring makes zero queries; pausing during a watch prevents the next query
# Subtest: queued/deploying states remain active; terminal is durable until actual notification acknowledgement
ok 4 - queued/deploying states remain active; terminal is durable until actual notification acknowledgement
# Subtest: query errors and unknown statuses do not become a training terminal; successes reset retry count
ok 5 - query errors and unknown statuses do not become a training terminal; successes reset retry count
# Subtest: duplicate watcher is rejected without a query
ok 6 - duplicate watcher is rejected without a query
# Subtest: round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
ok 7 - round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
# Subtest: delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
ok 8 - delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
# Subtest: evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
ok 9 - evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
# Subtest: offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
ok 10 - offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
# Subtest: fresh platform failure/stop observations request durable notification before failure routing
ok 11 - fresh platform failure/stop observations request durable notification before failure routing
# Subtest: corrupt permissions refuse mutation or recovery instead of resetting to active
ok 12 - corrupt permissions refuse mutation or recovery instead of resetting to active
# Subtest: legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
ok 13 - legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
# Subtest: offline external terminal handoff preserves paused monitoring and validates source task
ok 14 - offline external terminal handoff preserves paused monitoring and validates source task
1..14
# tests 14
# suites 0
# pass 14
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

<a id="execution-distribution-results-txt"></a>

### distribution-results.txt

来源：`oma-maintenance-tests/execution-20261030-e4vnypkx/distribution-results.txt`；原始 SHA-256：`08f73ae1658bb1ddea5d284c0afddfc9c998056fc58872db32befd334d1cd61c`。

```text
codex: guide distribution, reference paths, config template and existing goal/control preservation PASS
meta-agent: guide distribution, reference paths, config template and existing goal/control preservation PASS
cursor: guide distribution, reference paths, config template and existing goal/control preservation PASS
claude-code: guide distribution, reference paths, config template and existing goal/control preservation PASS
```

<a id="execution-skill-validation-txt"></a>

### skill-validation.txt

来源：`oma-maintenance-tests/execution-20261030-e4vnypkx/skill-validation.txt`；原始 SHA-256：`4e3a6e0516be4c94ce33d9a2c39cfd43473e926cb98541b649a5754c8f27700e`。

```text
cursor/train
Skill is valid!
cursor/tune
Skill is valid!
cursor/gradmotion
Skill is valid!
claude-code/train
Skill is valid!
claude-code/tune
Skill is valid!
claude-code/gradmotion
Skill is valid!
```

<a id="execution-pack-dry-run-json"></a>

### pack-dry-run.json

来源：`oma-maintenance-tests/execution-20261030-e4vnypkx/pack-dry-run.json`；原始 SHA-256：`121317212252c25f7987203b897b9bbec3d0f569170a6d27ef0c9f30b93fdcd2`。

以下由原 JSON 提取包身份与文件路径；大小、模式与打包内部摘要省略。

```text
package=oh-my-algorithm@0.2.0
filename=oh-my-algorithm-0.2.0.tgz
files:
AGENTS.md
bin/oma.js
configs/skill-meta.json
package.json
skills/consolidate/SKILL.md
skills/design/SKILL.md
skills/experiment-analysis/SKILL.md
skills/gradmotion/SKILL.md
skills/implement/SKILL.md
skills/requirement/goal-alignment.md
skills/requirement/SKILL.md
skills/train/execution.md
skills/train/SKILL.md
skills/tune/SKILL.md
src/commands/decision.js
src/commands/doctor.js
src/commands/experience.js
src/commands/extract.js
src/commands/go.js
src/commands/index.js
src/commands/log.js
src/commands/resume.js
src/commands/run.js
src/commands/search.js
src/commands/setup.js
src/commands/status.js
src/utils/execution.js
src/utils/paths.js
src/utils/print.js
templates/design.md
templates/experiment-config.json
templates/knowledge.md
templates/memory.md
templates/requirements.md
templates/results.json
templates/task_card.md
tools/decision_log_lint.py
tools/phase_diag.py
tools/play_metrics.py
tools/poll_task.sh
```

<a id="execution-package-results-txt"></a>

### package-results.txt

来源：`oma-maintenance-tests/execution-20261030-e4vnypkx/package-results.txt`；原始 SHA-256：`00ee9271988adbd96a5cba8f8ab389acdc90d3c7ee9cb3f781f54a020188df26`。

```text
npm-selected package files: setup, actual lint-backed registration/backfill, scoped pause, offline terminal notification and synthetic delivery gate PASS
```

<a id="execution-final-verification-txt"></a>

### final-verification.txt

来源：`oma-maintenance-tests/execution-20261030-e4vnypkx/final-verification.txt`；原始 SHA-256：`23bb5cd7569596bcf2bb1f7fde19f7abfda4c488bfb7a0ad11f43a62510f6c50`。

```text
Final verification: 2026-10-31 Asia/Shanghai
Scope: X10 -> X12 -> X06 -> X11; local OMA base only.
Base/tested-source MATCH AGENTS.md normalized-sha256=2ec3eb261fdbbb2d37e40873dfdbe5a45788406811d9543eeb4899430e0d819e
Base/tested-source MATCH package.json normalized-sha256=3b253d9af62d90235d3bd696bbc662d178390e120b7056b41783c6f4aea0cf90
Base/tested-source MATCH RUNBOOK_RECOVERY.md normalized-sha256=ffb4c37b926258fab94abb5a5304cb8d50f20a127a24592c2d16b4ca7d9078ab
Base/tested-source MATCH bin/oma.js normalized-sha256=ab35f719b8d737544d8b19b36b0dfcdfcb995f1d8d0d89930566ab03c21cccc0
Base/tested-source MATCH skills/gradmotion/SKILL.md normalized-sha256=948f915b3bd6b90a66d4ab634b893f268f758b132b2a14ba8a7014ae0bbdf3db
Base/tested-source MATCH skills/train/execution.md normalized-sha256=02f66cad9bd0bddc2391f4f8435ae744b540ec5939b53b7a5886b46dc7db112d
Base/tested-source MATCH skills/train/SKILL.md normalized-sha256=059c7867e366c3f462aff68cded5b65d753e267ced1348df56c7fb26fcad9371
Base/tested-source MATCH skills/tune/SKILL.md normalized-sha256=43ec7c23ac501d8032c6d77211c489180c78805f069534806fb0ccf1b80ff637
Base/tested-source MATCH src/commands/decision.js normalized-sha256=1e4cb68216ece9b9f4a3edd63c947ad64aa38a6cc7dd48dd145d28f45847205e
Base/tested-source MATCH src/commands/log.js normalized-sha256=feb786f4c85e15f5b134d09fc1e0b70bf111fafb16693b25ead4dab1f4def65b
Base/tested-source MATCH src/commands/resume.js normalized-sha256=aaa3b69b3375e622b1648b805d6592a10da1024ab0e77f85d878e5477dfa5938
Base/tested-source MATCH src/commands/run.js normalized-sha256=97dba19a5cdd6f41d0912afa367c3f707fcb301fbab0e46756a70891b030668c
Base/tested-source MATCH src/commands/status.js normalized-sha256=e8bdce26cad3666da26fca9bc383410749c65996698e0ee88c8e25737768448a
Base/tested-source MATCH src/utils/execution.js normalized-sha256=50d28c06ecd86fc6275331218ecc31071808a61699bcc3171d2e8641b893d5ba
Base/tested-source MATCH templates/experiment-config.json normalized-sha256=f8bbecf8c9bdf796bf66e3860c10c73879a4d9c09056db62e155c7f2af492644
Base/tested-source MATCH tests/execution.test.js normalized-sha256=501113dbabddbcc86044782639c90cc5f3e7d8a3bd72a9e17eefcc27da2cdff6
Base/tested-source MATCH tools/poll_task.sh normalized-sha256=d20651d316d419ef2e3fce8c384c0341660eeb846d1797c4a41212a061fc327b
execution-tests.tap: tests=14 pass=14 fail=0
base-execution-tests.tap: tests=14 pass=14 fail=0
distribution-results.txt: codex: guide distribution, reference paths, config template and existing goal/control preservation PASS | meta-agent: guide distribution, reference paths, config template and existing goal/control preservation PASS | cursor: guide distribution, reference paths, config template and existing goal/control preservation PASS | claude-code: guide distribution, reference paths, config template and existing goal/control preservation PASS
skill-validation.txt: cursor/train | Skill is valid! | cursor/tune | Skill is valid! | cursor/gradmotion | Skill is valid! | claude-code/train | Skill is valid! | claude-code/tune | Skill is valid! | claude-code/gradmotion | Skill is valid!
package-results.txt: npm-selected package files: setup, actual lint-backed registration/backfill, scoped pause, offline terminal notification and synthetic delivery gate PASS
Package includes src/commands/run.js
Package includes src/utils/execution.js
Package includes skills/train/execution.md
Package includes templates/experiment-config.json
Package includes tools/decision_log_lint.py
Package includes tools/poll_task.sh
Documentation links/fences PASS README.md
Documentation links/fences PASS cross-loop-observations.md
Documentation links/fences PASS execution-implementation.md
oma-loop: PAUSED (tool update and persisted state verified)
Bash: not found; legacy shell tests not run
No cloud calls, training, model loading, task-instance upgrade, publish or merge performed. Test checkpoints and platform responses are synthetic.
```

<a id="maintenance"></a>

## 派生摘要、判定与续训

原工作区：`oma-maintenance-tests/maintenance-20261031-5fnwahnz/`。

<a id="maintenance-maintenance-tests-tap"></a>

### maintenance-tests.tap

来源：`oma-maintenance-tests/maintenance-20261031-5fnwahnz/maintenance-tests.tap`；原始 SHA-256：`4aed0b86f0ac6ce0dc951c06cbe63a89b56c98051d4471826781a8d2c754f2d1`。

保留测试名、结果与汇总；耗时 / 诊断块省略。

```text
TAP version 13
# Subtest: pause/resume scope changes no task binding and preserves independent holds
ok 1 - pause/resume scope changes no task binding and preserves independent holds
# Subtest: paused loop refuses registration before creating a ledger, but preserves authorized backfill
ok 2 - paused loop refuses registration before creating a ledger, but preserves authorized backfill
# Subtest: paused monitoring makes zero queries; pausing during a watch prevents the next query
ok 3 - paused monitoring makes zero queries; pausing during a watch prevents the next query
# Subtest: queued/deploying states remain active; terminal is durable until actual notification acknowledgement
ok 4 - queued/deploying states remain active; terminal is durable until actual notification acknowledgement
# Subtest: query errors and unknown statuses do not become a training terminal; successes reset retry count
ok 5 - query errors and unknown statuses do not become a training terminal; successes reset retry count
# Subtest: duplicate watcher is rejected without a query
ok 6 - duplicate watcher is rejected without a query
# Subtest: round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
ok 7 - round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
# Subtest: delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
ok 8 - delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
# Subtest: evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
ok 9 - evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
# Subtest: offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
ok 10 - offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
# Subtest: fresh platform failure/stop observations request durable notification before failure routing
ok 11 - fresh platform failure/stop observations request durable notification before failure routing
# Subtest: corrupt permissions refuse mutation or recovery instead of resetting to active
ok 12 - corrupt permissions refuse mutation or recovery instead of resetting to active
# Subtest: legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
ok 13 - legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
# Subtest: offline external terminal handoff preserves paused monitoring and validates source task
ok 14 - offline external terminal handoff preserves paused monitoring and validates source task
# Subtest: summary refresh preserves handwritten content and permissions, stays offline and is idempotent
ok 15 - summary refresh preserves handwritten content and permissions, stays offline and is idempotent
# Subtest: layer declarations stay separate; missing scope/evidence and legacy results stay unknown
ok 16 - layer declarations stay separate; missing scope/evidence and legacy results stay unknown
# Subtest: manual recovery and malformed managed blocks never overwrite summaries
ok 17 - manual recovery and malformed managed blocks never overwrite summaries
# Subtest: source freshness and concurrent text updates preserve the newer evidence
ok 18 - source freshness and concurrent text updates preserve the newer evidence
# Subtest: multiple unresolved cards do not select the current task by directory order
ok 19 - multiple unresolved cards do not select the current task by directory order
1..19
# tests 19
# suites 0
# pass 19
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

<a id="maintenance-distribution-results-txt"></a>

### distribution-results.txt

来源：`oma-maintenance-tests/maintenance-20261031-5fnwahnz/distribution-results.txt`；原始 SHA-256：`28951867bbcce75728a78645b4b6bb25c32a1952e3f9d2e27c172d66351d4d61`。

```text
codex: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
meta-agent: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
cursor: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
claude-code: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
```

<a id="maintenance-skill-validation-txt"></a>

### skill-validation.txt

来源：`oma-maintenance-tests/maintenance-20261031-5fnwahnz/skill-validation.txt`；原始 SHA-256：`23d2ccca109c0fd83a1f1600c80fba2f67126dbc446b924f5c320c57ee53b9c6`。

```text
cursor/train
Skill is valid!
cursor/tune
Skill is valid!
cursor/design
Skill is valid!
cursor/consolidate
Skill is valid!
claude-code/train
Skill is valid!
claude-code/tune
Skill is valid!
claude-code/design
Skill is valid!
claude-code/consolidate
Skill is valid!
```

<a id="maintenance-pack-dry-run-json"></a>

### pack-dry-run.json

来源：`oma-maintenance-tests/maintenance-20261031-5fnwahnz/pack-dry-run.json`；原始 SHA-256：`5710e6d5b8ed6fbc00b2c6940ddc774350cb81389eeaffa145fb252da3bc1ab9`。

以下由原 JSON 提取包身份与文件路径；大小、模式与打包内部摘要省略。

```text
package=oh-my-algorithm@0.2.0
filename=oh-my-algorithm-0.2.0.tgz
files:
AGENTS.md
README.md
bin/oma.js
configs/skill-meta.json
package.json
skills/consolidate/SKILL.md
skills/design/SKILL.md
skills/experiment-analysis/SKILL.md
skills/gradmotion/SKILL.md
skills/implement/SKILL.md
skills/requirement/goal-alignment.md
skills/requirement/SKILL.md
skills/train/execution.md
skills/train/review.md
skills/train/SKILL.md
skills/tune/SKILL.md
src/commands/decision.js
src/commands/doctor.js
src/commands/experience.js
src/commands/extract.js
src/commands/go.js
src/commands/index.js
src/commands/log.js
src/commands/resume.js
src/commands/run.js
src/commands/search.js
src/commands/setup.js
src/commands/status.js
src/utils/execution.js
src/utils/paths.js
src/utils/print.js
src/utils/summary.js
templates/design.md
templates/experiment-config.json
templates/knowledge.md
templates/memory.md
templates/requirements.md
templates/results.json
templates/task_card.md
tools/decision_log_lint.py
tools/phase_diag.py
tools/play_metrics.py
tools/poll_task.sh
```

<a id="maintenance-package-results-txt"></a>

### package-results.txt

来源：`oma-maintenance-tests/maintenance-20261031-5fnwahnz/package-results.txt`；原始 SHA-256：`1c57280a48e1446b7f48f2778da34a78ec97a5a68f02f1f7f6d54143186e065c`。

```text
npm-selected package files: setup, actual lint-backed registration/backfill, scoped pause, offline terminal notification and synthetic delivery gate and local derived summaries PASS
```

<a id="maintenance-change-sizes-txt"></a>

### change-sizes.txt

来源：`oma-maintenance-tests/maintenance-20261031-5fnwahnz/change-sizes.txt`；原始 SHA-256：`5c01a6b985530f47be4adddebe31b1633a6063f83dad297c0f24e4a9c4667baf`。

```text
AGENTS.md: +8 -2
package.json: +1 -1
bin\oma.js: +5 -0
skills\consolidate\SKILL.md: +22 -124
skills\design\SKILL.md: +1 -0
skills\train\execution.md: +2 -0
skills\train\review.md: +51 -0
skills\train\SKILL.md: +6 -17
skills\tune\SKILL.md: +11 -11
src\commands\resume.js: +32 -8
src\commands\setup.js: +1 -1
src\utils\execution.js: +21 -7
src\utils\summary.js: +132 -0
templates\memory.md: +13 -19
templates\results.json: +57 -62
templates\task_card.md: +15 -11
tests\summary.test.js: +124 -0
```

<a id="maintenance-final-verification-txt"></a>

### final-verification.txt

来源：`oma-maintenance-tests/maintenance-20261031-5fnwahnz/final-verification.txt`；原始 SHA-256：`449539680c31f6418641074f96d134d2a02799442c8047c4909ed8651471dede`。

```text
Final verification: 2026-10-31 Asia/Shanghai
Scope: X04 -> (X01 + X08) -> X07 -> X09; local base implementation and workflow consolidation.
MATCH AGENTS.md normalized-sha256=bedcfbd0f54919be89cb9af3db18eaba899c1bf521fa3e0285958d1d712e1f94
MATCH package.json normalized-sha256=cb12564b4d7d4792c6dc2d5a15e5d86ff49bfd7f8da707dd1da37b8b8ccb22bd
MATCH bin/oma.js normalized-sha256=f5f44535e3a60802ab584772d0502523c7721824a761a20245fb9dbb25a3eca0
MATCH skills/consolidate/SKILL.md normalized-sha256=bf7dabac4d118cef321e6b21249ddf9dc82c345c0c0b38fc1dd8034e0b6e9a3d
MATCH skills/design/SKILL.md normalized-sha256=a99192cc979ba2eeabb3a4b88a444f20a769d4bc3dc06be9b073005dbc153a04
MATCH skills/train/execution.md normalized-sha256=65a770b6d0092dcfb9250fa4cb1851fcad409f4d9a69eb231103b0d31107774f
MATCH skills/train/review.md normalized-sha256=3cdc8057391ee8e825dde84721fad956d6f8ae59e194ddfa682c727b3c2e33a9
MATCH skills/train/SKILL.md normalized-sha256=ca51b6157d4d420bcae53d600a2196a4a6dbb2d445f854ad85e68a66691fab86
MATCH skills/tune/SKILL.md normalized-sha256=68840e4502367032a5df6baef717288054672e11935aac359536c331cc34b8aa
MATCH src/commands/resume.js normalized-sha256=a9296014b9fe28d23a0fae3b3f951881e3410e91fc5446a34bac7c3b8fcced9e
MATCH src/commands/setup.js normalized-sha256=96a5cf67f186ba7f5b234fb3067d1a5f9a5e6c9169fb018d8ea68d2954bee92f
MATCH src/utils/execution.js normalized-sha256=5b957784c36534a91be2fb18bc2e29057b3ec2b053585c4f7ba1fda330ecccc0
MATCH src/utils/summary.js normalized-sha256=3e20dbca381b89f5c5dce971ba48b87580598e115f20a7632a1bf2a5f8fbc4d0
MATCH templates/memory.md normalized-sha256=1fb3ecdd0443a11172523c5222df92c0e83f955b81861d0fb53af4ae5bd323be
MATCH templates/results.json normalized-sha256=38adafe379b2921eb3c6f98132896b2dc5c4e33adff7334860502ae4298be2f1
MATCH templates/task_card.md normalized-sha256=642125170ff63f024312ed85f5875ab58e454df572a5abd80482bbd6458e06f6
MATCH tests/summary.test.js normalized-sha256=1b6f2cbf8eb778abf342bebf28f4dec375e9a8b4767428540fbb9be6059fef4b
Node tests: tests=19 pass=19 fail=0 (synthetic tasks, no cloud)
distribution-results.txt: codex: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS | meta-agent: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS | cursor: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS | claude-code: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
skill-validation.txt: cursor/train | Skill is valid! | cursor/tune | Skill is valid! | cursor/design | Skill is valid! | cursor/consolidate | Skill is valid! | claude-code/train | Skill is valid! | claude-code/tune | Skill is valid! | claude-code/design | Skill is valid! | claude-code/consolidate | Skill is valid!
package-results.txt: npm-selected package files: setup, actual lint-backed registration/backfill, scoped pause, offline terminal notification and synthetic delivery gate and local derived summaries PASS
Package includes src/utils/summary.js
Package includes src/utils/execution.js
Package includes src/commands/resume.js
Package includes skills/train/review.md
Package includes templates/results.json
Package includes templates/memory.md
Package includes tools/decision_log_lint.py
Documentation links/fences PASS README.md
Documentation links/fences PASS cross-loop-observations.md
Documentation links/fences PASS review-implementation.md
oma-loop remains PAUSED; no automation mutation in this batch.
No task instance edits, cloud calls, credentials, training/evaluation, model loading, automatic deletion, commit, merge, publish or instance upgrade.
Workflow/template rules and reference-file presence checks do not independently prove scientific conclusions or real agent behavior.
```

<a id="artifacts"></a>

## 文件生命周期

原工作区：`oma-maintenance-tests/artifacts-20261103-c8cf5ec8/`。

<a id="artifacts-tests-tap"></a>

### tests.tap

来源：`oma-maintenance-tests/artifacts-20261103-c8cf5ec8/tests.tap`；原始 SHA-256：`f963a795335a0eda1a8ffbd984a50caf485ef2744b8317e71f27c55f59af1b63`。

保留测试名、结果与汇总；耗时 / 诊断块省略。

```text
TAP version 13
# Subtest: scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries
ok 1 - scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries
# Subtest: unclassified files, scratch even if indexed, and missing dependencies cannot pass
ok 2 - unclassified files, scratch even if indexed, and missing dependencies cannot pass
# Subtest: bad grouping, duplicate entries, missing required files and malformed indexes are reported
ok 3 - bad grouping, duplicate entries, missing required files and malformed indexes are reported
# Subtest: legacy, corrupt, wrong identity and absent selected rounds stay unknown
ok 4 - legacy, corrupt, wrong identity and absent selected rounds stay unknown
# Subtest: cross-round references are allowed; workspace escapes and junctions are not followed
ok 5 - cross-round references are allowed; workspace escapes and junctions are not followed
# Subtest: stdin registration including new ledger and backfill creates no payload files
ok 6 - stdin registration including new ledger and backfill creates no payload files
# Subtest: bad or ambiguous stdin does not write a ledger; a rejected file input is preserved
ok 7 - bad or ambiguous stdin does not write a ledger; a rejected file input is preserved
# Subtest: pause/resume scope changes no task binding and preserves independent holds
ok 8 - pause/resume scope changes no task binding and preserves independent holds
# Subtest: paused loop refuses registration before creating a ledger, but preserves authorized backfill
ok 9 - paused loop refuses registration before creating a ledger, but preserves authorized backfill
# Subtest: paused monitoring makes zero queries; pausing during a watch prevents the next query
ok 10 - paused monitoring makes zero queries; pausing during a watch prevents the next query
# Subtest: queued/deploying states remain active; terminal is durable until actual notification acknowledgement
ok 11 - queued/deploying states remain active; terminal is durable until actual notification acknowledgement
# Subtest: query errors and unknown statuses do not become a training terminal; successes reset retry count
ok 12 - query errors and unknown statuses do not become a training terminal; successes reset retry count
# Subtest: duplicate watcher is rejected without a query
ok 13 - duplicate watcher is rejected without a query
# Subtest: round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
ok 14 - round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
# Subtest: delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
ok 15 - delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
# Subtest: evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
ok 16 - evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
# Subtest: offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
ok 17 - offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
# Subtest: fresh platform failure/stop observations request durable notification before failure routing
ok 18 - fresh platform failure/stop observations request durable notification before failure routing
# Subtest: corrupt permissions refuse mutation or recovery instead of resetting to active
ok 19 - corrupt permissions refuse mutation or recovery instead of resetting to active
# Subtest: legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
ok 20 - legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
# Subtest: offline external terminal handoff preserves paused monitoring and validates source task
ok 21 - offline external terminal handoff preserves paused monitoring and validates source task
# Subtest: summary refresh preserves handwritten content and permissions, stays offline and is idempotent
ok 22 - summary refresh preserves handwritten content and permissions, stays offline and is idempotent
# Subtest: layer declarations stay separate; missing scope/evidence and legacy results stay unknown
ok 23 - layer declarations stay separate; missing scope/evidence and legacy results stay unknown
# Subtest: manual recovery and malformed managed blocks never overwrite summaries
ok 24 - manual recovery and malformed managed blocks never overwrite summaries
# Subtest: source freshness and concurrent text updates preserve the newer evidence
ok 25 - source freshness and concurrent text updates preserve the newer evidence
# Subtest: multiple unresolved cards do not select the current task by directory order
ok 26 - multiple unresolved cards do not select the current task by directory order
1..26
# tests 26
# suites 0
# pass 26
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

<a id="artifacts-distribution-results-txt"></a>

### distribution-results.txt

来源：`oma-maintenance-tests/artifacts-20261103-c8cf5ec8/distribution-results.txt`；原始 SHA-256：`28951867bbcce75728a78645b4b6bb25c32a1952e3f9d2e27c172d66351d4d61`。

```text
codex: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
meta-agent: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
cursor: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
claude-code: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
```

<a id="artifacts-skill-validation-txt"></a>

### skill-validation.txt

来源：`oma-maintenance-tests/artifacts-20261103-c8cf5ec8/skill-validation.txt`；原始 SHA-256：`371c01c1581fd51be705408ac31982f59e21c309f9dcee58b86f33429944fec5`。

```text
cursor/train
Skill is valid!
cursor/implement
Skill is valid!
cursor/gradmotion
Skill is valid!
claude-code/train
Skill is valid!
claude-code/implement
Skill is valid!
claude-code/gradmotion
Skill is valid!
```

<a id="artifacts-pack-dry-run-json"></a>

### pack-dry-run.json

来源：`oma-maintenance-tests/artifacts-20261103-c8cf5ec8/pack-dry-run.json`；原始 SHA-256：`21be8db9f7a1e0ab68b95be247b488790139622c258732aef02baa4a39e23150`。

以下由原 JSON 提取包身份与文件路径；大小、模式与打包内部摘要省略。

```text
package=oh-my-algorithm@0.2.0
filename=oh-my-algorithm-0.2.0.tgz
files:
AGENTS.md
bin/oma.js
configs/skill-meta.json
package.json
skills/consolidate/SKILL.md
skills/design/SKILL.md
skills/experiment-analysis/SKILL.md
skills/gradmotion/SKILL.md
skills/implement/SKILL.md
skills/requirement/goal-alignment.md
skills/requirement/SKILL.md
skills/train/execution.md
skills/train/review.md
skills/train/SKILL.md
skills/tune/SKILL.md
src/commands/decision.js
src/commands/doctor.js
src/commands/experience.js
src/commands/extract.js
src/commands/go.js
src/commands/index.js
src/commands/log.js
src/commands/resume.js
src/commands/run.js
src/commands/search.js
src/commands/setup.js
src/commands/status.js
src/utils/artifacts.js
src/utils/execution.js
src/utils/paths.js
src/utils/print.js
src/utils/summary.js
templates/design.md
templates/experiment-config.json
templates/knowledge.md
templates/memory.md
templates/requirements.md
templates/results.json
templates/task_card.md
tools/decision_log_lint.py
tools/phase_diag.py
tools/play_metrics.py
tools/poll_task.sh
```

<a id="artifacts-package-results-txt"></a>

### package-results.txt

来源：`oma-maintenance-tests/artifacts-20261103-c8cf5ec8/package-results.txt`；原始 SHA-256：`71bfd75c17e92557c0306b4e28d5a4ff17fda05174a0ebac0f1ff0e4fb3f34ba`。

```text
npm-selected package files: setup, stdin lint-backed register/backfill, scoped read-only artifact audit and scratch detection, pause, offline terminal notification, synthetic delivery and local summaries PASS
```

<a id="artifacts-final-verification-txt"></a>

### final-verification.txt

来源：`oma-maintenance-tests/artifacts-20261103-c8cf5ec8/final-verification.txt`；原始 SHA-256：`bb8dbd14d88dcbd286138b9f802505b3cc63c74ab99aca51b702902177ef1cd2`。

```text
Pre-write baseline freshness, JS syntax / JSON parse and post-write tested-source equality PASS
AGENTS.md
bin/oma.js
skills/gradmotion/SKILL.md
skills/implement/SKILL.md
skills/train/review.md
skills/train/SKILL.md
src/commands/decision.js
src/commands/doctor.js
src/utils/artifacts.js
templates/results.json
tests/artifacts.test.js
```

<a id="deployment"></a>

## 部署契约训练准入

原工作区：`oma-maintenance-tests/deployment-20261103-7f520d17/`。

<a id="deployment-tests-tap"></a>

### tests.tap

来源：`oma-maintenance-tests/deployment-20261103-7f520d17/tests.tap`；原始 SHA-256：`ca7d0d354ac5c46a763f763409f3d5daacd4f459b5c383ed26f135536330583f`。

保留测试名、结果与汇总；耗时 / 诊断块省略。

```text
TAP version 13
# Subtest: scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries
ok 1 - scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries
# Subtest: unclassified files, scratch even if indexed, and missing dependencies cannot pass
ok 2 - unclassified files, scratch even if indexed, and missing dependencies cannot pass
# Subtest: bad grouping, duplicate entries, missing required files and malformed indexes are reported
ok 3 - bad grouping, duplicate entries, missing required files and malformed indexes are reported
# Subtest: legacy, corrupt, wrong identity and absent selected rounds stay unknown
ok 4 - legacy, corrupt, wrong identity and absent selected rounds stay unknown
# Subtest: cross-round references are allowed; workspace escapes and junctions are not followed
ok 5 - cross-round references are allowed; workspace escapes and junctions are not followed
# Subtest: stdin registration including new ledger and backfill creates no payload files
ok 6 - stdin registration including new ledger and backfill creates no payload files
# Subtest: bad or ambiguous stdin does not write a ledger; a rejected file input is preserved
ok 7 - bad or ambiguous stdin does not write a ledger; a rejected file input is preserved
# Subtest: unknown scope blocks registration before ledger creation, without side effects or advisory bypass
ok 8 - unknown scope blocks registration before ledger creation, without side effects or advisory bypass
# Subtest: simulation-only research needs explicit sourced scope and grants no deployment success
ok 9 - simulation-only research needs explicit sourced scope and grants no deployment success
# Subtest: bounded deployment probe permits privileged critic truth but refuses simulator actor inputs or unbounded execution
ok 10 - bounded deployment probe permits privileged critic truth but refuses simulator actor inputs or unbounded execution
# Subtest: formal training refuses absent, static/parity-only, failed or wrong-contract closure
ok 11 - formal training refuses absent, static/parity-only, failed or wrong-contract closure
# Subtest: formal proof binds source task, actual checkpoint bytes and non-parent model
ok 12 - formal proof binds source task, actual checkpoint bytes and non-parent model
# Subtest: existing verified delivery is reused without copying the checkpoint inspection into results
ok 13 - existing verified delivery is reused without copying the checkpoint inspection into results
# Subtest: unloaded, empty or escaped model/evidence cannot support formal admission
ok 14 - unloaded, empty or escaped model/evidence cannot support formal admission
# Subtest: unchanged contracts reuse proof across ordinary tuning; source/evidence/contract changes invalidate it
ok 15 - unchanged contracts reuse proof across ordinary tuning; source/evidence/contract changes invalidate it
# Subtest: explicit external code sources work, while escaped evidence, links and incomplete pipelines fail
ok 16 - explicit external code sources work, while escaped evidence, links and incomplete pipelines fail
# Subtest: paused loops block preflight; legacy backfill and terminal collection stay available
ok 17 - paused loops block preflight; legacy backfill and terminal collection stay available
# Subtest: source/config changes during registration lint abort the append
ok 18 - source/config changes during registration lint abort the append
# Subtest: pause/resume scope changes no task binding and preserves independent holds
ok 19 - pause/resume scope changes no task binding and preserves independent holds
# Subtest: paused loop refuses registration before creating a ledger, but preserves authorized backfill
ok 20 - paused loop refuses registration before creating a ledger, but preserves authorized backfill
# Subtest: paused monitoring makes zero queries; pausing during a watch prevents the next query
ok 21 - paused monitoring makes zero queries; pausing during a watch prevents the next query
# Subtest: queued/deploying states remain active; terminal is durable until actual notification acknowledgement
ok 22 - queued/deploying states remain active; terminal is durable until actual notification acknowledgement
# Subtest: query errors and unknown statuses do not become a training terminal; successes reset retry count
ok 23 - query errors and unknown statuses do not become a training terminal; successes reset retry count
# Subtest: duplicate watcher is rejected without a query
ok 24 - duplicate watcher is rejected without a query
# Subtest: round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
ok 25 - round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
# Subtest: delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
ok 26 - delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
# Subtest: evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
ok 27 - evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
# Subtest: offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
ok 28 - offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
# Subtest: fresh platform failure/stop observations request durable notification before failure routing
ok 29 - fresh platform failure/stop observations request durable notification before failure routing
# Subtest: corrupt permissions refuse mutation or recovery instead of resetting to active
ok 30 - corrupt permissions refuse mutation or recovery instead of resetting to active
# Subtest: legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
ok 31 - legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
# Subtest: offline external terminal handoff preserves paused monitoring and validates source task
ok 32 - offline external terminal handoff preserves paused monitoring and validates source task
# Subtest: summary refresh preserves handwritten content and permissions, stays offline and is idempotent
ok 33 - summary refresh preserves handwritten content and permissions, stays offline and is idempotent
# Subtest: layer declarations stay separate; missing scope/evidence and legacy results stay unknown
ok 34 - layer declarations stay separate; missing scope/evidence and legacy results stay unknown
# Subtest: manual recovery and malformed managed blocks never overwrite summaries
ok 35 - manual recovery and malformed managed blocks never overwrite summaries
# Subtest: source freshness and concurrent text updates preserve the newer evidence
ok 36 - source freshness and concurrent text updates preserve the newer evidence
# Subtest: multiple unresolved cards do not select the current task by directory order
ok 37 - multiple unresolved cards do not select the current task by directory order
1..37
# tests 37
# suites 0
# pass 37
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

<a id="deployment-distribution-results-txt"></a>

### distribution-results.txt

来源：`oma-maintenance-tests/deployment-20261103-7f520d17/distribution-results.txt`；原始 SHA-256：`28951867bbcce75728a78645b4b6bb25c32a1952e3f9d2e27c172d66351d4d61`。

```text
codex: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
meta-agent: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
cursor: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
claude-code: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
```

<a id="deployment-skill-validation-txt"></a>

### skill-validation.txt

来源：`oma-maintenance-tests/deployment-20261103-7f520d17/skill-validation.txt`；原始 SHA-256：`82677122068b13ab983dbf6c14e45261199caad691a47db33da9f33b6b5411b2`。

```text
cursor/train
Skill is valid!
cursor/design
Skill is valid!
cursor/implement
Skill is valid!
cursor/gradmotion
Skill is valid!
claude-code/train
Skill is valid!
claude-code/design
Skill is valid!
claude-code/implement
Skill is valid!
claude-code/gradmotion
Skill is valid!
```

<a id="deployment-pack-dry-run-json"></a>

### pack-dry-run.json

来源：`oma-maintenance-tests/deployment-20261103-7f520d17/pack-dry-run.json`；原始 SHA-256：`78d3032190b94a420a308850c8bf9b3b76a46195f4342b00f519125bac58f80a`。

以下由原 JSON 提取包身份与文件路径；大小、模式与打包内部摘要省略。

```text
package=oh-my-algorithm@0.2.0
filename=oh-my-algorithm-0.2.0.tgz
files:
AGENTS.md
bin/oma.js
configs/skill-meta.json
package.json
skills/consolidate/SKILL.md
skills/design/SKILL.md
skills/experiment-analysis/SKILL.md
skills/gradmotion/SKILL.md
skills/implement/SKILL.md
skills/requirement/goal-alignment.md
skills/requirement/SKILL.md
skills/train/execution.md
skills/train/review.md
skills/train/SKILL.md
skills/tune/SKILL.md
src/commands/decision.js
src/commands/doctor.js
src/commands/experience.js
src/commands/extract.js
src/commands/go.js
src/commands/index.js
src/commands/log.js
src/commands/resume.js
src/commands/run.js
src/commands/search.js
src/commands/setup.js
src/commands/status.js
src/utils/artifacts.js
src/utils/deployment.js
src/utils/execution.js
src/utils/paths.js
src/utils/print.js
src/utils/summary.js
templates/design.md
templates/experiment-config.json
templates/knowledge.md
templates/memory.md
templates/requirements.md
templates/results.json
templates/task_card.md
tools/decision_log_lint.py
tools/phase_diag.py
tools/play_metrics.py
tools/poll_task.sh
```

<a id="deployment-package-results-txt"></a>

### package-results.txt

来源：`oma-maintenance-tests/deployment-20261103-7f520d17/package-results.txt`；原始 SHA-256：`41c5c88147605f37c0d6a77bb57b5e5d9e540b67db7996d763ffc3df70bf5d92`。

```text
npm-selected files: stdin/lint, scope controls, terminal/delivery/summary/artifact regressions plus bounded deployment probe, formal-without-proof rejection, same-contract proof and source-change invalidation PASS (synthetic offline adapters)
```

<a id="deployment-final-verification-txt"></a>

### final-verification.txt

来源：`oma-maintenance-tests/deployment-20261103-7f520d17/final-verification.txt`；原始 SHA-256：`7bc3c9c18f8be88a3d8d1531dd6937d18274e5a21f521563cf9c88509345f53e`。

```text
Pre-write baseline freshness, JS syntax / JSON parse and post-write tested-source equality PASS
AGENTS.md
bin/oma.js
skills/design/SKILL.md
skills/gradmotion/SKILL.md
skills/implement/SKILL.md
skills/train/execution.md
skills/train/SKILL.md
src/commands/decision.js
src/commands/run.js
src/utils/artifacts.js
src/utils/deployment.js
src/utils/paths.js
templates/design.md
templates/experiment-config.json
templates/requirements.md
templates/results.json
tests/artifacts.test.js
tests/deployment.test.js
tests/execution.test.js
tests/l0_decision.sh
```

<a id="lessons"></a>

## 团队训练经验库接入

原工作区：`oma-maintenance-tests/lessons-20261103-cf014c6a/`。

<a id="lessons-tests-tap"></a>

### tests.tap

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/tests.tap`；原始 SHA-256：`fddd979307b5311f8f45373147f486441bb4ded8361bab092f9a52a09e3ff559`。

保留测试名、结果与汇总；耗时 / 诊断块省略。

```text
TAP version 13
# Subtest: scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries
ok 1 - scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries
# Subtest: unclassified files, scratch even if indexed, and missing dependencies cannot pass
ok 2 - unclassified files, scratch even if indexed, and missing dependencies cannot pass
# Subtest: bad grouping, duplicate entries, missing required files and malformed indexes are reported
ok 3 - bad grouping, duplicate entries, missing required files and malformed indexes are reported
# Subtest: legacy, corrupt, wrong identity and absent selected rounds stay unknown
ok 4 - legacy, corrupt, wrong identity and absent selected rounds stay unknown
# Subtest: cross-round references are allowed; workspace escapes and junctions are not followed
ok 5 - cross-round references are allowed; workspace escapes and junctions are not followed
# Subtest: stdin registration including new ledger and backfill creates no payload files
ok 6 - stdin registration including new ledger and backfill creates no payload files
# Subtest: bad or ambiguous stdin does not write a ledger; a rejected file input is preserved
ok 7 - bad or ambiguous stdin does not write a ledger; a rejected file input is preserved
# Subtest: unknown scope blocks registration before ledger creation, without side effects or advisory bypass
ok 8 - unknown scope blocks registration before ledger creation, without side effects or advisory bypass
# Subtest: simulation-only research needs explicit sourced scope and grants no deployment success
ok 9 - simulation-only research needs explicit sourced scope and grants no deployment success
# Subtest: bounded deployment probe permits privileged critic truth but refuses simulator actor inputs or unbounded execution
ok 10 - bounded deployment probe permits privileged critic truth but refuses simulator actor inputs or unbounded execution
# Subtest: formal training refuses absent, static/parity-only, failed or wrong-contract closure
ok 11 - formal training refuses absent, static/parity-only, failed or wrong-contract closure
# Subtest: formal proof binds source task, actual checkpoint bytes and non-parent model
ok 12 - formal proof binds source task, actual checkpoint bytes and non-parent model
# Subtest: existing verified delivery is reused without copying the checkpoint inspection into results
ok 13 - existing verified delivery is reused without copying the checkpoint inspection into results
# Subtest: unloaded, empty or escaped model/evidence cannot support formal admission
ok 14 - unloaded, empty or escaped model/evidence cannot support formal admission
# Subtest: unchanged contracts reuse proof across ordinary tuning; source/evidence/contract changes invalidate it
ok 15 - unchanged contracts reuse proof across ordinary tuning; source/evidence/contract changes invalidate it
# Subtest: explicit external code sources work, while escaped evidence, links and incomplete pipelines fail
ok 16 - explicit external code sources work, while escaped evidence, links and incomplete pipelines fail
# Subtest: paused loops block preflight; legacy backfill and terminal collection stay available
ok 17 - paused loops block preflight; legacy backfill and terminal collection stay available
# Subtest: source/config changes during registration lint abort the append
ok 18 - source/config changes during registration lint abort the append
# Subtest: pause/resume scope changes no task binding and preserves independent holds
ok 19 - pause/resume scope changes no task binding and preserves independent holds
# Subtest: paused loop refuses registration before creating a ledger, but preserves authorized backfill
ok 20 - paused loop refuses registration before creating a ledger, but preserves authorized backfill
# Subtest: paused monitoring makes zero queries; pausing during a watch prevents the next query
ok 21 - paused monitoring makes zero queries; pausing during a watch prevents the next query
# Subtest: queued/deploying states remain active; terminal is durable until actual notification acknowledgement
ok 22 - queued/deploying states remain active; terminal is durable until actual notification acknowledgement
# Subtest: query errors and unknown statuses do not become a training terminal; successes reset retry count
ok 23 - query errors and unknown statuses do not become a training terminal; successes reset retry count
# Subtest: duplicate watcher is rejected without a query
ok 24 - duplicate watcher is rejected without a query
# Subtest: round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
ok 25 - round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
# Subtest: delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
ok 26 - delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
# Subtest: evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
ok 27 - evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
# Subtest: offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
ok 28 - offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
# Subtest: fresh platform failure/stop observations request durable notification before failure routing
ok 29 - fresh platform failure/stop observations request durable notification before failure routing
# Subtest: corrupt permissions refuse mutation or recovery instead of resetting to active
ok 30 - corrupt permissions refuse mutation or recovery instead of resetting to active
# Subtest: legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
ok 31 - legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
# Subtest: offline external terminal handoff preserves paused monitoring and validates source task
ok 32 - offline external terminal handoff preserves paused monitoring and validates source task
# Subtest: shared native index/search/show use --cwd override, preserve files and never create a parallel index
ok 33 - shared native index/search/show use --cwd override, preserve files and never create a parallel index
# Subtest: file-first add uses native parser/validator, preserves source/metadata and rejects duplicates
ok 34 - file-first add uses native parser/validator, preserves source/metadata and rejects duplicates
# Subtest: invalid native metadata or mechanism category never writes a lesson
ok 35 - invalid native metadata or mechanism category never writes a lesson
# Subtest: missing store, damaged index and explicit empty setting fail instead of creating another library
ok 36 - missing store, damaged index and explicit empty setting fail instead of creating another library
# Subtest: native validator rejection rolls back only the new unchanged body and retains the index/source
ok 37 - native validator rejection rolls back only the new unchanged body and retains the index/source
# Subtest: team delete/tag are refused; reindex validates without destroying native summaries
ok 38 - team delete/tag are refused; reindex validates without destroying native summaries
# Subtest: index path escapes and linked category roots fail without following them
ok 39 - index path escapes and linked category roots fail without following them
# Subtest: package default selects the user-designated existing team store without modifying task config
ok 40 - package default selects the user-designated existing team store without modifying task config
# Subtest: summary refresh preserves handwritten content and permissions, stays offline and is idempotent
ok 41 - summary refresh preserves handwritten content and permissions, stays offline and is idempotent
# Subtest: layer declarations stay separate; missing scope/evidence and legacy results stay unknown
ok 42 - layer declarations stay separate; missing scope/evidence and legacy results stay unknown
# Subtest: manual recovery and malformed managed blocks never overwrite summaries
ok 43 - manual recovery and malformed managed blocks never overwrite summaries
# Subtest: source freshness and concurrent text updates preserve the newer evidence
ok 44 - source freshness and concurrent text updates preserve the newer evidence
# Subtest: multiple unresolved cards do not select the current task by directory order
ok 45 - multiple unresolved cards do not select the current task by directory order
1..45
# tests 45
# suites 0
# pass 45
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

<a id="lessons-distribution-results-txt"></a>

### distribution-results.txt

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/distribution-results.txt`；原始 SHA-256：`28951867bbcce75728a78645b4b6bb25c32a1952e3f9d2e27c172d66351d4d61`。

```text
codex: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
meta-agent: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
cursor: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
claude-code: execution/review distribution, reference paths, evidence/memory/config templates and existing goal/control preservation PASS
```

<a id="lessons-skill-validation-txt"></a>

### skill-validation.txt

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/skill-validation.txt`；原始 SHA-256：`9b450c3e5bd7c0e9c1e4db8550cc3ed6ae14fe9a9b2355aa5ed3c5278a4e689b`。

```text
cursor/design
Skill is valid!
cursor/consolidate
Skill is valid!
claude-code/design
Skill is valid!
claude-code/consolidate
Skill is valid!
```

<a id="lessons-pack-dry-run-json"></a>

### pack-dry-run.json

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/pack-dry-run.json`；原始 SHA-256：`ef319dd0bcb99b5ea616c447be521939def4559afbbb3830ca95972e69d92873`。

以下由原 JSON 提取包身份与文件路径；大小、模式与打包内部摘要省略。

```text
package=oh-my-algorithm@0.2.0
filename=oh-my-algorithm-0.2.0.tgz
files:
AGENTS.md
README.md
bin/oma.js
configs/experience.json
configs/skill-meta.json
package.json
skills/consolidate/SKILL.md
skills/design/SKILL.md
skills/experiment-analysis/SKILL.md
skills/gradmotion/SKILL.md
skills/implement/SKILL.md
skills/requirement/goal-alignment.md
skills/requirement/SKILL.md
skills/train/execution.md
skills/train/review.md
skills/train/SKILL.md
skills/tune/SKILL.md
src/commands/decision.js
src/commands/doctor.js
src/commands/experience.js
src/commands/extract.js
src/commands/go.js
src/commands/index.js
src/commands/log.js
src/commands/resume.js
src/commands/run.js
src/commands/search.js
src/commands/setup.js
src/commands/status.js
src/utils/artifacts.js
src/utils/deployment.js
src/utils/execution.js
src/utils/paths.js
src/utils/print.js
src/utils/summary.js
templates/design.md
templates/experiment-config.json
templates/knowledge.md
templates/memory.md
templates/requirements.md
templates/results.json
templates/task_card.md
tools/decision_log_lint.py
tools/phase_diag.py
tools/play_metrics.py
tools/poll_task.sh
```

<a id="lessons-package-results-txt"></a>

### package-results.txt

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/package-results.txt`；原始 SHA-256：`9495df082d22b521f9b634975cc29292fe54e90f497a1dfa8b21d5eb3b0a3271`。

```text
npm-selected files: prior deployment/execution regressions plus configured native shared training index/add/show/validator with no parallel XP store PASS (synthetic offline fixtures)
```

<a id="lessons-final-verification-txt"></a>

### final-verification.txt

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/final-verification.txt`；原始 SHA-256：`03725173714688b2aaeea5f2583bda49a24d2594c46b7e0ab3f82be6fcde36ea`。

```text
Pre-write baseline freshness, JS syntax / JSON parse and post-write tested-source equality PASS
AGENTS.md
bin/oma.js
configs/experience.json
README.md
skills/consolidate/SKILL.md
skills/design/SKILL.md
src/commands/experience.js
tests/experience.test.js
Actual configured default resolution / read-only native index PASS; shared index and all lesson files unchanged; native shared validator PASS.
```

<a id="lessons-shared-native-validation-txt"></a>

### shared-native-validation.txt

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/shared-native-validation.txt`；原始 SHA-256：`375953a6c963f66c64a70e88e24bb968683a0c15c61a2331030c914a34347e72`。

```text
validate_lessons_index: OK
```

<a id="lessons-shared-library-before-sha256"></a>

### shared-library-before.sha256

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/shared-library-before.sha256`；原始 SHA-256：`a5944a4698e7107b51524ff8cabce22407d8c5074ea6dfce7d18e118c078373a`。

```text
3CDD2D7A2A4D5D106AF5128CC619C6AEA1349212FA9AA001F4F4457534906B74 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\_archive\invalidated_index.json
BC0711DD4C1538290204D26028FD41B84A90BA45AA063A2C3880A3737A804120 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\_archive\invalidated\README.md
353C8E835EEC8EBC4CAFA2533D73B93B7AD57E473D867179482EFBA4157E4DEC D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\_archive\invalidated\waist_compensation_mechanism.md
DCFD9A63A7B82DF898FBF1EE4646A9486EFA19AE4DDB6A6A402BD22BDD262AF3 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\LESSONS_LIFECYCLE.md
4D672A2AEC543FD52751B3C76B458F91E792DCF2D8825C953D3FA837D0EC02E9 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\README.md
E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\.gitkeep
F8EF5CC27E07F8AF8C8027054147ABF5E4806A92DFCF7839DDFFC54C4AC3493C D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\arm_compensatory_local_optimum.md
8B633C00B60488C57FFF3395AC2F38CFAE743C2CDB56406A44C4445443D5DD75 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\duty_factor_adjustment.md
1AE96E4005401486A9930E4138966941C40B602BB6AC8ABFEB2D8B3E6249A915 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\feet_air_time_gating.md
5126DA64D78567FCD2FCFB7103159E407B3E711FB50716A9CF64EAB4B9184609 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\flight_phase_emergence.md
46EF7624AE6B120236F838A5AC8E181FF15FE6979031C49BF54638C20CB8C0B7 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\foot_slip_physical_solution.md
4CB604FDB88D60BA3544563102E740BCF8380692A361865ACFC069261589E844 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\gradient_path_symmetry.md
45E93581498D268061C172B7706F477BDF25E0BBDFD057F850EFB61BF73BBBA1 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\minimal_reward_10item_from_scratch_falsified.md
244A11FF129291DE5225D8BFAF9494FBBEEE6132ACF474A5D9B0C5BAF74A4DAF D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\penalty_balance_suicide.md
6F56517559CD2BBD3EDCDF4E87D2DBBC3238F8F1EEE61964B03663B6F17FFCCE D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\per_joint_tracking_formula.md
E24946AA2CAC4C9BB6056E7F0F1EADA208246D2B15ECA9A9A52C8509E51B7D5A D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\reward_function_structure_over_item_count.md
49BDDBE518FCF23E94DE93B15A70EBBF4B2DAAF0DD2523436AC24F099CD3EC98 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\safety_penalty_removal_side_effects.md
8F220656D5299E8EA5258D821E56BAAB15FA9FFF428D3580DE4E7C3A073EA27E D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\slip_ref_role.md
8358AE76358D0A490DF6A633013C0355DE9A2EC567445EA34CE2F5A21E645CE5 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\symmetry_constraint_timing.md
221E1E37391A61CB4BFC5D9DA44884E6DA9D7BF7B199AF1D04F690E59A73F566 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\reward_design\tracking_dof_speed_flight_tradeoff.md
E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\sim_to_real\.gitkeep
7CDC652D8F9AE421FA92B20137FEB478C0449D0EE2A58F01CA6845DD815663A7 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\sim_to_real\ankle_armature_fixes_stance_sim2real_gap.md
9299D0ECAF0B69B3D3EB43056D5A923B1F40B619DA4806E77978A352DFE2E34D D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\sim_to_real\ankle_positive_feedback_safety.md
07636CADB2C246BB8C31C3FA6CFF4D68E6F2DDCBF501089EDA0F8EF79D071A2D D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\sim_to_real\data_driven_pd_tuning.md
FCD531BB15A5FA7A2ECE5E501BA52EF92D86A0C411BC8166F565944A6017B35C D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\sim_to_real\des_spectrum_precheck.md
45B4093B6E027919C24AD498268271E2F9FBC5629B0F018ED47335E8B3CC9564 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\sim_to_real\domain_randomization_coverage.md
BDCF455107442E16370ECB5AAED8D131841521A3F949816ED267CD8AC6747E10 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\sim_to_real\narrow_obs_basin_occasional_success.md
E52E34FA9C142A58CF8B23FE22B4BCD4CDC08625BFDF6AFF0B2CA34F323F99CF D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\sim_to_real\urdf_asymmetry_propagation.md
E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\.gitkeep
56C5E93CE4160296E261DB934C52F7B79831A7E7F1734A7788E04FCABB0DA7F6 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\ankle_coulomb_viscous_dr_does_not_shrink_roll_des.md
2A30E9EB10EAC090DE18CDB0CB6BF7963D19797E7CCC680E896880991A5BF715 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\consistency_over_correctness.md
8F9B52C555141A9DE76DCE01EC3DD8D3D2E7354F77EDB0613AB841083DE754DF D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\low_lift_cycle_metric_duty.md
48D4521208D9C6C16804D93DACF544AA5C33462DDC4729EE76F533F4CE67E614 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\npz_integer_stride_deploy_seam.md
E19FFC7854D6E52421B03A43CEEA349F3B9CCDAFF5C56AA67329582E9C445B86 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\npz_isaac_dof_index_mismatch.md
367DD27DE4DE3461B20C6CCF2FD21B076FB32A873F0726D4D1C3CB5A4811B117 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\policy_fixation_recovery.md
C65F681F0A2F521487E7B22F8916D80731B55BFFF3F5E126F999456F70489EBF D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\ref_data_quality_critical.md
BFADDD42E91D150722AD502459CC2A51A2F77253D18B376C5E9E66CDFFC0D5FC D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\reverse_cmd_curriculum.md
33885E46C792BD48AB822ED2479B594565EF6132C2887C6CC09B8516B257CD14 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\training_dynamics\single_variable_attribution.md
A52D751454DC90862F0C3E5D563964229F5C8EDAF4945D4B61A5EC46566E6964 D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\experience\lessons\validate_lessons_index.py
E0D2C55D291EFBF93868E52B11B6327805020CC06C6E355B15839C09E97058DB D:\工作资料\02机器人\01F1项目\4_locomotion-lab_gitlab\lessons_index.json
```

<a id="lessons-shared-library-after-sha256"></a>

### shared-library-after.sha256

来源：`oma-maintenance-tests/lessons-20261103-cf014c6a/shared-library-after.sha256`；原始 SHA-256：`a5944a4698e7107b51524ff8cabce22407d8c5074ea6dfce7d18e118c078373a`。

与本批 `shared-library-before.sha256` 原始字节完全相同，清单见上一节；不重复存储。


## 迁移与删除核对

- 删除前逐项核对所选原始结果的 SHA-256，全部与归档来源记录一致。
- 实现文档及维护入口已改为本文件的实际章节；迁移链接和锚点逐项核对通过。
- 删除前确认目标为项目根目录下明确授权的 oma-maintenance-tests，目录树不存在链接 / junction；使用原生 PowerShell 按绝对路径删除。
- 删除后确认旧目录不存在，正式 tests 目录与本证据文件仍存在；未执行训练、评估、云操作或修改任务实例。
