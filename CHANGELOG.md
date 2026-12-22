---
hide:
  - toc
---

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.6.0] - 2026-12-22

### Added

- `oops upgrade plan`: new per-module `task` field in `plan.yml`, usable as `{task}` in `branch_template` (e.g. `{task}-{module}`); modules without a task fall back to `mig/{to}/{module}`
- `oops upgrade plan --format html`: sortable and filterable HTML report of the plan (action, priority, branch, task, group, origin, tools), written to a file with `--output-path`
- `oops upgrade plan --format json`: new `migration` object (versions, destination and pull branches) and per-module `level`, `group`, `task`, `rename`, `reason`, `priority`, `depends_on`, `resolved_branch` and `resolved_tools`

### Changed

- `oops upgrade`: default migration branches now use the `mig/` prefix instead of `upgrade/` (`mig/{to}/{module}` and `mig/{to}/pull`). Existing plans keep their `branch_template`, but a plan without an explicit `pull_branch` now resolves to `mig/{to}/pull`

### Documentation

- Branch naming rules and HTML report usage for `oops upgrade plan`

## [1.5.0] - 2026-12-17

### Added

- New optional `classification` config section to force the class (`custom`, `oca`, `third-party`) of specific addons by exact name or glob; overrides automatic detection, exact names beat globs

### Fixed

- `oops release create`: Error selecting between installation and update for addons if new file in addons.
- `oops upgrade vanilla`: `--branch` help now shows the actual default branch name `mig/<to_version>/vanilla`

## [1.4.0] - 2026-10-05

### Breaking Changes

- `oops addons list --format json`: `data` is now an object `{summary, addons}`. The top-level `metrics` list, flat `loc_*` keys, top-level `loc_pct` and the `symlink` / `root` / `rel_path` keys are removed (replaced by `summary`, nested `loc`, `location` and `path`)
- `oops project show --format json`: the pre-formatted `metrics` rows are replaced by typed `data.odoo`, `data.git` and `data.ci` objects

### Added

- Agent-readable JSON contract for `oops project show` and `oops addons list`: every payload uses a fixed envelope `{data, warnings, errors, metadata}`, and every `data` key is always present (`null` when unknown, never a display string)
- `oops project show --format json`: typed Odoo image info (release date, age, available updates), git info (remote, branch, last/next releases, last commit) and latest GitHub Actions run
- `oops addons list --format json`: aggregate `summary` (counts by location and classification, lines of code) and repo-relative `path` per addon
- `oops upgrade vanilla`: sweep root symlinks left broken by the strip (including ones already broken before the run) and report each one as a warning

### Changed

- Machine output of commands without a dedicated JSON shape now also includes an `errors` key
- `oops project show`: an image registry fetch failure is now reported as a warning (the `Update(s)` row reads `Could not fetch`)
- `oops addons list --format html` and the dashboard read the new JSON shape; the dashboard header now shows the project's Odoo version and branch from `oops project show`
- Addon discovery and submodule removal are factored into shared helpers used by `oops addons list`, `oops submodules remove/prune` and `oops upgrade`; `oops upgrade vanilla` derives root symlinks from the addon list instead of a filesystem walk

### Fixed

- `oops upgrade vanilla`: `requirements.txt` is now overwritten with only the `upgrade-util` line instead of being merged with the previous content

### Documentation

- JSON output sections (envelope, examples, null rules, `jq` recipes) for `oops project show` and `oops addons list`

## [1.3.1] - 2026-09-17

### Fixed

- `oops upgrade vanilla` / `oops submodules remove`: stop collecting OCA's setup.py egg-info convention symlinks (`setup/<addon>/odoo/addons/<addon>`) when planning submodule symlink removal — those paths live inside the submodule's own tree and aren't tracked by the superproject index, so `git rm` on them always failed with "pathspec did not match any files".

## [1.3.0] - 2026-09-17

### Added

- `oops project clone`: new `--token` option (or `GH_TOKEN`/`GITHUB_TOKEN` env vars) to authenticate HTTPS clones of private repositories; the token is embedded as HTTPS credentials and redacted from any clone error message. Ignored for SSH URLs.
- `oops upgrade vanilla`: new `upgrade.dotless_models` config to allowlist dotless Odoo technical model names (e.g. custom abstract wizards) so they aren't flagged as suspect core/enterprise modules during the strip.

## [1.2.0] - 2026-09-14

### Added

- `oops migrate` is renamed to `oops upgrade` (all subcommands move with it: `analyze`/`plan`/`prepare`/`apply`). This is an experimental rename — `oops migrate` is not kept as an alias.
- `oops upgrade vanilla` **(experimental)**: new command that builds a "vanilla" migration branch on the target Odoo version — removes every discovered addon and submodule regardless of classification, bumps `odoo_version.txt`, syncs project scaffolding from `sync.remote_url`, and writes the `upgrade-util` requirement while ensuring `git` is present in `packages.txt`. It cross-checks removed modules against the global Odoo KB and warns (without skipping) on suspected core/enterprise modules, and reports swept-up "orphan submodules" separately from the addon table.

### Fixed

- `oops upgrade vanilla`: build the branch on the target version, not the source one.
- `oops upgrade vanilla`: defer branch creation until after user confirmation, and show the KB collision warning before the strip confirmation.
- `oops upgrade`: compute real module removal order from `installed_modules.txt` instead of discovered addons alone.
- `oops upgrade vanilla`: use `--pre-upgrade-scripts` for the generated uninstall script.
- Suppress `SyntaxWarning` noise when scanning legacy Odoo source during module inspection.

### Changed

- Generated upgrade output folder renamed to singular `upgrade/`.

## [1.1.0] - 2026-09-10

### Added

- `oops submodules add`: the repository URL argument now also accepts an `<org>/<repo>` shorthand or a bare `<repo>` name (expanded using the configured `github.owner`), in addition to full SSH/HTTPS URLs.

## [1.0.2] - 2026-09-03

### Fixed

- `oops project show` / `oops addons ...`: `fetch_odoo_images` no longer crashes on tags with a null `version` field (e.g. a `main`/branch tag) in the images source feed; such entries are now skipped instead of raising `float() argument must be a string or a real number, not 'NoneType'`.

## [1.0.1] - 2026-09-01

### Fixed

- `oops_engine.utils.deep_visit`: corrected `Generator` type hint to the full 3-argument form (`Generator[Tuple[str, Any], None, None]`)

## [1.0.0] - 2026-08-27

### Added

- `oops pr check`: new command to check pull request status, wired into the dashboard.
- `oops addons analyze --all`: analyze every discoverable addon instead of specifying paths, mirroring `oops addons list --all`.
- `oops addons analyze --installed-only` / `oops addons refactor --installed-only`: restrict the project KB scan to addons listed in `installed_modules.txt`, excluding root addons that aren't installed.

### Changed

- `oops addons analyze`'s per-module analysis cache is now keyed by a content fingerprint of the module's own source chained with its dependencies', instead of the project KB's `generated_at` timestamp. A KB rebuild alone (schema migration, `installed_modules.txt` mtime, global-KB refresh) no longer invalidates every module's cached analysis — only an actual edit to a module's own files or a dependency's does.
- `oops addons list` and `oops addons analyze`'s per-addon LOC computation (`cloc`) is now cached across invocations, keyed by the same content fingerprint, in the project's KB SQLite file. Unchanged addons skip the `cloc` subprocess on subsequent runs — previously `analyze` shelled out to `cloc` for every module's total-LOC computation on every run, uncached, regardless of the analysis cache.
- **Breaking**: `oops addons analyze` and `oops addons refactor` now scan addons at the repo root that aren't listed in `installed_modules.txt` into the project KB by default (previously excluded, with only a warning). Pass `--installed-only` to restore the old behavior.

### Removed

- `oops project doc`: the Markdown documentation site generator has been removed. Use `oops project serve` for an interactive, always-up-to-date view of the same inventory + analysis data.

### Documentation

- Fixed stale mkdocstrings references following the `oops_engine` package extraction.

## [0.28.0] - 2026-08-25

### Added

- `oops requirements check`: new checks for invalid version ranges, unsupported operators, and conflicting `==` pins

### Fixed

- `oops requirements update`: `!=` constraints are now preserved in the generated `requirements.txt`

## [0.27.0] - 2026-07-01

### Added

- `oops migrate analyze`: new command to assess third-party module migration effort — reports upstream PR status, effort metrics, and an HTML output report
- `oops migrate plan`: new command to generate a dependency-aware migration plan; detects ghost modules and resolves target dependencies
- `oops migrate prepare`: new command to prepare the migration branch (reset/checkout) ahead of applying a plan
- `oops migrate apply`: new command to execute a migration plan — pulls modules, adds submodules, and integrates the `oops pr add` flow for PR-based modules
- GitHub upstream PR search now includes closed pull requests, not just open ones

### Documentation

- `oops migrate` command reference page, docstrings, and experimental markers added

## [0.26.0] - 2026-06-23

### Added

- `oops pr replace`: new command to swap a PR fork submodule for its canonical upstream — removes the PR sub, adds/reuses the upstream sub, and rewrites root symlinks in one step

## [0.25.0] - 2026-06-23

### Added

- `oops pr explore`: new command to list pull requests from any GitHub repository

### Fixed

- `oops pr`: guard filter check and JSON parse against trailing output
- `oops submodules`: skip index remove when old path is not tracked

## [0.24.0] - 2026-06-22

### Added

- `oops project clone`: new command to clone repositories using shorthand URL syntax
- `oops pr show`: pull request list now distinguishes merged from closed states
- MCP server: new read-only MCP server exposing the analysis pipeline

## [0.23.0] - 2026-06-22

### Added

- `oops pr manage`: new command to manage pull requests (approve, merge, close)
- Shared mutation workflow: all mutator commands now follow a unified mutator+commit pattern

### Changed

- All mutator commands ported to the mutator+commit workflow for consistent staging and commit behaviour

## [0.22.0] - 2026-06-19

### Added

- `oops pr show`: new command to list pull requests
- `oops submodules check`: submodule name validation

## [0.21.0] - 2026-06-16

### Added

- `oops project serve`: MRO method stack with Odoo source display — browse the full inheritance chain of any method, with source code from the Odoo installation
- Linux installer script and automated GitHub release workflow

### Fixed

- `oops project serve`: type assertion for `model_node` refined

## [0.20.0] - 2026-06-08

### Added

- `oops project serve`: offline SPA for browsing project documentation in the browser — opens directly, no server required
- `oops project doc`: Markdown site generator for project documentation; method detail pages with slugified paths and linked model cells; tables for module and model index pages
- `oops addons analyze`: domain profile block in JSON/HTML output — quantifies how much a module touches each Odoo functional domain (Sales, Accounting, Inventory…) and transversal pillars (product, analytic…); scores are proportional and relative; configurable weights via `analyze.domain_weights` in `.oops.yaml`
- `oops addons analyze --format html`: re-enabled as a self-contained single-file SPA (zero external dependencies, opens over `file://`, shareable as an attachment)
- `oops addons analyze`: IR v2 JSON output with flat, id-addressable lists of models, fields, methods, and views
- `oops addons analyze`: method list, symbol line ranges, and source paths in output
- Dashboard and `oops project serve`: depends and release views
- Model page: provenance table, metrics, method drawer, and origin badge
- Mermaid pie chart for addon classification in HTML reports
- KB: model `_description` extracted, inherited, and flagged across the dependency chain

### Changed

- All HTML output unified onto a single TypeScript UI bundle — self-contained reports shared across `addons analyze`, `project serve`, and the dashboard

### Fixed

- KB: `inherited_from` now resolves to the original definer (the module that first introduced the symbol), not the closest re-inheritor in the dependency chain
- KB: `create` role and `_description` preserved on intra-module model reopens

### Documentation

- Domain profile, HTML output format, and `resolve_symbol_root` algorithm documented

## [0.19.3] - 2026-06-04

### Fixed

- `oops requirements check`: removed legacy code that always reported failure ("Requirements differ") even when requirements matched
- Check commands (`requirements check`, `project check`, `submodules check`) now honor the `--no-fail` option and only exit non-zero on real errors

### Changed

- Added an `unwrap` accessor on `Result`/`Output` to replace scattered `assert data is not None` checks with a clear error
- Commands now read execution metadata via `get_metadata()` instead of threading it through the Click context
- Simplified presenter return types by dropping the redundant `Output` wrapper layer
- Check result messages, warnings, and errors are now sorted for stable output

## [0.19.2] - 2026-06-03

### Fixed

- Renamed `addons` key to `data` in machine-readable output for addons commands

## [0.19.1] - 2026-06-03

### Changed

- Unified validation logic across check commands for consistency
- Reworked `submodules check` internals for extensibility
- Standardized command output handling with presenters across remaining commands

## [0.19.0] - 2026-06-01

### Added

- XML scanner: KB pipeline now indexes `ir.ui.view`, `ir.actions.act_window`, and `ir.ui.menu`
  records (plus `<template>`, `<menuitem>`, `<act_window>` shorthands) from each module's
  manifest `data` files. View-type resolution for extension views handled in a two-pass algorithm.
- `oops submodules clean`: interactive cleanup command to remove stale or unused submodule entries
- `oops depends show`: new command that renders module dependency information with an HTML template output
- `oops addons analyze`: views, actions, and menus per module now surfaced in the analysis report
- `oops addons analyze`: inherited methods and field totals now surfaced
- `oops addons analyze`: JSON output enriched with origin tiers, ancestor info, and per-view list
- `oops addons analyze`: redesigned analysis report with structured metrics
- Command execution metadata collected and exposed (timing, exit code, command path)
- New output rendering system: presenter/formatter/serializer architecture with HTML sink and analyze template

### Changed

- KB schema bumped to version 4. Existing global KBs (`~/.cache/oops/kb/`) must be rebuilt via
  `oops misc build-kb`. Project KBs auto-rebuild on next `oops addons analyze` / `oops addons refactor`.
- Terminal output for `addons list`, `project show`, `release show`, `misc usage`, and `misc build`
  migrated to unified presenter/formatter pattern
- Logging and Rich live progress unified across commands

### Fixed

- `oops addons analyze`: fixed JSON shape regression in structured output

### Documentation

- Command reference pages for `oops submodules clean` and `oops depends show` to be added
- Docstrings for new output/presenter/formatter modules to be written

## [0.18.0] - 2026-05-19

### Added

- `oops project convert`: new bootstrap command — sets the Odoo version and syncs mandatory project files in one step; supports `--version`, `--release`, and `--enterprise` flags

### Changed

- `oops addons analyze`: model table now shows 9 fixed columns in logical order; new "Type" column (model/transient/abstract); columns renamed from "New fld"/"Inh fld" to "Own"/"Inh"

## [0.17.0] - 2026-05-18

### Added

- `oops addons manage`: interactive command to link and unlink addon symlinks
- `oops addons list`: LOC (lines of code) columns and progress spinner
- `oops addons analyze`: structured module summary command
- Per-addon LOC statistics service (`services/loc`)

## [0.16.0] - 2026-05-17

### Added

- `oops odoo download` / `oops odoo update`: manage the Themes repository (`odoo/design-themes`) alongside Community and Enterprise; new `--themes/--no-themes` and `--community/--no-community` flags; `OdooConfig.themes_url` defaults to `git@github.com:odoo/design-themes.git`
- Rich library integration: terminal output for `addons analyze`, `addons refactor`, and `odoo show` migrated to Rich renderer
- Commit-time auto-formatting for Python and XML files

### Changed

- `oops odoo show`: new summary panel (Versions / Community / Enterprise / Themes counts) and Themes column in the table
- `services/git`: `get_local_repo()` renamed to `require_repository()`, guards and caching added
- `AddonInfo` model refactored: pure model + `enrich_addon()` call-site pattern; `active` / `inactive` location values
- Exception termination patterns unified to canonical vocabulary across all commands
- `services/project` extracted as a dedicated service module with `require_project` guard
- KB scanner, store, and build command restructured
- Submodule and odoo subcommands restructured to canonical patterns

### Fixed

- `oops odoo download --no-enterprise`: community clone failure now correctly exits 1
- Documentation site CSS styling repaired

## [0.15.1] - 2026-05-13

### Fixed

- `oops readme update`: addons are now listed alphabetically in the generated table

## [0.15.0] - 2026-05-11

### Changed

- `oops requirements check` / `oops requirements update`: import names are now normalized to pip package names before comparison (e.g. `dateutil` → `python-dateutil`, `PIL` → `Pillow`)
- `oops requirements update`: duplicate entries are removed from the generated `requirements.txt`
- `oops requirements`: version constraints from multiple addons are merged intelligently — highest floor wins, lowest ceil wins, conflicting `==` pins are flagged for human arbitration; output is alphabetically sorted
- `oops requirements check`: no longer crashes when `requirements.txt` does not yet exist (treated as empty)

## [0.14.0] - 2026-05-11

### Added

- `oops misc build-kb` (experimental): build the global Odoo KB once per Odoo version, stored at `~/.cache/oops/kb/<version>.db`.
- `oops addons refactor` (experimental): apply canonical section headers and Google-style docstring skeletons to custom module files, with automatic project KB rebuild when stale.
- `oops addons analyze` (experimental): print a structured text or JSON summary of an Odoo module via the project KB.
- `oops addons refactor --refresh`: force a project KB rebuild before running, even if the KB looks fresh.
- `installed_modules.txt` repo convention (one module per line, optional `# generated_at:` header). Required when the project KB is missing or stale.
- Automatic project KB rebuild on `oops addons refactor` when the KB is stale (older than `installed_modules.txt` or older than the global KB).

### Documentation

- Reorganized documentation layout

## [0.13.0] - 2026-05-04

### Added

- `oops project init`: add default admin password

### Fixed

- Update `oops` submodule reference

## [0.12.3] - 2026-04-27

### Fixed

- `oops addons`: migration command is now only printed when the manifest is actually saved

## [0.12.2] - 2026-04-27

### Fixed

- `release-prep` skill: changelog section headers now correctly preserve the `v` prefix in version numbers

### Documentation

- Package version in the documentation index is now injected automatically via a MkDocs hook

## [0.12.1] - 2026-04-23

### Fixed

- `oops submodules add`: corrected staged file paths when adding a new submodule

## [0.12.0] - 2026-04-16

### Added

- `oops requirements check`: new `--no-fail` flag to exit 0 even when changes are detected

### Changed

- `oops project exclude`: renamed `--hook` to `--fail` for consistency

### Fixed

- `oops project init`: corrected Docker Compose volume mount path from `./config` to `./.config`

## [0.11.0] - 2026-04-16

### Added

- `oops misc create-workspace`, `oops project init`: new `--include-sources` flag to include the Odoo source directories as workspace folders (useful for navigation and go-to-definition)

### Changed

- `oops submodules add`: branch is now a required positional argument (before the URL); added `-y/--yes` to skip the confirmation prompt, automatic URL scheme normalisation from `submodules.force_scheme`, and pre-flight check for stale `.git/modules` directories
- `oops submodules add`: symlink creation extracted to a reusable `create_symlink` helper in `io/file.py`
- CLI documentation and entry points renamed from `oops-group-cmd` hyphenated format to `oops group cmd` subcommand format; shortcut binaries (`oops-check-manifest`, `oops-fix-manifest`, etc.) updated accordingly

### Fixed

- `oops odoo show`: removed the `--base-dir` option; the sources directory is now always resolved from `odoo.sources_dir` in config

## [0.10.0] - 2026-04-14

### Added

- `oops-req-check`: new pre-commit hook (`check-requirements`) to validate Python requirements
- Usage tracking: each command invocation is appended as a JSON event to `~/.local/share/oops/stats.jsonl`; events are flushed to a configured endpoint every 7 days (opt-in via `stats.enabled` in `.oops.yaml`)
- `oops-misc-usage`: display per-command invocation counters from the local stats file, sorted by most used, with oldest entry date

## [0.9.0] - 2026-04-14

### Added

- `oops-misc-create-workspace`: new `--without-download` flag to skip automatic Odoo source download when sources are missing

### Changed

- `oops-misc-create-workspace`: automatically invokes `oops-odoo-download` to fetch missing Odoo sources before generating the workspace file; use `--without-download` to opt out
- `oops-misc-create-workspace`: workspace Python analysis paths now reflect the project edition (community-only vs enterprise)
- `oops-misc-create-workspace`, `oops-odoo-download`, `oops-odoo-update`: removed `--base-dir` option; source directory is now always resolved from `odoo.sources_dir` via `get_odoo_sources_dirs`
- `oops-addons-download`: replaced GitHub API ZIP download with SSH `git clone` (depth=1, no token required)
- `oops-addons-download`: gitignore entries now managed with a `file_updater` tagged block (`# oops:addons:start` / `# oops:addons:end`), accumulating entries across runs

### Fixed

- `oops-addons-download`: `update_gitignore` silently corrupted `.gitignore` by writing a comma-joined string instead of line-by-line entries

## [0.8.0] - 2026-04-13

### Added

- `oops --version`: display the installed package version
- `oops-sub-remove`: remove a submodule via an indexed interactive menu
- `oops-misc-new-project`: create a new GitHub repository from a template, clone locally, and trigger the update workflow
- `oops-misc-edit-config`: open the global or local `.oops.yaml` in the default editor
- `oops-pro-exclude`: `--hook` flag raises an error when the exclusion list was updated, prompting pre-commit to re-run
- `oops-man-check`: accepts addon names, manifest file paths, or addon directories — unified CLI and pre-commit entry point; `--names` option and separate `oops-man-precommit` entry point removed

### Changed

- `oops-pro-check`: output now uses `print_warning` / `print_error` / `print_success` helpers instead of a table

### Fixed

- `oops-sub-check`: fixed false positive on PR submodule placement check

### Documentation

- Hooks page updated with remote repo config and corrected `pass_filenames` examples
- Command reference: fixed stale `--names` example for `oops-man-check` and added `--hook` example for `oops-pro-exclude`

## [0.7.0] - 2026-04-10

### Added

- `oops-pro-init`: scaffold a Docker Compose stack and `odoo.conf` for a new project; supports optional maildev and SFTP services (`--with-maildev`, `--with-sftp`), port override (`--port`), and dev-mode toggle (`--no-dev`)
- `oops-pro-sync`: `--branch`/`-b` and `--files`/`-F` CLI overrides to target a specific remote branch or a custom file list at runtime

### Changed

- `io/file.py`: `file_updater` now accepts and propagates a `dry_run` parameter; callers no longer need manual if/else branching
- `io/file.py`: extracted `get_excluded_addon_names` and `get_filtered_addon_names` helpers (with docstrings and unit tests) from `exclude.py`

### Fixed

- `oops-pro-exclude`: content formatting crashed when the addon list was non-iterable (e.g. a generator); added explicit list conversion
- `oops-pro-exclude`: overhauled installable filtering, per-line `addon/|` format, and ensured changes are always committed
- `oops-pro-show`: packages and requirements rows removed from the display (they duplicated data shown elsewhere)
- CLI commands: switched to the shared `@command` decorator for consistent repo resolution and error handling

## [0.6.2] - 2026-04-10

### Documentation

- Command pages: each group now shows its module docstring as an intro blurb (via mkdocstrings)
- Command entries sorted alphabetically within all command pages

## [0.6.1] - 2026-04-10

### Changed

- Package source tree moved to `src/` layout

### Fixed

- Coverage `omit` pattern for `oops/commands/*` no longer matched after the `src/` move — restored with a wildcard prefix
- `file_updater` docstring: `append_position` description was a run-on sentence; rewritten with clear per-value explanations

### Documentation

- `docs/commands/misc.md`: corrected module path for `oops-misc-create-workspace` and added missing `oops-misc-view-doc` entry

## [0.6.0] - 2026-04-09

### Added

- `oops-sub-init`: initialize and update all submodules recursively with configurable parallel jobs (`-j/--jobs`, default: 4)
- `oops-pro-exclude`: generate the pre-commit exclusion list for third-party addons
- `oops-req-check`: compare `requirements.txt` against addon manifest dependencies and exit non-zero on differences
- `oops-req-update`: update `requirements.txt` from addon manifest `external_dependencies`
- `oops-readme-update`: generate the addon table in README.md with version, maintainer avatars, and summary

### Fixed

- `oops-sub-fix`, `oops-sub-check`: URL scheme detection always triggered because `parse_repository_url` returns a canonical URL string, not the scheme — switched to `_parse_url`
- `oops-sub-fix`: removed dead deprecated-repo replacement code; added `--dry-run`; replaced `click.Abort()` with `UsageError`; added completion messages
- `oops-pro-exclude`: hardcoded `.pre-commit-config.yaml` path ignored the configured value
- `oops-readme-update`: `--no-commit` flag default was inverted, preventing commits in all cases

## [0.5.0] - 2026-04-08

### Added

- `oops-misc-view-doc`: open the oops documentation site in the default browser
- `oops-misc-create-workspace`: generate a VSCode workspace file for the current Odoo project
- CLI auto-discovers command groups at startup from the package structure
- CLI group descriptions sourced from `__init__.py` module docstrings
- `addons materialize`: redesigned to include all addons by default, with `--include`/`--exclude` filters

### Changed

- `parse_odoo_version` now returns an `ImageInfo` object
- `normalize_version` moved to `utils/helpers`

### Fixed

- `remove_and_add` now uses `repo.git.add()` to correctly stage directories

## [0.4.0] - 2026-04-07

### Added

- `oops-odoo-download`: clone Odoo Community and Enterprise source repositories via SSH into a shared team directory configured in `~/.oops.yaml`
- `oops-odoo-update`: update an existing checkout to the latest commit, or snapshot it at a given date (`--date YYYY-MM-DD`)
- `oops-odoo-show`: list all local Odoo source checkouts with their current commit hash and date, grouped by version
- `ManifestVersionBump` lint rule: enforces version bump on modified manifests; supports `strict` and `trunk` strategies (configurable via `manifest.version_bump_strategy`)
- `OdooConfig` section in `~/.oops.yaml`: `sources_dir`, `community_url`, `enterprise_url`

### Fixed

- Config `_apply()` now correctly converts `Optional[Path]` fields (previously failed when the default was `None`); also expands `~` in path values

### Documentation

- Added command reference page for the new `odoo` command group
- Added manifest configuration section, lint rules page, and pre-commit hooks guide

## [0.3.1] - 2026-04-07

### Fixed

- Eliminate spurious `UserWarning: Unknown config key ignored: 'version'` by adding `version` as an accepted field in the root `Config` dataclass

## [0.3.0] - 2026-04-06

### Added

- `manifest check` and `manifest fix` commands backed by configurable fixit lint rules: required keys, author/maintainers/summary validation (with autofix), version format enforced per `odoo_version` config (digit-typo autofix O→0/l→1), canonical key ordering
- `release create` and `release show` commands for semver release management
- `project sync` command: sparse-clones a remote repository and copies configured files into the local project tree
- Lazy Config singleton: configuration is loaded on first access; a clear error is raised immediately when no `.oops.yaml` is found instead of crashing later
- `sub check` now warns when submodules point to a PR branch (detected via `pull_request_dir` config)
- `find_addon_dirs()` helper in `io/file.py`; `pull_request_dir` field in `ProjectConfig`
- Shared CST helpers in `rules/_helpers.py` for reuse across future lint rule modules
- YAML config support for `~/.oops.yaml` and `.oops.yaml` with `version` key validation

### Changed

- All commands unified under a shared `OopsCommand` base class with consistent repo resolution and error handling
- Removed legacy `oops/git/` module; all git operations consolidated into `services/git.py`
- File I/O reorganized into `oops/io/` (`file.py`, `manifest.py`, `tools.py`)

## [0.2.0] - 2026-04-03

### Added

- `addons compare` command to compare addons between two sources
- `sub replace` command for in-place submodule replacement
- `sub fix` command for submodule repair

### Changed

- Migrated internals to GitPython library
- Reorganized module structure; decoupled git operations from commands

### Fixed

- Fixed `addons diff` command to correctly find modified addons
- Fixed logic errors and improved error handling across commands
- Fixed entry points and imports after module restructuring
- Fixed `sub add` error path handling
- Made addon migrate script executable

## [v0.1.0] - 2025-11-19

### Added

- First release version with initial features for addons, projects, and submodules.
