#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""phase_diag.py — M4 构型次生因相位分解诊断（消融系列通用，机器人档案化）

问题：feet_air_time 加回后 duty 恢复但 M4 腿 MAE 仍超（cut01 预注册分支
「duty 恢复但 M4 仍>1.5× → default_joint_pos 非主效 → 查构型次生因」）。
本工具按步态相位半区分解关节误差，区分：
  A) 摆动相误差大（相位参考/摆动动力学问题）
  B) 支撑相误差大（构型吸引子/推进问题）
  C) des 本身甩幅过大（步长/节律交互问题）

口径（机器人参数全部来自档案，工具不内嵌机器人假设）：
  行走段 = cmd_x > 档案 walk_cmd_min（R3）；相位半区 A = 归一相位<0.5，B = ≥0.5
  （归一 = phase % 档案 phase_wrap，连续累计 phase 语义；phase_wrap=null 时不归一直接用原值）
  输出各关节 |err| 均值（度）按半区、|des| 分位数（度）、分相支撑对称比（R4 档案阈值）

用法: python phase_diag.py <joints_csv> --robot tools/robot_profiles/{robot}.json
依赖: 仅标准库。--robot 必填（机器门）。
"""
import argparse
import csv
import json
import sys

PROFILE_REQUIRED = ("robot", "joints", "side_prefix", "joint_column_pattern",
                    "stance_fz_threshold_n", "walk_cmd_min", "flight_state_value")


def load_profile(path):
    with open(path, encoding="utf-8-sig") as f:
        prof = json.load(f)
    for k in PROFILE_REQUIRED:
        if k not in prof:
            raise SystemExit(f"[ERROR] 档案 {path} 缺少必填字段: {k}")
    for k in ("des", "act", "err"):
        if k not in prof["joint_column_pattern"]:
            raise SystemExit(f"[ERROR] 档案 {path} joint_column_pattern 缺少 {k} 模板")
    return prof


def fnum(r, k):
    try:
        return float(r[k])
    except (KeyError, ValueError, TypeError):
        return None


def load(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def diag(rows, prof):
    joints = prof["joints"]
    sides = prof["side_prefix"]
    fz_th = prof["stance_fz_threshold_n"]
    walk_min = prof["walk_cmd_min"]
    flight_val = prof["flight_state_value"]
    wrap = prof.get("phase_wrap")
    colmap = prof.get("csv_columns") or {}

    def col(k):
        return colmap.get(k, k)

    def jcol(side, joint, kind):
        return prof["joint_column_pattern"][kind].format(side=side, joint=joint)

    walk = [r for r in rows if (fnum(r, col("cmd_x")) or 0) > walk_min]
    if not walk:
        print("  无行走段样本")
        return
    # csv 的 phase 为连续累计值（= t/cycle_time，无取模，实测值域 0..12+），
    # 归一相位 = phase % wrap（一个 wrap = 一个 cycle_time 周期 = L 半周 + R 半周）
    def nph(r):
        v = fnum(r, col("phase")) or 0.0
        return v % wrap if wrap else v

    half_a = [r for r in walk if nph(r) < 0.5]
    half_b = [r for r in walk if nph(r) >= 0.5]
    print(f"  行走段样本 {len(walk)}（半区A {len(half_a)} / 半区B {len(half_b)}）")

    print(f"  {'关节':8} {'|err|A':>7} {'|err|B':>7} {'B−A':>6} {'|des|p50':>8} {'|des|p95':>8} {'|des|max':>8}")
    for p in sides:
        for j in joints:
            e = {h: [] for h in ("a", "b")}
            d = []
            for r in walk:
                v = abs(fnum(r, jcol(p, j, "err")))
                if v is not None:
                    e["a" if nph(r) < 0.5 else "b"].append(v)
                dv = abs(fnum(r, jcol(p, j, "des")))
                if dv is not None:
                    d.append(dv)
            if not d:
                continue
            d.sort()
            p50 = d[len(d) // 2]
            p95 = d[int(len(d) * 0.95)]
            ea = sum(e["a"]) / len(e["a"]) if e["a"] else float("nan")
            eb = sum(e["b"]) / len(e["b"]) if e["b"] else float("nan")
            print(f"  {p}_{j:<6} {ea:7.1f} {eb:7.1f} {eb - ea:+6.1f} {p50:8.1f} {p95:8.1f} {d[-1]:8.1f}")

    # 分相支撑对称（R4）
    for name, h in (("A", half_a), ("B", half_b)):
        fl = [fnum(r, col("foot_fz_l")) for r in h if (fnum(r, col("foot_fz_l")) or 0) > fz_th]
        fr = [fnum(r, col("foot_fz_r")) for r in h if (fnum(r, col("foot_fz_r")) or 0) > fz_th]
        if fl and fr:
            ml, mr = sum(fl) / len(fl), sum(fr) / len(fr)
            print(f"  半区{name} 支撑对称 meanL={ml:.0f}N meanR={mr:.0f}N ratio={ml / mr:.3f} (nL={len(fl)},nR={len(fr)})")

    # 摆动相 flight 分布按半区
    for name, h in (("A", half_a), ("B", half_b)):
        if not h:
            continue
        fl = sum(1 for r in h if r.get(col("gait_state")) == flight_val)
        print(f"  半区{name} flight 占比 {100.0 * fl / len(h):.1f}%")


def main():
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("csv", help="joints csv 路径")
    ap.add_argument("--robot", required=True,
                    help="机器人档案 json（tools/robot_profiles/{robot}.json）；必填，缺失即拒绝执行（机器门）")
    a = ap.parse_args()
    prof = load_profile(a.robot)
    print(f"== {a.csv}  [robot={prof['robot']}]")
    diag(load(a.csv), prof)
    return 0


if __name__ == "__main__":
    sys.exit(main())
