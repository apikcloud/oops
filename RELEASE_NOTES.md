---
hide:
  - toc
---

# Release Notes

This page summarises what's new, improved, or fixed in each version of `oops`.

---

## [1.6.0] - 2026-12-22

Migration plans are now easier to share and to link with your task tracker. 🎉

### ⚠️ Heads up

- Default migration branches now start with `mig/` instead of `upgrade/`. If you have a migration in progress and never set `pull_branch`, add `pull_branch: "upgrade/<version>/pull"` to the `migration` section of `.oops/upgrade/plan.yml` to keep using your current pull branch.

### ✨ What's new

- **Migration plan as a web page**: `oops upgrade plan --format html` opens a report you can sort, filter and search, or save to a file with `--output-path`.
- **Task numbers in branch names**: give a module a `task` in `plan.yml` and use `{task}` in `branch_template` to get branches like `1234-sale_custom`.

### 🔄 Improvements

- `oops upgrade plan --format json` now includes branches, priorities, tasks and groups for each module.

---

## [1.5.0] - 2026-12-17

More control over how your addons are classified, plus a couple of fixes. 🎉

### ✨ What's new

- **Classification overrides**: a new optional `classification` section in `.oops.yaml` lets you mark specific addons (or whole families with patterns like `legacy_*`) as `custom`, `oca` or `third-party` when automatic detection gets it wrong. Rebuild the KB with `oops addons analyze --refresh` after changing it.

### 🐛 Fixes

- `oops release create` now correctly tells apart addons to install from addons to update when an addon gains new files.
- `oops upgrade vanilla --help` now shows the right default branch name.

---

## [1.4.0] - 2026-10-05

A release that makes `oops` easy to drive from scripts and AI agents, plus a cleaner `oops upgrade vanilla`. 🎉

### ⚠️ Heads up

- **Breaking**: the JSON output of `oops addons list` and `oops project show` has a new, stable shape. If you parse it with `jq` or a script, update your queries — for example `.data[]` becomes `.data.addons[]`, and `project show` values now live under `.data.odoo`, `.data.git` and `.data.ci`. See the command docs for the full format.

### ✨ What's new

- **Predictable JSON output**: `oops project show --format json` and `oops addons list --format json` now always return the same keys, with clear `null` values when something is unknown — no more guessing or parsing display text.
- **Richer project facts**: `oops project show --format json` exposes your Odoo version and edition, image age, available updates, git branch, releases, last commit and latest CI run as ready-to-use values.
- **Addon summary at a glance**: `oops addons list --format json` includes totals by location and classification and lines of code, plus each addon's path in the repository.

### 🔄 Improvements

- The dashboard header now shows your project's Odoo version and branch.
- `oops project show` tells you explicitly when the image registry can't be reached.
- `oops upgrade vanilla` cleans up symlinks left broken after stripping addons and tells you which ones were removed.

### 🐛 Fixes

- `oops upgrade vanilla` now resets `requirements.txt` to just the upgrade tooling instead of keeping stale dependencies from the old version.

---

## [1.3.1] - 2026-09-17

A quick bugfix release for `oops upgrade vanilla`.

### 🐛 Fixes

- Fixed a crash in `oops upgrade vanilla` (and `oops submodules remove`) when stripping certain OCA submodules: the tool could error out with "pathspec did not match any files" instead of cleanly removing the submodule.

---

## [1.3.0] - 2026-09-17

A small release focused on private-repo access and smoother upgrade checks.

### ✨ What's new

- **Clone private repos over HTTPS**: `oops project clone` now accepts a `--token` option (or reads `GH_TOKEN`/`GITHUB_TOKEN`), so you can clone private GitHub repositories without switching to SSH.
- **Fewer false alarms during `oops upgrade vanilla`**: you can now allowlist known "dotless" custom model names so they no longer get flagged as suspicious Odoo core modules during the strip.

---

## [1.2.0] - 2026-09-14

The upgrade tooling gets a new name and a brand-new experimental "vanilla" mode for full version-up-migration projects. 🎉

### ✨ What's new

- **`oops migrate` is now `oops upgrade`** (experimental rename — `analyze`, `plan`, `prepare`, `apply` work the same as before, just under the new name).
- **`oops upgrade vanilla`** (experimental): a new command for MdV (montée de version) projects that need a clean return to Odoo standard. It builds a branch on the target version with every addon and submodule removed, the Odoo version bumped, project files synced, and the right pip/package requirements added — with warnings if it spots a module that looks like real Odoo core.

### 🐛 Fixes

- Smoother confirmation flow for `oops upgrade vanilla`: it now checks for KB naming collisions and asks for confirmation before touching anything.
- More reliable module removal order, now based on your project's actual installed modules list.
- Removed noisy warnings that could appear while scanning older Odoo source code.

---

## [1.1.0] - 2026-09-10

A small quality-of-life release for submodule management.

### ✨ What's new

- **`oops submodules add`**: you can now pass a repo as `org/repo` or just `repo` (using your configured GitHub owner), instead of always typing the full SSH/HTTPS URL

---

## [1.0.2] - 2026-09-03

A small bugfix release.

### 🐛 Fixes

- Fixed a crash in `oops project show` (and other commands that check for image updates) when the Docker image feed contained a tag without a version number

---

## [1.0.1] - 2026-09-01

A tiny maintenance release with no user-facing changes — just a type-hint correction under the hood.

---

## [1.0.0] - 2026-08-27

`oops`'s first stable 1.0 release — a new PR check command, smarter analysis caching, and an under-the-hood engine extraction. 🎉

### ✨ What's new

- **`oops pr check`**: check pull request status directly from the CLI, now also shown on the dashboard
- **`oops addons analyze --all`**: analyze every addon in one go instead of listing paths one by one
- **`oops addons analyze --installed-only` / `oops addons refactor --installed-only`**: focus the analysis on addons actually installed in your project

### 🔄 Improvements

- Module analysis is now smarter about when to recompute: only an actual code change to a module or one of its dependencies triggers a fresh analysis — a KB rebuild alone no longer wipes the cache
- Lines-of-code counts are now cached too, so repeated `list`/`analyze` runs skip redundant work on unchanged addons
- `oops project doc` has been removed — use `oops project serve` instead for the same information, always up to date

### ⚠️ Heads up

- **Breaking**: `oops addons analyze` and `oops addons refactor` now include root addons that aren't listed in `installed_modules.txt` by default. Pass `--installed-only` to keep the previous behavior.

---

## [0.28.0] - 2026-08-25

Sharper requirements checking and a bug fix for generated requirements files.

### ✨ What's new

- **`oops requirements check`**: now catches invalid version ranges, unsupported operators, and conflicting `==` pins across your addons

### 🐛 Fixes

- **`oops requirements update`**: `!=` version constraints are no longer dropped from the generated `requirements.txt`

---

## [0.27.0] - 2026-07-01

A new `oops migrate` command suite to help move third-party modules toward upstream. 🎉

### ✨ What's new

- **`oops migrate analyze`**: see at a glance how much effort it'll take to migrate each third-party module — upstream PR status, effort scoring, and a shareable HTML report
- **`oops migrate plan`**: generate a step-by-step migration plan for your modules, with automatic detection of "ghost" modules and their target dependencies
- **`oops migrate prepare`**: get your migration branch ready before applying a plan
- **`oops migrate apply`**: run the plan — pulls modules, adds submodules, and opens/tracks the right pull requests automatically
- Upstream pull request search now also finds closed PRs, not just open ones

---

## [0.26.0] - 2026-06-23

New command to clean up PR submodules after a PR is merged.

### ✨ What's new

- **`oops pr replace`**: once a PR is merged, run this to swap the PR fork submodule for the canonical upstream — symlinks are rewritten automatically, no manual cleanup needed

---

## [0.25.0] - 2026-06-23

New PR exploration command and two reliability fixes.

### ✨ What's new

- **`oops pr explore`**: browse pull requests from any GitHub repository — not just your current project

### 🐛 Fixes

- **`oops pr`**: fixed a crash that could occur when PR output contained unexpected trailing data
- **`oops submodules`**: fixed an error when removing a submodule whose path was not tracked in the index

---

## [0.24.0] - 2026-06-22

New clone shorthand, smarter PR status display, and an MCP server.

### ✨ What's new

- **`oops project clone`**: clone any repository with a shorthand URL — no need to type full URLs anymore
- **Merged vs. closed PRs**: `oops pr show` now clearly distinguishes between merged and closed pull requests
- **MCP server**: `oops` now exposes a read-only MCP server over its analysis pipeline — integrate it with your AI tooling

---

## [0.23.0] - 2026-06-22

Unified mutation workflow and new pull request management command.

### ✨ What's new

- **`oops pr manage`**: manage pull requests directly from the CLI — approve, merge, or close PRs without leaving your terminal
- **Consistent mutation workflow**: all commands that modify your repository now follow the same mutator+commit pattern — predictable, auditable, no surprises

---

## [0.22.0] - 2026-06-19

New pull request viewer and submodule name validation.

### ✨ What's new

- **`oops pr show`**: list open pull requests directly from the CLI — browse PRs without leaving your terminal
- **`oops submodules check`**: submodule names are now validated automatically — catch naming issues before they cause problems

---

## [0.21.0] - 2026-06-16

New tooling for installation and a deeper view into your Odoo modules.

### ✨ What's new

- **MRO method stack in `oops project serve`**: click on any method and browse its full inheritance chain — see each override in context, with source code pulled directly from your Odoo installation
- **Linux installer**: `oops` can now be installed on Linux with a single script — no manual steps required
- **Automated GitHub releases**: new releases are now published automatically on GitHub

### 🐛 Fixes

- **`oops project serve`**: fixed an edge case that could cause a crash when browsing certain model nodes

---

## [0.20.0] - 2026-06-08

A big update focused on documentation, visualization, and the analysis pipeline. 🎉

### ✨ What's new

- **`oops project serve`**: browse your project's documentation in the browser — a fully offline single-page app, no server or internet connection needed
- **`oops project doc`**: generate a complete Markdown documentation site for your project, with per-method detail pages, model indexes, and module tables
- **`oops addons analyze`: domain profile** — instantly see which Odoo functional domains your module touches (Sales, Accounting, Inventory…) and which transversal pillars (product, analytic…) it relies on, with weighted scores; tune weights in `.oops.yaml`
- **`oops addons analyze --format html`**: HTML reports are back — a single self-contained file you can open directly in your browser or share as an attachment, no external dependencies
- **`oops addons analyze`: richer JSON output** — flat, id-addressable lists of models, fields, methods, and views (IR v2); method line ranges and source paths included
- **Improved HTML reports**: model pages now show a provenance table, metrics panel, method drawer, and origin badge; addon classification displayed as a Mermaid pie chart
- **Dashboard**: depends and release views added to the dashboard and `oops project serve`

### 🔄 Improvements

- All HTML output is now built from a single shared TypeScript UI bundle — consistent look and feel across all commands

### 🐛 Fixes

- **`oops addons analyze`**: `inherited_from` references now point to the module that first defined the method, not an intermediate module that merely re-inherited it
- **KB accuracy**: `create` role and model description are now correctly preserved when a module reopens a model it defined earlier

---

## [0.19.3] - 2026-06-04

A small update that fixes an over-strict check. Thanks for your trust! 🎉

### 🐛 Fixes

- **`oops requirements check`**: the command always reported an error, even when everything was in order. This is now fixed.
- The `--no-fail` option is now properly respected by the check commands (`requirements check`, `project check`, `submodules check`).

---

## [0.19.2] - 2026-06-03

Patch fix for machine-readable output.

### 🐛 Fixes

- **`oops addons`**: fixed incorrect key name in machine output — the field is now `data` (was `addons`)

---

## [0.19.1] - 2026-06-03

Maintenance release — internal refactoring only, no visible changes for end users.

### 🔄 Improvements

- Validation logic, check command internals, and output handling refined for consistency and extensibility

---

## [0.19.0] - 2026-06-01

Big update to `oops addons analyze`, a new submodules cleanup command, and a new dependency viewer.

### ✨ What's new

- **`oops submodules clean`**: interactively clean up stale or unused submodule entries — no more manual Git plumbing
- **`oops depends show`**: new command that renders your module's dependency graph as an HTML report; open it in a browser for a visual overview
- **`oops addons analyze`**: now surfaces views, actions, menus, inherited methods, and field totals — a much richer picture of what each module contains
- **`oops addons analyze`**: JSON output enriched with origin tiers, ancestor info, and per-view lists for programmatic use
- **KB XML scanner**: the knowledge base now indexes Odoo views, actions, and menus from module data files, powering the richer analysis

### 🔄 Improvements

- **`oops addons analyze`**: fully redesigned report layout with structured metrics
- Terminal output for `addons list`, `project show`, `release show`, `misc usage`, and `misc build` is now built on a unified presenter/formatter system — consistent formatting across commands
- Logging and progress indicators unified across all commands for a smoother experience

### 🐛 Fixes

- **`oops addons analyze`**: fixed an issue where the JSON output could have an incorrect shape

### ⚠️ Note

- The KB schema has been bumped to version 4. Your existing KB cache must be rebuilt: run `oops misc build-kb`. Project KBs rebuild automatically on next use.

---

## [0.18.0] - 2026-05-19

New project bootstrap command and improvements to module analysis.

### ✨ What's new

- **`oops project convert`**: new guided command to bootstrap an Odoo project — sets the Odoo version and syncs mandatory project files in one step; supports `--version`, `--release`, and `--enterprise` flags

### 🔄 Improvements

- **`oops addons analyze`**: the model table now shows a "Type" column (model/transient/abstract) and columns are reorganised in a fixed logical order; "New fld"/"Inh fld" renamed to "Own"/"Inh"

---

## [0.17.0] - 2026-05-18

New commands for addon management and code statistics.

### ✨ What's new

- **`oops addons manage`**: interactively link and unlink addon symlinks — manage which addons are visible to Odoo without touching the filesystem by hand
- **`oops addons list`**: new LOC (lines of code) columns show module size at a glance, with a progress spinner for large projects
- **`oops addons analyze`**: structured summary of an Odoo module — instantly see what a module contains
- New per-addon LOC statistics powering the updated list and analyze features

---

## [0.16.0] - 2026-05-17

Rich terminal output, Odoo Themes support, and automatic file formatting.

### ✨ What's new

- **Rich terminal output**: `oops addons analyze`, `oops addons refactor`, and `oops odoo show` now display enhanced, formatted output — cleaner panels, color-coded tables, and better structure at a glance
- **Odoo Themes repository**: `oops odoo download` and `oops odoo update` now manage the Themes repository (`odoo/design-themes`) by default, alongside Community and Enterprise. Use `--themes/--no-themes` and `--community/--no-community` for targeted operations
- **`oops odoo show`**: new summary panel (Versions / Community / Enterprise / Themes) and a Themes column in the table
- **Commit-time auto-formatting**: Python and XML files are automatically formatted when committed through `oops`

### 🐛 Fixes

- `oops odoo download --no-enterprise`: a clone failure in the Community repository now correctly reports an error and exits
- Documentation site display fix

---

## [0.15.1] - 2026-05-13

A small fix for the README update command.

### 🐛 Fixes

- `oops readme update`: addons are now listed in alphabetical order in the generated README table

---

## [0.15.0] - 2026-05-11

Smarter Python requirements management: fewer false positives, automatic deduplication, and conflict detection.

### 🔄 Changes

- **Import name normalization**: `oops requirements` now maps Python import names to their pip package names automatically (e.g. `dateutil` → `python-dateutil`, `PIL` → `Pillow`) — no more spurious differences caused by naming mismatches
- **Deduplication**: duplicate lines are removed from the generated `requirements.txt`
- **Version constraint merging**: when multiple modules require the same package at different versions, `oops requirements` picks the tightest compatible range automatically; exact `==` pins that conflict with a range are flagged so you can resolve them manually
- **Missing file handled gracefully**: `oops requirements check` no longer crashes on a fresh project where `requirements.txt` doesn't exist yet

---

## [0.14.0] - 2026-05-11

New experimental commands to analyze and refactor Odoo modules using a built-in knowledge base.

### ✨ What's new

- **`oops misc build-kb`** (experimental): build a global knowledge base for your Odoo version, used by the analyze and refactor commands
- **`oops addons analyze`** (experimental): get a structured summary of any custom Odoo module — useful for audits and code reviews
- **`oops addons refactor`** (experimental): automatically apply canonical section headers and docstring skeletons to custom module files; the project knowledge base is rebuilt when stale
- **`oops addons refactor --refresh`**: force a knowledge base rebuild before running, even when the KB looks fresh
- `installed_modules.txt` convention: list your installed modules (one per line) to help `oops` build an accurate project knowledge base

---

## [0.13.0] - 2026-05-04

A new feature for project initialisation and an internal fix.

### ✨ What's new

- **Default admin password**: `oops project init` now sets a default admin password in the generated stack configuration

### 🐛 Fixes

- Updated internal submodule reference

---

## [0.12.3] - 2026-04-27

A small fix for the addons workflow.

### 🐛 Fixes

- `oops addons`: fixed an issue where the migration command was printed even when no file was saved

---

## [0.12.2] - 2026-04-27

A small fix in the release tooling.

### 🐛 Fixes

- Fixed an issue where generated changelog section headers were missing the `v` prefix in version numbers

---

## [0.12.1] - 2026-04-23

A targeted bug fix for the `oops submodules add` command.

### 🐛 Fixes

- `oops submodules add`: fixed an issue where incorrect file paths were staged after adding a new submodule

---

## [0.12.0] - 2026-04-16

Small quality-of-life improvements and a bug fix in the project initialisation.

### ✨ What's new

- **`oops requirements check --no-fail`**: you can now run the requirements check without blocking your workflow — differences are still displayed, but the command exits successfully

### 🔄 Changes

- **`oops project exclude`**: the pre-commit flag has been renamed from `--hook` to `--fail` for consistency with other commands

### 🐛 Fixes

- `oops project init`: the generated `docker-compose.yml` now correctly mounts `./.config` instead of `./config` for the Odoo configuration directory

---

## [0.11.0] - 2026-04-16

Improved workspace generation and a more ergonomic submodule workflow.

### ✨ What's new

- **Odoo sources in your workspace**: `oops misc create-workspace` and `oops project init` now accept `--include-sources` to add the Odoo Community and Enterprise source directories as workspace folders in VSCode — great for go-to-definition and cross-project navigation

### 🔄 Changes

- **`oops submodules add` reworked**: the branch is now the first argument (before the URL), a `-y/--yes` flag skips the confirmation prompt, the URL scheme is automatically normalized to the configured value, and a pre-flight check prevents confusing errors when a stale `.git/modules` directory already exists

### 🐛 Fixes

- `oops odoo show`: the `--base-dir` option has been removed — the sources directory is now always read from `odoo.sources_dir` in config, consistent with all other Odoo commands

---

## [0.10.0] - 2026-04-14

Usage tracking and a new pre-commit hook for Python requirements validation.

### ✨ What's new

- **Usage statistics**: every `oops` command invocation is recorded locally; run `oops misc usage` to see which commands you use most, sorted by frequency
- **Requirements pre-commit hook**: a new `check-requirements` hook validates that `requirements.txt` is in sync with addon manifest dependencies — catches missing or extra entries before they reach CI

---

## [0.9.0] - 2026-04-14

Smarter workspace generation: missing Odoo sources are fetched automatically.

### ✨ What's new

- `oops misc create-workspace` now downloads missing Odoo sources automatically before generating the workspace file; use `--without-download` to opt out

### 🔄 Changes

- Workspace Python analysis paths now reflect the actual project edition (community-only vs community + enterprise)
- `oops addons download` switches to SSH `git clone` (depth=1) — no GitHub token required; `.gitignore` entries are managed with tagged blocks that accumulate across runs

### 🐛 Fixes

- `oops addons download`: fixed a silent `.gitignore` corruption that wrote a comma-joined string instead of one entry per line

---

## [0.8.0] - 2026-04-13

New commands for project creation, config editing, and submodule removal.

### ✨ What's new

- **`oops --version`**: display the installed version at any time
- **Remove a submodule interactively**: `oops submodules remove` presents a numbered menu to pick the submodule to delete
- **Create a new GitHub project**: `oops misc new-project` scaffolds a repository from a template, clones it locally, and triggers the update workflow — all in one command
- **Edit your config**: `oops misc edit-config` opens `~/.oops.yaml` (or the local `.oops.yaml`) directly in your default editor
- **Pre-commit hook integration**: `oops project exclude --hook` raises an error when the exclusion list was updated, prompting pre-commit to re-run automatically
- **Unified manifest checker**: `oops-check-manifest` now accepts addon names, file paths, or directories — works identically from the CLI and from pre-commit

### 🐛 Fixes

- `oops submodules check`: fixed a false positive on pull-request submodule placement

---

## [0.7.0] - 2026-04-10

New command to scaffold a complete Docker Compose stack for an Odoo project.

### ✨ What's new

- **`oops project init`**: generates `docker-compose.yml` and `.config/odoo.conf` for the current project; optional services (`--with-maildev`, `--with-sftp`), port override (`--port`), and production-like mode (`--no-dev`)
- **`oops project sync` overrides**: `--branch` and `--files` let you target a specific remote branch or file list at call time, without touching the config

### 🐛 Fixes

- `oops project exclude`: fixed a crash when the addon list was a generator; overhauled formatting and ensured changes are always committed
- `oops project show`: removed duplicate package and requirements rows from the output

---

## [0.6.0] - 2026-04-09

Batch submodule initialization, README generation, and requirements management.

### ✨ What's new

- **`oops submodules init`**: initialize and update all submodules recursively with configurable parallel jobs (`-j/--jobs`, default 4)
- **`oops project exclude`**: generate the pre-commit exclusion list for third-party addons automatically
- **Requirements management**: `oops requirements check` compares `requirements.txt` against manifest dependencies; `oops requirements update` rewrites it from scratch
- **`oops readme update`**: generate the addon table in `README.md` with version badges, maintainer avatars, and summaries

### 🐛 Fixes

- `oops submodules fix` and `oops submodules check`: fixed URL scheme detection that always triggered due to incorrect scheme comparison
- `oops readme update`: `--no-commit` flag default was inverted, preventing commits in all cases

---

## [0.5.0] - 2026-04-08

Documentation browser, VSCode workspace generator, and auto-discovery of command groups.

### ✨ What's new

- **`oops misc view-doc`**: open the `oops` documentation site in your default browser
- **`oops misc create-workspace`**: generate a ready-to-use VSCode workspace file for any Odoo project
- Command groups are now auto-discovered at startup — adding a new group requires no manual registration
- `oops addons materialize`: redesigned with `--include`/`--exclude` filters; materializes all addons by default

---

## [0.4.0] - 2026-04-07

Full Odoo source management and a manifest version-bump lint rule.

### ✨ What's new

- **Odoo source commands**: `oops odoo download` clones Community and Enterprise via SSH into a shared team directory; `oops odoo update` pulls the latest commit or snapshots at a given date (`--date`); `oops odoo show` lists all local checkouts with their commit hash and date
- **Manifest version bump rule**: `ManifestVersionBump` enforces that the version is bumped on modified manifests; supports `strict` (every commit) and `trunk` (once per release) strategies
- New `odoo` section in `~/.oops.yaml`: configure `sources_dir`, `community_url`, and `enterprise_url`

### 🐛 Fixes

- Config loading: `~` is now correctly expanded in path values; `Optional[Path]` fields no longer crash when the default is `None`

---

## [0.3.1] - 2026-04-07

### 🐛 Fixes

- Eliminated a spurious `UserWarning: Unknown config key ignored: 'version'` on every config load

---

## [0.3.0] - 2026-04-06

Manifest linting, release management, and project file sync.

### ✨ What's new

- **Manifest lint and autofix**: `oops manifest check` and `oops manifest fix` enforce required keys, author/maintainers/summary rules, version format, and canonical key ordering — all configurable via `.oops.yaml`
- **Release commands**: `oops release create` and `oops release show` for semver release management
- **`oops project sync`**: sparse-clone a remote repository and copy configured files (CI workflows, pre-commit config, etc.) into the local project
- Config is now loaded lazily on first access — a clear error is shown immediately when no `.oops.yaml` is found

### 🔄 Changes

- All commands unified under a shared base class for consistent repo resolution and error handling
- Legacy `oops/git/` module removed; all git operations consolidated into `services/git.py`

---

## [0.2.0] - 2026-04-03

New submodule and addon commands, migration to GitPython.

### ✨ What's new

- `oops addons compare`: compare addon lists between two sources
- `oops submodules replace`: replace a submodule in-place
- `oops submodules fix`: repair broken submodule configuration

### 🔄 Changes

- Migrated internals to the GitPython library for more reliable git operations
- Module structure reorganized; git operations decoupled from command logic

### 🐛 Fixes

- `oops addons diff`: fixed detection of modified addons
- `oops submodules add`: fixed error path handling
- Fixed entry points and imports after module restructuring

---

## [0.1.0] - 2025-11-19

First public release of `oops` with initial support for addon management, project configuration, and git submodule workflows.
