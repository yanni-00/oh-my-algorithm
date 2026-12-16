# HugWBC JSON 文件盘点

扫描时间：2026-10-27T16:21:56.982664+08:00

范围：`oma-runs/hugwbc-g1/.oma/**/*.json`；不含训练代码目录、其他任务或整个项目。只读扫描，未清理、搬移或改变任务文件。
执行中的文件可能继续变化；以下数量对应本次路径枚举。内容哈希用于核对字节级重复，不据此判定文件可以删除。

JSON 总数：**371**。

| 相对 .oma 的目录 | JSON 文件数 |
|---|---:|
| `(root)` | 39 |
| `experiments` | 326 |
| `impl` | 1 |
| `paper` | 3 |
| `templates` | 2 |

## 根目录临时命名文件

按名称 `tmp_*` 或包含 `_tmp.` 筛出 **24** 个；名称仅用于定位，未核验每个文件的消费者、可再生性或保留期限。

- `task023_info_tmp.json`
- `task192_info_tmp.json`
- `tmp_diag.json`
- `tmp_e034.json`
- `tmp_e036.json`
- `tmp_e091.json`
- `tmp_e12.json`
- `tmp_eval.json`
- `tmp_eval12.json`
- `tmp_fill14.json`
- `tmp_fill_lap10.json`
- `tmp_fill_lap9.json`
- `tmp_last_row.json`
- `tmp_r034.json`
- `tmp_r036.json`
- `tmp_r091.json`
- `tmp_r12.json`
- `tmp_r14.json`
- `tmp_r16info.json`
- `tmp_r17_info.json`
- `tmp_r20_fill.json`
- `tmp_r22_row.json`
- `tmp_row_lap11b.json`
- `tmp_row_lap12.json`

## 字节级相同的文件组

以下路径相对 `.oma/`。相同内容可能是有意的轮次快照、模板或输入副本，不等于冗余依赖已确认。

### SHA256 `9d282b61fde1ac90f64b3165cdeb8b9cd40f60f62ca8e1270999cccec515cf5c`

- `experiments/exp-20261026-002/evaluation/seed1/summary.json`
- `experiments/exp-20261026-002/seed1-preliminary.json`

### SHA256 `0e00c6c08527dca2eb044431dd18f0c6d7045b15321995cc483e3cf5f218d16d`

- `experiments/exp-20261026-003/evaluation/seed1/summary.json`
- `experiments/exp-20261026-003/seed1-preliminary.json`

### SHA256 `b00df48ed05b0181a2b1b9882640c4a00444dfabf0ec57cce48526e45ea384e3`

- `experiments/exp-20261027-001/foot-collision-audit.json`
- `experiments/exp-20261027-002/source-foot-collision-audit.json`

### SHA256 `a547f2aae3bc22aad9b412a6a7a0c374f02c90ca3da795d2179aa1b9dab0c8c4`

- `experiments/exp-20261027-002/clearance-baseline.json`
- `experiments/exp-20261027-003/source-clearance-baseline.json`

### SHA256 `83268fcf2212b2fba0a7497b5afd55c12c39063dc332318d18b28b12652fbe8b`

- `experiments/exp-20261027-002/geometry-reference.json`
- `experiments/exp-20261027-003/source-geometry-reference.json`

### SHA256 `0f3f18dc35f62aecd24fc9c9c1660d535b486818ac97930215f24a81748363d7`

- `experiments/exp-20261027-003/curriculum-reconstruction.json`
- `experiments/exp-20261027-004/source-curriculum-reconstruction.json`

### SHA256 `083faa144e1cfa314c4c35e33e016e2b15a02cba4b04861d99339e7600a05e8a`

- `experiments/exp-20261027-003/height-weight-counterfactual.json`
- `experiments/exp-20261027-004/source-height-weight-counterfactual.json`

### SHA256 `77b991bd95fd11a0e3cb69271784b2e9afebb9a40d84c9cc26163d5039d83249`

- `experiments/exp-20261027-004/arm-coordination.json`
- `experiments/exp-20261027-006/source-arm-coordination.json`

### SHA256 `ad49954f9ea78cfe19c5817ede2bfd3c749e33abeb52be542ec7c8f15a23199f`

- `experiments/exp-20261027-004/arm-swing-reference-probe.json`
- `experiments/exp-20261027-006/source-arm-reference-probe.json`

### SHA256 `6400a846dfecf1d45cb932a5e8b2163b3f274826245cdd3acc70226ccb9c696a`

- `experiments/exp-20261027-005/curriculum-reconstruction.json`
- `experiments/exp-20261027-006/curriculum-reconstruction.json`
- `experiments/exp-20261027-007/curriculum-reconstruction.json`

### SHA256 `50eaef0ea824a73260b13d90982b61be524494a0557a230961c2e6d210148ca6`

- `experiments/exp-20261027-006/arm-tracking-diagnosis.json`
- `experiments/exp-20261027-007/source-arm-tracking-diagnosis.json`

### SHA256 `9f31e2b06408b19db4446b45fc9e7ce85ff31591624c7543dbaf4255083909cb`

- `experiments/exp-20261027-006/pitch-weight-counterfactual.json`
- `experiments/exp-20261027-007/source-pitch-weight-counterfactual.json`

## 文件生成逻辑的来源

- `oh-my-algorithm/skills/train/SKILL.md`：登记 JSON、配置先落盘、创建任务与回填输入。
- `oma-runs/hugwbc-g1/.oma/launch_round.ps1`：保存 dry-run、提交 payload、run 回执和状态配置。
- `oma-runs/hugwbc-g1/.oma/finish_round.ps1`：每条训练曲线分别落盘，再形成训练汇总、量化门和任务诊断。
- `oma-runs/hugwbc-g1/.oma/prepare_r30.py`：从上一轮读取诊断，并另写 source-* 副本和课程重建材料。

## 上述生成逻辑文件指纹

| 文件 | SHA256 |
|---|---|
| `oh-my-algorithm/skills/train/SKILL.md` | `81ae2db2a9427b28e4892b2a3205518f932390ef83ba3131a930bfee91ea7f6f` |
| `oma-runs/hugwbc-g1/.oma/launch_round.ps1` | `fb6d76b328cb085c3a4248a7d22979c7e192f6b839a8f65b9e5647eeaf5995a7` |
| `oma-runs/hugwbc-g1/.oma/finish_round.ps1` | `f37ec461cabdc50bcdc3fe523d4e6b371189d2d3afd1b63735922c0b2c6a1275` |
| `oma-runs/hugwbc-g1/.oma/prepare_r30.py` | `468ba482faf6defc1af4fa9fdd814c2bc24f5c3ffd396019e4fa662b9207360f` |

## 归纳与限制

- JSON 用作可恢复状态、命令输入、原始回执 / 曲线、派生结果与审计材料，各自有实际用途。
- 根目录临时命名文件与跨轮 source-* 副本显示产物正在累积；应在基座中补充文件角色、依赖、保留及归档规则。
- 本批不复核 r24 之后的实验效果，也不判定所有副本均可合并；不把文件数量当作算法效率或模型能力的指标。
- 需要检查脚本消费关系和恢复用途后，才能制定清理迁移；在跑实例本批保持原样。
