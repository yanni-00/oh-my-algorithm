#!/usr/bin/env bash
# Compatibility entry: the shared Node watcher owns parsing, permissions and
# terminal persistence. State belongs to the selected instance, never the package.
set -eu
TASK_ID="${1:?usage: poll_task.sh <taskId> [interval_s] [instance_cwd]}"
INTERVAL="${2:-300}"
INSTANCE="${3:-$PWD}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
exec node "$SCRIPT_DIR/../bin/oma.js" run watch --task-id "$TASK_ID" --interval "$INTERVAL" --cwd "$INSTANCE"
