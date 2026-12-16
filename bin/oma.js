#!/usr/bin/env node
'use strict';

/**
 * oma — oh-my-algorithm CLI
 *
 * Usage:
 *   oma setup                        Initialize .oma/ workspace
 *   oma extract --paper <path.pdf>   Extract paper → .oma/paper/ (run before $requirement)
 *   oma search --topic "..."         Fetch papers from Semantic Scholar (Stream A seeds)
 *   oma doctor                       Check gate chain status
 *   oma status                       Show leaderboard, phase, memory snapshot
 *   oma log [options]                Pretty-print the experiment trajectory
 *   oma version                      Print version
 *   oma help [command]               Show help
 */

const { setup }   = require('../src/commands/setup');
const { extract } = require('../src/commands/extract');
const { search }  = require('../src/commands/search');
const { index }   = require('../src/commands/index');
const { go }      = require('../src/commands/go');
const { doctor }  = require('../src/commands/doctor');
const { status }  = require('../src/commands/status');
const { logCmd }  = require('../src/commands/log');
const { xp }      = require('../src/commands/experience');
const { resume }  = require('../src/commands/resume');
const { run }     = require('../src/commands/run');
const { decision } = require('../src/commands/decision');
const { log, err, blank, color } = require('../src/utils/print');

const pkg  = require('../package.json');
const args = process.argv.slice(2);
const cmd  = args[0];

// ── Flag parsing ──────────────────────────────────────────────────────────────

function hasFlag(...flags) {
  return flags.some((f) => args.includes(f));
}

function flagValue(flag) {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : null;
}

// ── Help text ─────────────────────────────────────────────────────────────────

const HELP = {
  root: `
  ${color.bold(color.cyan('oma'))} — oh-my-algorithm ${color.gray(`v${pkg.version}`)}

  ${color.bold('Usage:')}
    oma <command> [options]

  ${color.bold('Commands:')}
    ${color.cyan('setup')}                        Initialize .oma/ workspace in current directory
    ${color.cyan('go <stage> | go loop')}         Enter a stage directly, or the iteration loop (no requirement)
    ${color.cyan('extract --paper <path.pdf>')}   Extract paper → .oma/paper/ (run before $requirement)
    ${color.cyan('index --src <repo-path>')}      Index reference codebase → .oma/codebase/ ($design + $implement)
    ${color.cyan('search --topic "..."')}         Fetch papers from Semantic Scholar (Stream A seeds)
    ${color.cyan('doctor')}                       Check gate chain status and workspace health
    ${color.cyan('status')}                       Show leaderboard, current phase, memory snapshot
    ${color.cyan('log')}                          Pretty-print the experiment trajectory
    ${color.cyan('xp <sub>')}                     Global experience library (add / list / search / show / delete)
    ${color.cyan('resume')}                      Session recovery scan (orphaned tasks, breakpoints, csv lint)
    ${color.cyan('run <action>')}                Scoped pause/resume, terminal notification and checkpoint delivery
    ${color.cyan('decision register|backfill')}  Safe writer for decision_log csv (append + lint gates)
    ${color.cyan('version')}                      Print version
    ${color.cyan('help [command]')}               Show help for a command

  ${color.bold('Options:')}
    --cwd <path>          Run as if in this directory (default: process.cwd())
    --no-color            Disable color output
    -h, --help            Show this help

  ${color.bold('Typical first session:')}
    oma setup
    oma extract --paper ./paper.pdf
    oma index --src ./reference-repo     # optional — enables Path A implement
    oma doctor
    # open Codex and run: $requirement

  ${color.bold('Standalone (gate-free) entry:')}
    oma go design                        # jump straight to $design, no gates
    oma go train                         # enter $train even without prior stages
    oma go off                           # return to gated mode
    oma go status                        # show current standalone mode state
`,

  setup: `
  ${color.bold('oma setup')} — Initialize .oma/ workspace

  Creates the .oma/ directory structure, copies templates, and writes
  an initial config.json. Safe to run multiple times (skips existing files).

  ${color.bold('Options:')}
    -p <platform>         Agent platform. Determines how stage prompts install.
                            codex        → AGENTS.md + .oma/skills/  (default)
                            meta-agent   → AGENT.md  + .oma/skills/
                            cursor       → .cursor/rules + .cursor/skills (+ AGENTS.md fallback)
                            claude-code  → CLAUDE.md + .claude/skills
    --overlay <file.md>   Append a custom markdown file to the end of the generated
                          agent file (AGENTS.md / oma-core.mdc / CLAUDE.md). Your
                          per-stage habits go in that file; OMA appends it verbatim.
    --force               Replace installed tooling; preserve live requirements/memory/config/state
    --cwd <path>          Initialize in this directory instead of cwd

  ${color.bold('Examples:')}
    oma setup                      # default: generates AGENTS.md
    oma setup -p codex             # same as default
    oma setup -p meta-agent        # generates AGENT.md instead
    oma setup -p cursor            # native Cursor layout (rules + frontmatter'd skills)
    oma setup -p cursor --overlay ./my-habits.md   # + append your custom markdown

  ${color.bold('Creates (codex / meta-agent):')}
    AGENTS.md / AGENT.md  (agent prompt, determined by -p)
    .oma/requirements.md  (from template — fill via $requirement)
    .oma/memory.md        (empty Dead Ends / Working Patterns tables)
    .oma/config.json      (project name, default seeds, metric direction)
    .oma/designs/         (directory for $design outputs)
    .oma/impl/            (directory for $implement outputs)
    .oma/experiments/     (directory for $train / $tune / $evaluate outputs)
    .gitignore            (appends .oma/experiments/ and other volatile state)

  ${color.bold('Creates (cursor):')}
    .cursor/rules/oma-core.mdc       (alwaysApply constitution from AGENTS.md)
    .cursor/skills/<stage>/SKILL.md  (stage prompts + auto-select frontmatter)
    AGENTS.md                        (@-fallback; Cursor auto-load is unstable)
    .oma/  (state: requirements.md, memory.md, config.json, designs/, impl/, experiments/)
`,

  go: `
  ${color.bold('oma go <stage>')} — Enter any stage directly (Standalone Mode)

  Bypasses gate enforcement so you can enter any OMA stage without completing
  prior stages. Writes ${color.cyan('.oma/standalone.json')} to signal Codex that gate
  checks should be advisory only (warnings, not blocks).

  ${color.bold('Stages:')}
    requirement   Enter $requirement directly
    design        Enter $design directly
    implement     Enter $implement directly
    train         Enter $train directly
    tune          Enter $tune directly
    consolidate   Enter $consolidate directly
    loop          Enter the iteration loop WITHOUT $requirement (waives the
                  enter-loop hard gate, inits .oma/loop.json, gates advisory)
    off           Disable standalone mode (return to gated flow; keeps loop.json)
    status        Show current standalone mode state

  ${color.bold('Options:')}
    --stage <s>      Start stage for 'go loop' (design|implement|train|tune; default design)
    --reason "..."   Document why you're entering standalone mode (becomes the
                     first lap's hypothesis for 'go loop')
    --cwd <path>     Workspace directory (default: cwd)

  ${color.bold('Examples:')}
    oma go design                         # jump into $design
    oma go loop                           # enter the loop, no requirement, start at $design
    oma go loop --stage tune --reason "已有代码库，直接调 DR"
    oma go train --reason "testing infra"
    oma go off                            # return to normal gated flow
    oma go status                         # check if standalone mode is active

  ${color.bold('Experience library:')}
    oma xp add --file <lesson.md> --description "summary"  # native team lesson
    oma xp search "reward hacking"        # query past experiences (Codex calls this)
    oma xp list --stage tune              # list all tune-stage experiences
`,

  xp: `
  ${color.bold('oma xp')} — 团队公共训练经验（使用既有 lessons_index.json）

  Storage: configs/experience.json lessons_dir; optional instance override:
  .oma/config.json experience.lessons_dir. No personal-home fallback.
  OMA workflow/mechanism lessons stay in the base docs and code.

  ${color.bold('Subcommands:')}
    add --file <lesson.md> --description "summary"   Native frontmatter + validation
    index|list [--category <c>] [--tag <t>]          Read shared index
    search <query> [--category <c>]                 Search index metadata
    show <category/name>                           Read a relevant lesson
    validate                                       Run the native team validator
    reindex                                        Compatibility alias for validate

  Categories: reward_design, training_dynamics, sim_to_real
  --stage design|tune|deploy are category aliases. Revisions / invalidation
  follow LESSONS_LIFECYCLE.md; direct personal-XP delete/tag commands are disabled.

  ${color.bold('Options:')}
    --format md             Output as Markdown (default for search, used by Codex)
    --format json           Native index entries with read-time IDs

  ${color.bold('Examples:')}
    oma xp index --format md
    oma xp search "normalization" --category training_dynamics
    oma xp show training_dynamics/single_variable_attribution
    oma xp add --file lesson.md --description "Scoped training conclusion"
`,

  doctor: `
  ${color.bold('oma doctor')} — Verify gate chain and workspace health

  oma doctor --installation [--json]  # compare installed assets with this CLI source

  Checks each gate in the lifecycle chain (requirement → design → implement
  → train → tune) and reports which gates are open（loop 出口=best.json deployGateOpen → 人工真机验证）
  or blocked. Shows trajectory statistics and budget info.

  ${color.bold('Options:')}
    --cwd <path>          Check workspace in this directory
    --artifacts           Read-only inventory of one round using results.artifacts
    --exp-ref <id>        Select round (default: loop.exp_id); requires --artifacts
    --json                Machine-readable artifact report; requires --artifacts

  ${color.bold('Exit codes:')}
    0   All gates open (or loop exit gate is the first blocked gate)
    1   .oma/ directory not found
        With --artifacts: unresolved files, missing evidence or unknown inventory
`,

  decision: `
  ${color.bold('oma decision register|backfill')} — decision_log 安全写入器（csv 真源唯一写入口）

  All writes to the decision log go through this command. Machine-enforced:
    1. register = append-only (fs.appendFileSync, never a full rewrite)
    2. backfill = line-level replacement with a freshness guard — if the file
       changed between read and write, the write is ABORTED (0914 overwrite
       incident defense)
    3. lint hard gate — register/backfill both lint a temp copy first; the
       real file is only touched when lint exits 0
    New registrations also require the experiment config.deployment admission
    (oma run preflight). Legacy outcome backfill remains available.

  ${color.bold('Usage:')}
    oma decision register --card <name> --file row.json
    oma decision register --card <name> --file -    (JSON via stdin; no input file)
    oma decision backfill  --card <name> --exp-ref <id> --outcome <verdict> \\
                           [--file fields.json]

  ${color.bold('row.json (register):')}
    { "date": "20260923", "exp_ref": "exp-20260923-001",
      "change": "...", "source": "AI", "adopted": "yes",
      "prediction": "... (falsifiable, multi-dim gates)", "note": "..." }
    outcome defaults to 待定 (open).

  ${color.bold('fields.json (backfill):')}
    { "outcome": "命中", "note": "full replacement text" }        or
    { "note_append": "judgment evidence appended to existing note" }
    Outcome tiers (收束语义分级): 命中 / 未命中 / 未达标 / 预算收束 /
    owner-tolerance收束 / 证伪 (证伪 requires breadth+monotonic+confound
    declarations in note — lint enforces).

  ${color.bold('Exit codes:')}
    0   written (gates passed)
    1   rejected (missing field / lint / concurrency conflict)

  ${color.bold('Examples:')}
    oma decision register --card F1_min --file /tmp/row.json
    oma decision backfill  --card F1_min --exp-ref exp-20260923-001 \\
                           --outcome 未命中 --file /tmp/fill.json
`,

  run: `
  oma doctor --installation --json          # CLI / installed skills / templates identity
  oma run preflight --exp-ref <id> [--json]  # installation + runtime + resource admission
  oma run bind-account --exp-ref <id> [--json] # select a verified funded account; local binding only
  oma run pause|resume --scope loop|monitor|evaluation|retry [--reason "..."]
  oma run watch --exp-ref <id> [--interval 300] [--once]
  oma run watch --exp-ref <id> --file <saved-task-info.json>  # offline observation
  oma run status --exp-ref <id> [--json]
  oma run notified --exp-ref <id> --note "actual sent-message reference"
  oma run verify --exp-ref <id> --file <checkpoint-inspection.json>

  State reuses loop.json permissions and experiments/<id>/config.json.execution.
  Registration checks deployment scope. Launch preflight additionally checks
  installed assets, actual minimal-closure proof, current quota and bound account.
  Missing evidence is unknown; it never queries balances or changes global login.
  Pausing the loop blocks new decisions/evaluation/retry, leaves monitoring and
  cloud training unchanged. Resume affects only the selected scope. No action
  here creates, stops or retries a cloud task.
  Watch treats statuses 1/2/3/4 as non-terminal and 5/6/7 as terminal. It saves
  terminal evidence before requesting notification. After actually sending a
  message, use notified; it does not send a message or imply user approval.
  Verification requires a framework adapter's actual-load/finite report plus
  registered final iteration, source task, local hash and parent provenance.
  See the installed train/execution.md for the report contract.
  --task-id can resolve an existing unique experiment binding for watch.
  --cwd selects the instance; --json emits a machine-readable result.
`,

  resume: `
  ${color.bold('oma resume')} — Session recovery scan (24h loop 的断点恢复入口)

  Scans state in order: standalone.json → loop.json → tune-current.json →
  trajectory.jsonl orphans → experiments/*/config.json → decision_log (cards,
  source of truth) → lint. Optionally queries each orphaned task via
  ${color.cyan('flux task info')} (external runtime fact, arbitration rule R-2).

  Prints a recovery report: what was scanned, what was judged, what to do.
  Default is dry-run — nothing is written. The decision log (csv) is NEVER
  written by this command (source of truth is read-only here).

  ${color.bold('Options:')}
    --apply              Execute fixes: loop.json per rule R-1 (csv wins),
                         rebuild trajectory.jsonl mirror per R-3 (from csv).
                         All writes derive deterministically from the csv —
                         idempotent.
    --no-query           Skip flux task info calls (offline / L0 state tests).
                         Orphans are then reported with the query command to
                         run, not classified.
    --json               Machine-readable report (one JSON object).
    --write-summary      Refresh managed current-state blocks in README.md and
                         .oma/RESUME.md; preserve handwritten text, no cloud query.
                         Missing evidence stays unknown; manual verdict writes none.
    --cwd <path>         Workspace directory (default: cwd)

  ${color.bold('Exit codes:')}
    0   clean or auto-recoverable
    1   manual intervention required (csv corrupt R-4, or unclassifiable orphan)

  ${color.bold('Examples:')}
    oma resume                        # full scan + task queries + report
    oma resume --no-query             # local-only (no flux calls)
    oma resume --apply                # scan + fix loop.json / rebuild mirror
    oma resume --json                 # for scripted consumption
    oma resume --write-summary        # local derived views, not a task-state edit
`,

  status: `
  ${color.bold('oma status')} — Workspace dashboard

  Shows:
    Current phase (inferred from which artifacts exist)
    Best result from best.json (deploy gate status)
    Top 8 leaderboard entries
    Memory snapshot (Dead Ends / Working Patterns counts)
    Last 5 trajectory entries

  ${color.bold('Options:')}
    --cwd <path>          Read workspace from this directory
`,

  log: `
  ${color.bold('oma log')} — Experiment trajectory viewer

  ${color.bold('Options:')}
    --tail <n>            Show last N entries (default: 20)
    --phase <name>        Filter by phase: train | tune | evaluate
    --verbose             Print full JSON for each entry
    --cwd <path>          Read workspace from this directory

  ${color.bold('Examples:')}
    oma log
    oma log --tail 5
    oma log --phase tune
    oma log --verbose --tail 3
`,

  search: `
  ${color.bold('oma search')} — Fetch papers from Semantic Scholar (Stream A seeds)

  Queries Semantic Scholar (free, no API key) and saves structured results
  to .oma/paper/search-cache/ for the $design skill to consume.

  ${color.bold('Options:')}
    --topic <query>       Search query (repeatable for multiple queries)
    --from-knowledge      Derive queries automatically from .oma/knowledge.md
    --limit <n>           Max papers per query (default: 8, max: 20)
    --year-from <year>    Minimum publication year (default: 3 years ago)
    --force               Re-fetch even if cache already exists
    --cwd <path>          Workspace directory (default: cwd)

  ${color.bold('Output:')}
    .oma/paper/search-cache/ss-{slug}.json    Per-query results
    .oma/paper/search-cache/search-results.json  Combined ranked results
    .oma/paper/search-cache/stream-a-seeds.md    Ready for $design Stream A

  ${color.bold('Examples:')}
    oma search --topic "attention mechanism tabular data"
    oma search --topic "graph neural networks" --topic "message passing"
    oma search --from-knowledge
    oma search --from-knowledge --year-from 2023 --limit 10
`,

  index: `
  ${color.bold('oma index')} — Index a reference open-source implementation

  Scans the repository at --src, scores files by importance, extracts
  class/function symbols, and writes a structured codebase index to
  .oma/codebase/ for the $design and $implement skills to consume.

  ${color.bold('Why this matters:')}
    $design Phase 0 loads the codebase to make ideas concretely implementable.
    $implement uses Path A (Adapt) when .oma/codebase/ exists — modifying
    only the files that need to change instead of reimplementing from scratch.

  ${color.bold('Options:')}
    --src <path>          Path to the open-source repository (required)
    --top <n>             Number of key files to index in depth (default: 40)
    --force               Re-index even if .oma/codebase/ already exists
    --cwd <path>          Workspace directory (default: cwd)

  ${color.bold('Output:')}
    .oma/codebase/config.json     Source path, language distribution, index stats
    .oma/codebase/index.json      Scored file list with extracted symbols
    .oma/codebase/symbols.json    Flat symbol map (class/function → file)
    .oma/codebase/key-files.md    Agent-readable file role map ($design loads this)
    .oma/codebase/arch-map.md     Module/class map ($implement uses for surgery)

  ${color.bold('Examples:')}
    oma index --src ./xgboost
    oma index --src ~/code/tabnet --top 60
    oma index --src ./lightgbm --force
`,

  extract: `
  ${color.bold('oma extract')} — Extract benchmark paper into structured sections

  Runs BEFORE starting a Codex session. Converts a PDF paper into structured
  section files that the $requirement skill reads to ground knowledge.md and
  pre-fill requirements.md without a lengthy interview.

  ${color.bold('Options:')}
    --paper <path>        Path to the PDF file (required)
    --force               Re-extract even if .oma/paper/ already exists
    --cwd <path>          Workspace directory (default: cwd)

  ${color.bold('Output:')}
    .oma/paper/raw-text.txt        Full extracted text
    .oma/paper/raw-sections.json   Heuristically split sections
    .oma/paper/meta.json           Title, year, venue, best result (best-effort)
    .oma/paper/manifest.json       Extraction summary

  ${color.bold('Extraction backends (tried in order):')}
    1. pdftotext (poppler-utils)   brew install poppler / apt install poppler-utils
    2. python3 pdfminer.six        pip install pdfminer.six
    3. python3 pypdf               pip install pypdf

  ${color.bold('Examples:')}
    oma extract --paper ./attention.pdf
    oma extract --paper ~/papers/bert.pdf --force
`,
};

// ── Router ────────────────────────────────────────────────────────────────────

async function main() {
  if (hasFlag('-h', '--help') && !cmd) {
    log(HELP.root);
    return;
  }

  const cwd = flagValue('--cwd') || process.cwd();

  switch (cmd) {

    case 'setup':
      if (hasFlag('-h', '--help')) { log(HELP.setup); return; }
      await setup({ cwd, force: hasFlag('--force'), platform: flagValue('-p') || 'codex', overlay: flagValue('--overlay') });
      break;

    case 'go':
      if (hasFlag('-h', '--help')) { log(HELP.go); return; }
      await go({
        cwd,
        stage     : args[1] || 'status',
        reason    : flagValue('--reason') || '',
        startStage: flagValue('--stage') || (args[1] === 'loop' ? args[2] : undefined),
      });
      break;

    case 'search': {
      if (hasFlag('-h', '--help')) { log(HELP.search); return; }
      // Collect all --topic values (flag may appear multiple times)
      const topics = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '--topic' && args[i + 1]) topics.push(args[i + 1]);
      }
      await search({
        cwd,
        topics,
        fromKnowledge : hasFlag('--from-knowledge'),
        limit         : parseInt(flagValue('--limit')     || '8',  10),
        yearFrom      : parseInt(flagValue('--year-from') || String(new Date().getFullYear() - 3), 10),
        force         : hasFlag('--force'),
      });
      break;
    }

    case 'index':
      if (hasFlag('-h', '--help')) { log(HELP.index); return; }
      await index({
        cwd,
        srcPath : flagValue('--src'),
        topN    : parseInt(flagValue('--top') || '40', 10),
        force   : hasFlag('--force'),
      });
      break;

    case 'extract':
      if (hasFlag('-h', '--help')) { log(HELP.extract); return; }
      await extract({ cwd, paperPath: flagValue('--paper'), force: hasFlag('--force') });
      break;

    case 'doctor':
      if (hasFlag('-h', '--help')) { log(HELP.doctor); return; }
      await doctor({ cwd, artifacts: hasFlag('--artifacts'), installation: hasFlag('--installation'), expRef: flagValue('--exp-ref'), json: hasFlag('--json') });
      break;

    case 'status':
      if (hasFlag('-h', '--help')) { log(HELP.status); return; }
      await status({ cwd });
      break;

    case 'log':
      if (hasFlag('-h', '--help')) { log(HELP.log); return; }
      await logCmd({
        cwd,
        tail:    parseInt(flagValue('--tail') || '20', 10),
        phase:   flagValue('--phase') || null,
        verbose: hasFlag('--verbose', '-v'),
      });
      break;

    case 'resume':
      if (hasFlag('-h', '--help')) { log(HELP.resume); return; }
      await resume({
        cwd,
        apply: hasFlag('--apply'),
        query: !hasFlag('--no-query'),
        writeSummary: hasFlag('--write-summary'),
        json : hasFlag('--json'),
      });
      break;

    case 'run':
      if (hasFlag('-h', '--help')) { log(HELP.run); return; }
      await run({ cwd, sub: args[1] || 'status', expRef: flagValue('--exp-ref'),
        taskId: flagValue('--task-id'), scope: flagValue('--scope') || 'loop',
        reason: flagValue('--reason'), note: flagValue('--note'), file: flagValue('--file'),
        interval: Number(flagValue('--interval') || '300'), once: hasFlag('--once'), json: hasFlag('--json') });
      break;

    case 'decision':
      if (hasFlag('-h', '--help')) { log(HELP.decision); return; }
      await decision({
        cwd,
        sub    : args[1],
        card   : flagValue('--card'),
        file   : flagValue('--file'),
        expRef : flagValue('--exp-ref'),
        outcome: flagValue('--outcome'),
        dataJson: flagValue('--data'),
      });
      break;

    case 'xp': {
      if (hasFlag('-h', '--help')) { log(HELP.xp); return; }
      // Parse xp-specific flags
      const xpFlags = {};
      const xpArgs  = [];
      for (let i = 1; i < args.length; i++) {
        if (args[i].startsWith('--') && args[i + 1] && !args[i + 1].startsWith('--')) {
          xpFlags[args[i]] = args[i + 1];
          i++;
        } else if (args[i].startsWith('--')) {
          xpFlags[args[i]] = true;
        } else {
          xpArgs.push(args[i]);
        }
      }
      await xp(xpArgs, xpFlags, { cwd });
      break;
    }

    case 'version':
    case '--version':
    case '-v':
      log(`oh-my-algorithm v${pkg.version}`);
      break;

    case 'help':
    case undefined:
      log(HELP[args[1]] ?? HELP.root);
      break;

    default:
      err(`  ${color.red('✗')} Unknown command: ${color.bold(cmd)}`);
      blank();
      err(`  Run ${color.cyan('oma help')} to see available commands.`);
      blank();
      process.exit(1);
  }
}

main().catch((e) => {
  err(`\n  ${color.red('✗')} Fatal error: ${e.message}`);
  if (process.env.OMA_DEBUG) err(e.stack);
  process.exit(1);
});
