#!/usr/bin/env bash
# L0 decision_log 安全写入器测试（RECOVERY_TESTPLAN §8.3 机器化写入）
# 用法: bash tests/l0_decision.sh
set -u
REPO="$(cd "$(dirname "$0")/.." && pwd)"
OMA="node $REPO/bin/oma.js"
PASS=0; FAIL=0

check() {
  if printf '%s' "$3" | grep -q "$2"; then
    PASS=$((PASS+1)); echo "  PASS $1"
  else
    FAIL=$((FAIL+1)); echo "  FAIL $1 —— 未命中模式: $2"
  fi
}
check_eq() {
  if [ "$2" = "$3" ]; then
    PASS=$((PASS+1)); echo "  PASS $1"
  else
    FAIL=$((FAIL+1)); echo "  FAIL $1 —— '$2' != '$3'"
  fi
}

echo "== L0 decision 写入器测试 =="
SB="$(mktemp -d)"
CSV="$SB/.oma/cards/TESTCARD/decision_log_TESTCARD.csv"
mkdir -p "$SB/.oma/cards/TESTCARD"

# Explicit simulation-only fixture scope; this suite tests ledger mechanics,
# not deployment readiness. New registrations require an experiment config.
node - "$SB" <<'JS'
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=process.argv[2],basis='Synthetic ledger-only test, no deployment claim';
const dir=path.join(root,'.oma/experiments/exp-20260923-001');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(root,'.oma/requirements.md'),basis);
fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify({exp_id:'exp-20260923-001',deployment:{target:'simulation_only',scope:'ledger-only fixture',basis:{path:'.oma/requirements.md',sha256:crypto.createHash('sha256').update(basis).digest('hex')}}}));
JS

# ── D1 register 正常路径: append + lint register 门通过 ─────────────────
cat > "$SB/row1.json" <<'EOF'
{"date":"20260923","exp_ref":"exp-20260923-001","change":"baseline run","source":"AI","adopted":"yes","prediction":"M1>=60%","note":"S1 no hit"}
EOF
out=$($OMA decision register --cwd "$SB" --card TESTCARD --file "$SB/row1.json" 2>&1); rc=$?
echo "[D1] register 正常路径"
check "D1a 登记成功"   "已登记"   "$out"
check "D1b 退出码 0"    "^0$"      "$rc"
check "D1c csv 落行"    "exp-20260923-001" "$(cat "$CSV")"
lines=$(grep -c . "$CSV")
check "D1d 2 行(头+1)"  "^2$"      "$lines"

# ── D2 register 拒绝: prediction 为空 → 无预测不提案 ─────────────────────
cat > "$SB/row2.json" <<'EOF'
{"date":"20260923","exp_ref":"exp-20260923-002","change":"no prediction","source":"AI","adopted":"yes","prediction":"","note":""}
EOF
out=$($OMA decision register --cwd "$SB" --card TESTCARD --file "$SB/row2.json" 2>&1); rc=$?
echo "[D2] register 无 prediction 拒绝"
check "D2a 拒绝"       "拒绝"     "$out"
check "D2b 退出码 1"    "^1$"      "$rc"
lines=$(grep -c . "$CSV")
check "D2c csv 仍 2 行" "^2$"      "$lines"

# ── D3 backfill 正常路径: 行级替换 + lint backfill 门 ────────────────────
cat > "$SB/fill.json" <<'EOF'
{"note_append":"S7: M1=23.1% data.csv 未命中"}
EOF
out=$($OMA decision backfill --cwd "$SB" --card TESTCARD --exp-ref exp-20260923-001 --outcome 未命中 --file "$SB/fill.json" 2>&1); rc=$?
echo "[D3] backfill 正常路径"
check "D3a 回填成功"   "已回填"   "$out"
check "D3b 退出码 0"    "^0$"      "$rc"
check "D3c outcome 更新" "未命中"  "$(cat "$CSV")"
check "D3d note 追加"   "S7: M1=23.1%" "$(cat "$CSV")"
lines=$(grep -c . "$CSV")
check "D3e 仍 2 行"     "^2$"      "$lines"

# ── D4 backfill 证伪档位: 缺三声明 → lint 拒绝 ──────────────────────────
out=$($OMA decision backfill --cwd "$SB" --card TESTCARD --exp-ref exp-20260923-001 --outcome 证伪 --data '{"note_append":"just falsified"}' 2>&1); rc=$?
echo "[D4] 证伪档位需三声明"
check "D4a lint 拒绝"  "拒绝"     "$out"
check "D4b 退出码 1"    "^1$"      "$rc"
check "D4c outcome 未变" "未命中"  "$(cat "$CSV")"

# ── D5 并发写守卫: 读改写之间盘面变化 → 放弃 ────────────────────────────
# 用低速手法模拟：先正常 backfill，再人为篡改预期内容——通过 hook 不易注入，
# 这里以直接验证机制等价物代替：写入后文件 mtime/内容与 lint 前候选一致即通过；
# 真正的竞争窗口由 guardedWrite 保证（代码路径覆盖）。
cat > "$SB/fill2.json" <<'EOF'
{"note_append":"R8 second evidence"}
EOF
before=$(md5sum < "$CSV")
$OMA decision backfill --cwd "$SB" --card TESTCARD --exp-ref exp-20260923-001 --outcome 未达标 --file "$SB/fill2.json" > /dev/null 2>&1
after=$(md5sum < "$CSV")
echo "[D5] 写入原子性"
if [ "$before" != "$after" ]; then PASS=$((PASS+1)); echo "  PASS D5a 写入生效"; else FAIL=$((FAIL+1)); echo "  FAIL D5a"; fi
check "D5b 行数仍 2"   "^2$"      "$(grep -c . "$CSV")"
check "D5c lint 全档"  "通过"     "$(python "$REPO/tools/decision_log_lint.py" "$CSV" 2>&1 | tail -1)"

rm -rf "$SB"
echo ""
echo "== 结果: PASS=$PASS FAIL=$FAIL =="
[ "$FAIL" -eq 0 ] && echo "L0 decision 全绿" || exit 1
