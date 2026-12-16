# -*- coding: utf-8 -*-
"""decision_log_lint.py — decision_log 自动质检闸机（SPEC v0.7 机器化优先落地，20260920）

用法：
  python decision_log_lint.py <csv或txt账本路径> [--stage register|backfill] [--card-config <任务卡json>]

- --stage register : S4 登记前检查（硬门，违规退出码 1）
- --stage backfill : S8 回填前检查（含终判行规则）
- 不带 --stage     : 全文件审计（对每行按其当前状态套用对应规则）
- --card-config    : 域专属规则接口（如 reward 配方距离度量），未提供则跳过并提示

退出码：0 = 通过（可含警告）；1 = 存在硬错误（机器拒绝登记/回填）
"""
import argparse
import csv
import re
import sys
from datetime import datetime

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

REQUIRED_FIELDS = ["date", "exp_ref", "change", "source", "adopted", "prediction", "outcome", "note"]
SOURCE_VALUES = {"AI", "joint", "human"}
ADOPTED_VALUES = {"yes", "no"}
OUTCOME_OPEN = {"", "待定"}
# 收束语义分级（SPEC §6-8）：允许的终判档位
OUTCOME_TERMINAL = {"命中", "未命中", "未达标", "预算收束", "owner-tolerance收束", "证伪"}
# "证伪"必须同时满足三声明（SPEC §6-8 ①②③）才可写
FALSIFY_MARKERS = [
    (["种子", "组合", "分支"], "检验广度声明"),
    (["单调"], "单调性论证"),
    (["混变量"], "混变量排除声明"),
]


class Report:
    def __init__(self):
        self.errors = []
        self.warnings = []

    def error(self, row_id, rule, msg):
        self.errors.append(f"[ERROR] 行{row_id} {rule}: {msg}")

    def warn(self, row_id, rule, msg):
        self.warnings.append(f"[WARN]  行{row_id} {rule}: {msg}")


def check_header(header, rep):
    missing = [f for f in REQUIRED_FIELDS if f not in header]
    if missing:
        rep.error("表头", "R1字段", f"缺少必需字段 {missing}（须为 {REQUIRED_FIELDS}）")
        return False
    return True


def check_date(value, rep, rid):
    if not re.fullmatch(r"\d{8}", value or ""):
        rep.error(rid, "R2日期", f"date='{value}' 不是 YYYYMMDD 8位数字")
        return
    try:
        datetime.strptime(value, "%Y%m%d")
    except ValueError:
        rep.error(rid, "R2日期", f"date='{value}' 不是有效日历日期")


def check_source_adopted(row, rep, rid):
    if row["source"].strip() not in SOURCE_VALUES:
        rep.error(rid, "R3来源", f"source='{row['source']}' 不在 {sorted(SOURCE_VALUES)}")
    if row["adopted"].strip() not in ADOPTED_VALUES:
        rep.error(rid, "R3来源", f"adopted='{row['adopted']}' 不在 {sorted(ADOPTED_VALUES)}")


def check_prediction(row, rep, rid):
    if not row["prediction"].strip():
        rep.error(rid, "R4预测", "prediction 为空——无预测不提案（S2 门），拒绝登记")


def check_outcome(row, rep, rid):
    outcome = row["outcome"].strip()
    if outcome in OUTCOME_OPEN:
        return
    if outcome not in OUTCOME_TERMINAL:
        rep.warn(rid, "R5收束措辞", f"outcome='{outcome}' 不在标准档位 {sorted(OUTCOME_TERMINAL | OUTCOME_OPEN)}，核对 SPEC §6-8")
        return
    if outcome == "证伪":
        missing = [label for keys, label in FALSIFY_MARKERS if not any(k in row["note"] for k in keys)]
        if missing:
            rep.error(rid, "R5收束措辞", "写'证伪'须同时附" + "、".join(missing) + "（SPEC §6-8）；不满足只能写'预算收束'或'未命中'")


def check_evidence(row, rep, rid):
    outcome = row["outcome"].strip()
    if outcome in OUTCOME_OPEN:
        return
    if not row["note"].strip():
        rep.error(rid, "R6判定依据", "终判行 note 为空——判定必须引用指标数值与数据文件（SPEC §6-3）")
    elif not any(k in row["note"] for k in (".csv", ".md", "joints", "metrics")):
        rep.warn(rid, "R6判定依据", "note 未引用数据文件名——判定数字必须有出处（数值纪律）")


def check_counterfactual(row, rep, rid):
    outcome = row["outcome"].strip()
    if outcome in OUTCOME_OPEN:
        return
    if "反事实" not in row["note"]:
        rep.warn(rid, "R7反事实", "S8 反事实自查未记录（v0.7 新规，历史行豁免）：'若本轮教训3轮前已知，路线会不会不同？'")


def check_duplicates(rows, rep):
    seen = {}
    for i, row in enumerate(rows, start=2):
        key = row["exp_ref"].strip()
        if key in seen:
            rep.warn(i, "R8重复", f"exp_ref='{key}' 与行{seen[key]} 重复——确认是否双登记")
        seen[key] = i


def check_domain(row, rep, rid, card_config):
    """域专属规则接口：配方距离度量等按任务卡注入。

    card_config 预期字段（reward 卡示例，待下张卡实例化）：
      anchor: {n_items: 10}            # 锚配方
      max_dist: 1                      # 允许的最大距离增量
      distance: "n_items+func_edits"   # 距离公式标识
    """
    if not card_config:
        return
    anchor = card_config.get("anchor", {})
    formula = card_config.get("distance", "")
    if formula == "n_items+func_edits" and anchor:
        m = re.search(r"(\d+)\s*项", row["change"])
        if m:
            dist = abs(int(m.group(1)) - int(anchor.get("n_items", 0)))
            if dist > int(card_config.get("max_dist", 1)):
                rep.error(rid, "R9目标锚", f"配方距离={dist} 超出卡面允许值 {card_config.get('max_dist')}——漂移，须附回归路径")


def load_rows(path):
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        header = reader.fieldnames or []
        rows = list(reader)
    return header, rows


def main():
    ap = argparse.ArgumentParser(description="decision_log lint")
    ap.add_argument("ledger", help="账本 csv 路径")
    ap.add_argument("--stage", choices=["register", "backfill"], default=None)
    ap.add_argument("--card-config", default=None, help="任务卡规则 json（域专属规则）")
    args = ap.parse_args()

    card_config = None
    if args.card_config:
        import json
        with open(args.card_config, "r", encoding="utf-8-sig") as f:
            card_config = json.load(f)

    rep = Report()
    try:
        header, rows = load_rows(args.ledger)
    except FileNotFoundError:
        print(f"[ERROR] 账本文件不存在: {args.ledger}")
        sys.exit(1)
    except UnicodeDecodeError as e:
        print(f"[ERROR] 文件解码失败（疑似企业加密或非 UTF-8）: {e}")
        sys.exit(1)

    if not check_header(header, rep):
        print("\n".join(rep.errors))
        sys.exit(1)

    for i, row in enumerate(rows, start=2):
        rid = str(i)
        check_date(row.get("date", ""), rep, rid)
        check_source_adopted(row, rep, rid)
        check_prediction(row, rep, rid)
        if args.stage in ("backfill", None):
            check_outcome(row, rep, rid)
            check_evidence(row, rep, rid)
            check_counterfactual(row, rep, rid)
        check_domain(row, rep, rid, card_config)

    check_duplicates(rows, rep)

    for line in rep.warnings:
        print(line)
    for line in rep.errors:
        print(line)
    if rep.errors:
        print(f"\n结果: 拒绝（{len(rep.errors)} 个硬错误, {len(rep.warnings)} 个警告）")
        sys.exit(1)
    print(f"\n结果: 通过（{len(rep.warnings)} 个警告, 0 个硬错误）")
    sys.exit(0)


if __name__ == "__main__":
    main()
