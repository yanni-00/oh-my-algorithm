#!/usr/bin/env bash
# L0 恢复层注入测试（RECOVERY_TESTPLAN.md §3，T1-T7）—— 纯状态层，无 GM 依赖
# 用法: bash tests/l0_recovery.sh
set -u
REPO="$(cd "$(dirname "$0")/.." && pwd)"
OMA="node $REPO/bin/oma.js"
PASS=0; FAIL=0

check() { # $1=用例名 $2=期望模式 $3=待检文本
  if printf '%s' "$3" | grep -q "$2"; then
    PASS=$((PASS+1)); echo "  PASS $1"
  else
    FAIL=$((FAIL+1)); echo "  FAIL $1 —— 未命中模式: $2"
  fi
}

check_eq() { # $1=用例名 $2=$a $3=$b —— 字符串等值（hash 比较用，避免正则元字符）
  if [ "$2" = "$3" ]; then
    PASS=$((PASS+1)); echo "  PASS $1"
  else
    FAIL=$((FAIL+1)); echo "  FAIL $1 —— '$2' != '$3'"
  fi
}

fresh() { # $1=沙盒 — 构造 .oma 基础结构
  rm -rf "$1"; mkdir -p "$1/.oma/cards/TESTCARD" "$1/.oma/experiments"
}

write_csv() { # $1=沙盒 其余=数据行
  local sb="$1"; shift
  { echo 'date,exp_ref,change,source,adopted,prediction,outcome,note'; for r in "$@"; do echo "$r"; done; } \
    > "$sb/.oma/cards/TESTCARD/decision_log_TESTCARD.csv"
}

row() { # $1=exp_ref $2=outcome —— 生成一行合法 csv（满足 lint: date/来源/prediction 非空）
  printf '20260923,%s,"change %s","AI","yes","pred %s","%s","note %s"' "$1" "$1" "$1" "$2" "$1"
}

echo "== L0 恢复层注入测试（T1-T7）=="
SB="$(mktemp -d)"

# ── T1 断点定位（R-A）: loop.json + csv 未终判行一致 ──────────────────────
fresh "$SB"
printf '{"lap":1,"stage":"train","exp_id":"exp-20260923-001"}' > "$SB/.oma/loop.json"
write_csv "$SB" "$(row exp-20260923-001 待定)"
out=$($OMA resume --cwd "$SB" --no-query 2>&1)
echo "[T1] 断点定位"
check "T1a 断点=exp-20260923-001" "exp-20260923-001" "$out"
check "T1b verdict=clean"         "clean"            "$out"

# ── T2 orphan 扫描（R-B）: started 无 completed + experiments 绑定 taskId ──
fresh "$SB"
printf '{"lap":2,"stage":"train","exp_id":"exp-20260923-002"}' > "$SB/.oma/loop.json"
write_csv "$SB" "$(row exp-20260923-002 待定)"
mkdir -p "$SB/.oma/experiments/exp-20260923-002"
printf '{"expId":"exp-20260923-002","phase":"train","gmTaskId":"TASK_L0T2"}' > "$SB/.oma/experiments/exp-20260923-002/config.json"
printf '{"phase":"train","expId":"exp-20260923-002","gmTaskId":"TASK_L0T2","event":"started","ts":"2026-09-23T10:00:00Z"}\n' > "$SB/.oma/trajectory.jsonl"
out=$($OMA resume --cwd "$SB" --no-query 2>&1)
echo "[T2] orphan 扫描"
check "T2a 识别 TASK_L0T2"   "TASK_L0T2"           "$out"
check "T2b 待查询动作"        "待查询"               "$out"
check "T2c verdict=auto"     "auto-recoverable"    "$out"

# ── T3 镜像损坏（R-C）: trajectory 坏行 → 可重建，--apply 后全为合法 JSON ──
fresh "$SB"
printf '{"lap":1,"stage":"train","exp_id":"exp-20260923-002"}' > "$SB/.oma/loop.json"
write_csv "$SB" "$(row exp-20260923-001 未命中)" "$(row exp-20260923-002 待定)"
printf 'this is garbage not json\n{"event":"started","expId":"exp-20260923-001"}\n' > "$SB/.oma/trajectory.jsonl"
out=$($OMA resume --cwd "$SB" --no-query 2>&1)
echo "[T3] 镜像损坏可重建"
check "T3a 检出损坏行" "损坏" "$out"
out=$($OMA resume --cwd "$SB" --no-query --apply 2>&1)
check "T3b apply 重建"  "重建" "$out"
badlines=$(node -e 'const fs=require("fs");const t=fs.readFileSync(process.argv[1],"utf8");let bad=0;for(const l of t.split("\n").filter(x=>x.trim())){try{JSON.parse(l)}catch{bad++}}console.log(bad)' "$SB/.oma/trajectory.jsonl")
check "T3c 重建后 0 坏行" "^0$" "$badlines"
check "T3d 重建含 completed 事件" '"event":"completed"' "$(cat "$SB/.oma/trajectory.jsonl")"

# ── T4 真源半行（R-D）: csv 截断行 → 拒绝自动恢复，verdict=manual ─────────
fresh "$SB"
write_csv "$SB" "$(row exp-20260923-001 待定)"
echo '20260923,exp-20260923-002,truncated_partial_row' >> "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv"
out=$($OMA resume --cwd "$SB" --no-query 2>&1); rc=$?
echo "[T4] 真源半行检出"
check "T4a verdict=manual"  "manual" "$out"
check "T4b 报 R-4"          "R-4"    "$out"
check "T4c 退出码 1"         "^1$"    "$rc"

# ── T5 指针落后（R-1）: loop.json 落后 → 以 csv 为准修正 ────────────────────
fresh "$SB"
printf '{"lap":1,"stage":"train","exp_id":"exp-20260923-001"}' > "$SB/.oma/loop.json"
write_csv "$SB" "$(row exp-20260923-001 未命中)" "$(row exp-20260923-002 待定)"
out=$($OMA resume --cwd "$SB" --no-query 2>&1)
echo "[T5] 指针落后修正"
check "T5a 报 R-1 落后"   "R-1"                "$out"
check "T5b 指向新行"       "exp-20260923-002"   "$out"
$OMA resume --cwd "$SB" --no-query --apply > /dev/null 2>&1
check "T5c loop.json 已修正" "exp-20260923-002" "$(cat "$SB/.oma/loop.json")"

# ── T6 恢复幂等（R-E）: dry-run 3 次 + apply 2 次，文件 hash 不变 ─────────
fresh "$SB"
printf '{"lap":2,"stage":"train","exp_id":"exp-20260923-001"}' > "$SB/.oma/loop.json"
write_csv "$SB" "$(row exp-20260923-001 未命中)" "$(row exp-20260923-002 待定)"
h0=$(cat "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv" "$SB/.oma/loop.json" | md5sum)
for i in 1 2 3; do $OMA resume --cwd "$SB" --no-query > /dev/null 2>&1; done
h1=$(cat "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv" "$SB/.oma/loop.json" | md5sum)
echo "[T6] 恢复幂等"
check_eq "T6a dry-run 不改文件" "$h0" "$h1"
$OMA resume --cwd "$SB" --no-query --apply > /dev/null 2>&1
h2=$(cat "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv" "$SB/.oma/loop.json" | md5sum)
$OMA resume --cwd "$SB" --no-query --apply > /dev/null 2>&1
h3=$(cat "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv" "$SB/.oma/loop.json" | md5sum)
check_eq "T6b apply 幂等" "$h2" "$h3"

# ── T7 并发安全（R-F）: 外部追加行，resume 不覆写不丢行 ────────────────────
fresh "$SB"
write_csv "$SB" "$(row exp-20260923-001 未命中)"
$OMA resume --cwd "$SB" --no-query > /dev/null 2>&1
echo "$(row exp-20260923-002 待定)" >> "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv"
extmd5=$(md5sum < "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv")
out=$($OMA resume --cwd "$SB" --no-query 2>&1)
aftermd5=$(md5sum < "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv")
echo "[T7] 并发追加安全"
check "T7a 识别外部新行"   "exp-20260923-002" "$out"
check_eq "T7b csv 未被改写" "$extmd5" "$aftermd5"
check "T7c 外部行仍在末尾" "exp-20260923-002" "$(tail -1 "$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv")"

rm -rf "$SB"
echo ""
echo "== 结果: PASS=$PASS FAIL=$FAIL =="
[ "$FAIL" -eq 0 ] && echo "L0 全绿" || exit 1
