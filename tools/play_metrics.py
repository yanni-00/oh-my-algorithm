#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""play_metrics.py — locomotion loop 标准指标计算（METRICS.md v0.3 的参考实现，机器人档案化）

口径与 loop_agent/METRICS.md 严格一致（M1-M9 口径唯一出处）；任何口径改动须先改
METRICS.md 再同步本脚本。机器人相关参数（关节集/关节列模式/支撑阈值/行走段下限/
指令点/采样率/腾空枚举/基础列映射）全部来自机器人档案——工具不内嵌任何机器人假设，
换机器人=加一份档案（tools/robot_profiles/{robot}.json），不改本文件。

用法:
    python play_metrics.py <joints_csv> --robot tools/robot_profiles/{robot}.json [--baseline <baseline_csv>]

输出: 各 cmd 段 M1 跟踪率、M2 duty、M3 支撑对称、M4 关节 MAE、M5 姿态包络、
      M6 真 stand yaw 漂移(phase 冻结段)、M7 flight 占比、M8 stop 双支撑占比、
      M9 行进段 yaw 漂移率；有 --baseline 时输出对照差值。

依赖: 仅标准库。--robot 必填，缺失即拒绝执行（机器门：禁止默认机器人假设）。
"""
import argparse
import csv
import json
import sys
from collections import defaultdict

PROFILE_REQUIRED = ("robot", "joints", "side_prefix", "joint_column_pattern",
                    "stance_fz_threshold_n", "walk_cmd_min", "forward_cmd_points",
                    "play_rate_hz", "flight_state_value")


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


def load(path):
    rows = []
    with open(path, newline="", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            rows.append(r)
    return rows


def fnum(r, k):
    try:
        return float(r[k])
    except (KeyError, ValueError, TypeError):
        return None


def unwrap_deg(seq):
    """Euler 角 ±180° 卷绕展开（°），步进修正；None 原样穿透。"""
    out = []
    off = 0.0
    prev = None
    for y in seq:
        if y is None:
            out.append(None)
            continue
        if prev is not None:
            while y + off - prev > 180.0:
                off -= 360.0
            while y + off - prev < -180.0:
                off += 360.0
        out.append(y + off)
        prev = y + off
    return out


def metrics(rows, prof):
    joints = prof["joints"]
    sides = prof["side_prefix"]
    fz_th = prof["stance_fz_threshold_n"]
    walk_min = prof["walk_cmd_min"]
    fwd_cmds = prof["forward_cmd_points"]
    min_run = max(1, int(0.5 * prof["play_rate_hz"]))  # R2/M9 段长下限 ≥0.5s
    flight_val = prof["flight_state_value"]
    colmap = prof.get("csv_columns") or {}

    def col(k):
        return colmap.get(k, k)

    def jcol(side, joint, kind):
        return prof["joint_column_pattern"][kind].format(side=side, joint=joint)

    m = {}
    # R1 cmd 分段
    seg = defaultdict(list)
    for r in rows:
        v = fnum(r, col("cmd_x"))
        if v is not None:
            seg[round(v, 4)].append(r)
    m1 = {}
    walk_rows = []
    for cmd, rs in sorted(seg.items()):
        vxs = [fnum(r, col("base_vel_x")) for r in rs]
        vxs = [v for v in vxs if v is not None]
        if vxs and cmd > 0:
            m1[cmd] = 100.0 * sum(vxs) / len(vxs) / cmd
        if cmd > walk_min:
            walk_rows.extend(rs)
    m["M1_tracking_pct_by_cmd"] = {f"cmd_{k}": round(v, 1) for k, v in m1.items()}

    # R3 行走段 / M2 duty / M7
    if walk_rows:
        fl = sum(1 for r in walk_rows if r.get(col("gait_state")) == flight_val)
        m["M2_swing_duty_per_foot_pct"] = round(200.0 * fl / len(walk_rows), 1)
        m["M7_flight_frac_pct"] = round(100.0 * fl / len(walk_rows), 1)

    # M3 支撑对称（全程按 R4）
    fz_l = [fnum(r, col("foot_fz_l")) for r in rows if (fnum(r, col("foot_fz_l")) or 0) > fz_th]
    fz_r = [fnum(r, col("foot_fz_r")) for r in rows if (fnum(r, col("foot_fz_r")) or 0) > fz_th]
    if fz_l and fz_r:
        ml, mr = sum(fz_l) / len(fz_l), sum(fz_r) / len(fz_r)
        m["M3_stance_fz_ratio"] = round(ml / mr, 3)
        m["M3_stance_fz_mean"] = {"L": round(ml), "R": round(mr)}

    # M4 关节 MAE（度，列名按档案 joint_column_pattern）
    mae = {}
    for p in sides:
        for j in joints:
            errs = [abs(fnum(r, jcol(p, j, "err"))) for r in rows]
            errs = [e for e in errs if e is not None]
            if errs:
                mae[f"{p}_{j}"] = round(sum(errs) / len(errs), 1)
    m["M4_joint_mae_deg"] = mae
    for p in sides:
        vals = [v for k, v in mae.items() if k.startswith(p)]
        if vals:
            m[f"M4_leg_mean_{p}"] = round(sum(vals) / len(vals), 1)

    # M5 姿态包络（度）
    for k, name in ((col("base_pitch"), "pitch"), (col("base_roll"), "roll")):
        vs = [abs(fnum(r, k)) for r in rows]
        vs = [v for v in vs if v is not None]
        if vs:
            m[f"M5_{name}_absmax_deg"] = round(max(vs), 1)

    # R2 真 stand（cmd_x==0 且 phase 冻结的连续段，聚合所有 ≥0.5s 段；
    # 调度 play 的 stand 段本身为 [2,3]s 短切，取最长段不稳，聚合对碎片化免疫）→ M6
    runs = []  # (start_idx, end_idx)
    run_start = None
    for i, r in enumerate(rows):
        if fnum(r, col("phase")) == 0.0 and fnum(r, col("cmd_x")) == 0.0:
            if run_start is None:
                run_start = i
        else:
            if run_start is not None:
                runs.append((run_start, i))
                run_start = None
    if run_start is not None:
        runs.append((run_start, len(rows)))
    runs = [(a, b) for a, b in runs if (b - a) >= min_run]
    if runs:
        dy = dt = 0.0
        for a, b in runs:
            y0, y1 = fnum(rows[a], col("base_yaw")), fnum(rows[b - 1], col("base_yaw"))
            t0, t1 = fnum(rows[a], col("time_s")), fnum(rows[b - 1], col("time_s"))
            if None not in (y0, y1, t0, t1):
                dy += y1 - y0
                dt += t1 - t0
        if dt > 0:
            m["M6_stand_yaw_drift_deg_s"] = round(dy / dt, 2)
            m["M6_stand_total_s"] = round(dt, 1)
            m["M6_note"] = "仅观察项：sim/real 脱钩（METRICS.md）；R2=cmd0∧phase0 聚合段"

    # M8 stop 双支撑占比（METRICS.md §M8）：R2 真 stand 段内
    # 两脚 foot_fz 均 >档案阈值（R4 判据同源）的样本占比（%）→ 判定 stop 是否真停
    if runs:
        tot = dbl = 0
        for a, b in runs:
            for r in rows[a:b]:
                fl, fr = fnum(r, col("foot_fz_l")), fnum(r, col("foot_fz_r"))
                if fl is None or fr is None:
                    continue
                tot += 1
                if fl > fz_th and fr > fz_th:
                    dbl += 1
        if tot:
            m["M8_stop_double_support_pct"] = round(100.0 * dbl / tot, 1)
            m["M8_stop_samples"] = tot

    # M9 行进段 yaw 漂移率（METRICS.md §M9）：forward@档案指令点连续段，yaw unwrap 后
    # (末−首)/段时长（°/s）；多段时聚合 sum(dy)/sum(dt)，并报告分段值
    fwd_runs = []
    fa = None
    for i, r in enumerate(rows):
        v = fnum(r, col("cmd_x"))
        is_fwd = v is not None and any(abs(v - c) < 1e-6 for c in fwd_cmds)
        if is_fwd and fa is None:
            fa = i
        elif not is_fwd and fa is not None:
            fwd_runs.append((fa, i))
            fa = None
    if fa is not None:
        fwd_runs.append((fa, len(rows)))
    fwd_runs = [(a, b) for a, b in fwd_runs if (b - a) >= min_run]
    if fwd_runs:
        dy = dt = 0.0
        per = {}
        for a, b in fwd_runs:
            ys = unwrap_deg([fnum(r, col("base_yaw")) for r in rows[a:b]])
            t0, t1 = fnum(rows[a], col("time_s")), fnum(rows[b - 1], col("time_s"))
            if None in (ys[0], ys[-1], t0, t1) or t1 - t0 <= 0:
                continue
            seg_dy, seg_dt = ys[-1] - ys[0], t1 - t0
            dy += seg_dy
            dt += seg_dt
            per[f"t{t0:.0f}-{t1:.0f}s"] = round(seg_dy / seg_dt, 2)
        if dt > 0:
            m["M9_forward_yaw_drift_deg_s"] = round(dy / dt, 2)
            if len(per) > 1:
                m["M9_per_segment_deg_s"] = per

    ts = [fnum(r, col("time_s")) for r in rows]
    m["duration_s"] = round(max(t for t in ts if t is not None), 1) if ts else None
    m["samples"] = len(rows)
    return m


def diff(cur, base):
    out = {}
    for k, v in cur.items():
        b = base.get(k)
        if isinstance(v, dict) and isinstance(b, dict):
            out[k] = {kk: (vv, b.get(kk), None if b.get(kk) is None else round(vv - b.get(kk), 2))
                      for kk, vv in v.items() if isinstance(vv, (int, float))}
        elif isinstance(v, (int, float)) and isinstance(b, (int, float)):
            out[k] = (v, b, round(v - b, 2))
    return out


def main():
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("csv", help="joints csv 路径")
    ap.add_argument("--robot", required=True,
                    help="机器人档案 json（tools/robot_profiles/{robot}.json）；必填，缺失即拒绝执行（机器门）")
    ap.add_argument("--baseline", help="基线 csv，输出对照差值", default=None)
    a = ap.parse_args()

    prof = load_profile(a.robot)
    cur = metrics(load(a.csv), prof)
    print(f"== {a.csv}  [robot={prof['robot']}]")
    for k in sorted(cur):
        print(f"  {k}: {cur[k]}")
    if a.baseline:
        base = metrics(load(a.baseline), prof)
        print(f"== 对照基线 {a.baseline}  (当前, 基线, 差值)")
        d = diff(cur, base)
        for k in sorted(d):
            print(f"  {k}: {d[k]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
