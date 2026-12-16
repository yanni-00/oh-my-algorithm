# 新 loop 启动准入验证（2026-11-05）

来源：本批实际 Node 测试输出与 npm 选中文件的隔离分发检查。此文件集中保存结果，夹具、源码副本、安装产物与缓存验证后删除。

## 验证范围

- 安装 / 升级：CLI 源码身份、技能和模板一致；同版本号不同源码仍拒绝；显式升级保留目标、memory、配置与暂停状态，保留标记的用户 overlay。
- 最小闭环：有界 probe 与 formal 分开；formal 要求实际新权重、训练终态、同运行链和各项证据；实际环境字段改变、源文件 / 证据篡改或 static/parity-only 均拒绝；普通优化器调参可复用。
- 资源 / 账号：实际需求与报价绑定计划；扣除占用、核对单位和时效，账号须能访问确切请求 / 项目；足额候选绑定前不能启动，已有任务不改绑；查询使用专用子进程凭据环境，不回退全局登录。
- 既有执行 / 产物 / 部署 / 摘要 / 公共训练经验回归继续覆盖。

## 全量 Node 回归

命令：基座目录下 `node --test tests`。本机通过 OMA_TEST_ROOT 指定项目内临时夹具目录；不读取实际账号或运行训练。以下从最终输出保留用例名称、结果和计数，省略耗时。

```text
# Subtest: all platforms share rendering/audit; mutable state and explicit overlays survive tooling upgrades
ok 1 - all platforms share rendering/audit; mutable state and explicit overlays survive tooling upgrades
# Subtest: same version number cannot hide changed runtime code or missing installed references
ok 2 - same version number cannot hide changed runtime code or missing installed references
# Subtest: bootstrap is bounded; formal execution needs actual same-pipeline training/delivery/load/rollout proof
ok 3 - bootstrap is bounded; formal execution needs actual same-pipeline training/delivery/load/rollout proof
# Subtest: runtime or evidence changes invalidate closure; ordinary optimizer tuning reuses the pipeline
ok 4 - runtime or evidence changes invalidate closure; ordinary optimizer tuning reuses the pipeline
# Subtest: deployment and runtime closure reuse one source results file and both must pass before formal launch
ok 5 - deployment and runtime closure reuse one source results file and both must pass before formal launch
# Subtest: account choice deducts reservations, binds before launch, and stays attached to the original task
ok 6 - account choice deducts reservations, binds before launch, and stays attached to the original task
# Subtest: unknown, stale, wrong-unit or changed-plan resource observations never mean sufficient
ok 7 - unknown, stale, wrong-unit or changed-plan resource observations never mean sufficient
# Subtest: platform environment uses a dedicated credential reference without changing parent login or falling back
ok 8 - platform environment uses a dedicated credential reference without changing parent login or falling back
# Subtest: task query refuses missing bindings and passes the bound environment to the existing platform adapter
ok 9 - task query refuses missing bindings and passes the bound environment to the existing platform adapter
# Subtest: scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries
ok 10 - scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries
# Subtest: unclassified files, scratch even if indexed, and missing dependencies cannot pass
ok 11 - unclassified files, scratch even if indexed, and missing dependencies cannot pass
# Subtest: bad grouping, duplicate entries, missing required files and malformed indexes are reported
ok 12 - bad grouping, duplicate entries, missing required files and malformed indexes are reported
# Subtest: legacy, corrupt, wrong identity and absent selected rounds stay unknown
ok 13 - legacy, corrupt, wrong identity and absent selected rounds stay unknown
# Subtest: cross-round references are allowed; workspace escapes and junctions are not followed
ok 14 - cross-round references are allowed; workspace escapes and junctions are not followed
# Subtest: stdin registration including new ledger and backfill creates no payload files
ok 15 - stdin registration including new ledger and backfill creates no payload files
# Subtest: bad or ambiguous stdin does not write a ledger; a rejected file input is preserved
ok 16 - bad or ambiguous stdin does not write a ledger; a rejected file input is preserved
# Subtest: unknown scope blocks registration before ledger creation, without side effects or advisory bypass
ok 17 - unknown scope blocks registration before ledger creation, without side effects or advisory bypass
# Subtest: simulation-only research needs explicit sourced scope and grants no deployment success
ok 18 - simulation-only research needs explicit sourced scope and grants no deployment success
# Subtest: bounded deployment probe permits privileged critic truth but refuses simulator actor inputs or unbounded execution
ok 19 - bounded deployment probe permits privileged critic truth but refuses simulator actor inputs or unbounded execution
# Subtest: formal training refuses absent, static/parity-only, failed or wrong-contract closure
ok 20 - formal training refuses absent, static/parity-only, failed or wrong-contract closure
# Subtest: formal proof binds source task, actual checkpoint bytes and non-parent model
ok 21 - formal proof binds source task, actual checkpoint bytes and non-parent model
# Subtest: existing verified delivery is reused without copying the checkpoint inspection into results
ok 22 - existing verified delivery is reused without copying the checkpoint inspection into results
# Subtest: unloaded, empty or escaped model/evidence cannot support formal admission
ok 23 - unloaded, empty or escaped model/evidence cannot support formal admission
# Subtest: unchanged contracts reuse proof across ordinary tuning; source/evidence/contract changes invalidate it
ok 24 - unchanged contracts reuse proof across ordinary tuning; source/evidence/contract changes invalidate it
# Subtest: explicit external code sources work, while escaped evidence, links and incomplete pipelines fail
ok 25 - explicit external code sources work, while escaped evidence, links and incomplete pipelines fail
# Subtest: paused loops block preflight; legacy backfill and terminal collection stay available
ok 26 - paused loops block preflight; legacy backfill and terminal collection stay available
# Subtest: source/config changes during registration lint abort the append
ok 27 - source/config changes during registration lint abort the append
# Subtest: pause/resume scope changes no task binding and preserves independent holds
ok 28 - pause/resume scope changes no task binding and preserves independent holds
# Subtest: paused loop refuses registration before creating a ledger, but preserves authorized backfill
ok 29 - paused loop refuses registration before creating a ledger, but preserves authorized backfill
# Subtest: paused monitoring makes zero queries; pausing during a watch prevents the next query
ok 30 - paused monitoring makes zero queries; pausing during a watch prevents the next query
# Subtest: queued/deploying states remain active; terminal is durable until actual notification acknowledgement
ok 31 - queued/deploying states remain active; terminal is durable until actual notification acknowledgement
# Subtest: query errors and unknown statuses do not become a training terminal; successes reset retry count
ok 32 - query errors and unknown statuses do not become a training terminal; successes reset retry count
# Subtest: duplicate watcher is rejected without a query
ok 33 - duplicate watcher is rejected without a query
# Subtest: round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
ok 34 - round labels use explicit mappings, never lap or date suffix; both trajectory schemas render
# Subtest: delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
ok 35 - delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths
# Subtest: evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
ok 36 - evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence
# Subtest: offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
ok 37 - offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates
# Subtest: fresh platform failure/stop observations request durable notification before failure routing
ok 38 - fresh platform failure/stop observations request durable notification before failure routing
# Subtest: corrupt permissions refuse mutation or recovery instead of resetting to active
ok 39 - corrupt permissions refuse mutation or recovery instead of resetting to active
# Subtest: legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
ok 40 - legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round
# Subtest: offline external terminal handoff preserves paused monitoring and validates source task
ok 41 - offline external terminal handoff preserves paused monitoring and validates source task
# Subtest: shared native index/search/show use --cwd override, preserve files and never create a parallel index
ok 42 - shared native index/search/show use --cwd override, preserve files and never create a parallel index
# Subtest: file-first add uses native parser/validator, preserves source/metadata and rejects duplicates
ok 43 - file-first add uses native parser/validator, preserves source/metadata and rejects duplicates
# Subtest: invalid native metadata or mechanism category never writes a lesson
ok 44 - invalid native metadata or mechanism category never writes a lesson
# Subtest: missing store, damaged index and explicit empty setting fail instead of creating another library
ok 45 - missing store, damaged index and explicit empty setting fail instead of creating another library
# Subtest: native validator rejection rolls back only the new unchanged body and retains the index/source
ok 46 - native validator rejection rolls back only the new unchanged body and retains the index/source
# Subtest: team delete/tag are refused; reindex validates without destroying native summaries
ok 47 - team delete/tag are refused; reindex validates without destroying native summaries
# Subtest: index path escapes and linked category roots fail without following them
ok 48 - index path escapes and linked category roots fail without following them
# Subtest: package default selects the user-designated existing team store without modifying task config
ok 49 - package default selects the user-designated existing team store without modifying task config
# Subtest: summary refresh preserves handwritten content and permissions, stays offline and is idempotent
ok 50 - summary refresh preserves handwritten content and permissions, stays offline and is idempotent
# Subtest: layer declarations stay separate; missing scope/evidence and legacy results stay unknown
ok 51 - layer declarations stay separate; missing scope/evidence and legacy results stay unknown
# Subtest: manual recovery and malformed managed blocks never overwrite summaries
ok 52 - manual recovery and malformed managed blocks never overwrite summaries
# Subtest: source freshness and concurrent text updates preserve the newer evidence
ok 53 - source freshness and concurrent text updates preserve the newer evidence
# Subtest: multiple unresolved cards do not select the current task by directory order
ok 54 - multiple unresolved cards do not select the current task by directory order
1..54
# tests 54
# suites 0
# pass 54
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

## npm 选中文件的最终分发检查

使用 `npm pack --dry-run --json --ignore-scripts` 的实际文件清单构建临时包副本，运行包内 CLI；未发布或全局安装。

```json
{
  "package": "oh-my-algorithm@0.2.0",
  "source_sha256": "bd85d8700cfa653a0f248cd88ece120ba09493cf3a376214ef38668d120b157a",
  "checks": [
    "codex: final npm-selected package, source identity, state-preserving upgrade, bounded-probe admission and asset-drift rejection PASS",
    "meta-agent: final npm-selected package, source identity, state-preserving upgrade, bounded-probe admission and asset-drift rejection PASS",
    "cursor: final npm-selected package, source identity, state-preserving upgrade, bounded-probe admission and asset-drift rejection PASS",
    "claude-code: final npm-selected package, source identity, state-preserving upgrade, bounded-probe admission and asset-drift rejection PASS"
  ],
  "actualCloudCalls": false,
  "actualTraining": false,
  "actualCredentialsRead": false
}
```

包内检查保留了之前生成的合成任务状态，使用最终包显式升级后核对目标、memory、loop 和实验配置字节不变，并执行安装核对、有界 probe 准入和资产差异拒绝。

## 边界

模型字节、平台余额 / 报价 / 账号及动态结果均为合成夹具；原生框架加载和真实反馈行为没有在本 session 实跑。测试证明本地门控和分发行为，不证明报告的物理真实性，也不保证平台并发原子预留。真实任务适配器须提供实际报价、占用、请求权限和运行链证据；缺失时保持未知并阻塞，不能填充假 passed。未查询云端、读取真实凭据、修改全局登录、训练 / 评估或自动升级两个已归档实例。


## 本批回归测试来源

以下为最终通过时基座 tests 中的实际文件 SHA-256；运行代码 / 分发资产的身份另见上方 source_sha256。

收尾确认：本批项目内临时验证工作区已删除，正式测试和本文件保留；新增文档引用已核对，旧长期测试目录未重新创建。

| 文件 | SHA-256 |
|---|---|
| admission.test.js | `3cad148cc32a71084b49aa8b8f16db729d36c089dddad1198b253627212bf8be` |
| artifacts.test.js | `5072a0999641ca42cdbc5861d54359a7ad740f162215eabf445c7be4feac67b3` |
| deployment.test.js | `96b07ed7fb1acfe1b6e868eb14850a374d1addccfaf6cc058e95e7f9fc876487` |
| execution.test.js | `05b24c49075295715d30d56304abb2c340962bacb480c0bab06887e9a1990789` |
| experience.test.js | `d0ea6c7bc4c95b48cdf39b9c6a3fbfdc98011e4ec3d157b943df0beffb63c375` |
| summary.test.js | `1b6f2cbf8eb778abf342bebf28f4dec375e9a8b4767428540fbb9be6059fef4b` |
