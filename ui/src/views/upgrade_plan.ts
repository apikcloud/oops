import type { Payload } from "../types";
import type { Source } from "../source";
import { el, fmt, tableWrap, originBadge, renderMetadataBar } from "../dom";

interface PlanModule {
  action: string | null;
  origin: { kind: string; repo: string | null } | null;
  review: boolean;
  level: string;
  group: string | null;
  task: string | null;
  rename: string | null;
  reason: string | null;
  priority: string | null;
  depends_on: string[];
  resolved_branch: string | null;
  resolved_tools: string[] | null;
}
interface PlanMetrics {
  total: number; pull: number; port: number; drop: number;
  new: number; review: number; critical: number; high: number;
}
interface PlanMigration {
  from: string | null; to: string | null;
  dest_branch: string; pull_branch: string;
}
interface PlanPayload {
  plan_path: string;
  migration: PlanMigration;
  metrics: PlanMetrics;
  is_first_run: boolean;
  modules: Record<string, PlanModule>;
  warnings?: string[];
  errors?: string[];
  metadata: Payload["metadata"];
}

type RichModule = PlanModule & { _name: string; _priorityKey: number; };

const PRIORITY_ORDER: Record<string, number> = { critical: 0, high: 1, normal: 2, anytime: 3 };

function actionBadge(action: string | null): HTMLElement {
  if (!action) return el("span", { class: "badge action-missing" }, "missing");
  return el("span", { class: `badge action-${action}` }, action);
}

export function viewUpgradePlan(root: HTMLElement, payload: Payload, _source: Source): void {
  const p = payload as unknown as PlanPayload;
  const metrics = p.metrics;
  const mig = p.migration ?? ({} as PlanMigration);

  const allModules: RichModule[] = Object.entries(p.modules).map(([name, m]) => ({
    ...m,
    _name: name,
    _priorityKey: PRIORITY_ORDER[m.priority ?? ""] ?? 9,
  }));

  // --- Metadata bar ---
  const metaBar = renderMetadataBar(p.metadata);
  if (metaBar) root.append(metaBar);

  // --- Page header ---
  root.append(el("div", { class: "page-header" }, [
    el("div", { class: "page-header-row" }, [
      el("h1", {}, "Upgrade plan"),
      el("div", { class: "upgrade-indicator" }, [
        el("span", { class: "upgrade-version from" }, mig.from ?? "?"),
        el("span", { class: "upgrade-arrow" }, "→"),
        el("span", { class: "upgrade-version to" }, mig.to ?? "?"),
      ]),
    ]),
    el("p", { class: "page-subtitle" },
      `${metrics.total} modules · destination ${mig.dest_branch ?? "—"} · pull branch ${mig.pull_branch ?? "—"}`),
  ]));

  // --- Errors / warnings ---
  if (p.errors?.length) {
    root.append(el("div", { class: "warnings" }, el("ul", {}, p.errors.map((e) => el("li", {}, e)))));
  }
  if (p.warnings?.length) {
    root.append(el("div", { class: "warnings" }, el("ul", {}, p.warnings.map((w) => el("li", {}, w)))));
  }

  // --- Metric cards ---
  const card = (label: string, rows: [string, number][]) => {
    const c = el("div", { class: "stat-card" }, el("div", { class: "stat-card-label" }, label));
    for (const [k, v] of rows) {
      c.append(el("div", { class: "stat-row" }, [
        el("span", { class: "label" }, k),
        el("span", { class: "value" }, fmt(v)),
      ]));
    }
    return c;
  };
  root.append(el("div", { class: "charts-row" }, [
    card("Actions", [["Pull", metrics.pull], ["Port", metrics.port], ["Drop", metrics.drop]]),
    card("Attention", [["Review", metrics.review], ["Critical", metrics.critical], ["High", metrics.high], ["New", metrics.new]]),
  ]));

  // --- Filters ---
  const state = { sortKey: "_priorityKey", sortDir: "asc" as "asc" | "desc", action: "all", search: "" };

  root.append(el("h2", {}, "Modules"));
  const filtersEl = el("div", { class: "filters" });
  const searchInput = el("input", {
    type: "search", class: "search-input",
    placeholder: "Search by name, branch, task or group…", autocomplete: "off",
  }) as HTMLInputElement;
  filtersEl.append(searchInput);

  const pillDefs: [string, string, number][] = [
    ["All", "all", metrics.total],
    ["Pull", "pull", metrics.pull],
    ["Port", "port", metrics.port],
    ["Drop", "drop", metrics.drop],
    ["Review", "review", metrics.review],
  ];
  const pillBtns = pillDefs.map(([label, key, count]) => {
    const btn = el("button", { class: "filter-btn" + (key === "all" ? " active" : "") },
      [label, el("span", { class: "filter-count" }, count)]);
    btn.addEventListener("click", () => {
      pillBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.action = key;
      renderTable();
    });
    filtersEl.append(btn);
    return btn;
  });
  root.append(filtersEl);

  // --- Sortable table ---
  const columns: [string, string, string][] = [
    ["_name", "Module", ""],
    ["action", "Action", ""],
    ["_priorityKey", "Priority", ""],
    ["resolved_branch", "Branch", "muted"],
    ["task", "Task", ""],
    ["group", "Group", "muted"],
    ["origin", "Origin", ""],
    ["tools", "Tools", "muted"],
    ["review", "Review", ""],
  ];
  const thead = el("thead", {}, el("tr", {},
    columns.map(([key, label, cls]) => el("th", { class: `${cls} sortable`.trim(), "data-sort": key }, label))));
  for (const th of thead.querySelectorAll<HTMLElement>("th[data-sort]")) {
    th.addEventListener("click", () => {
      const key = th.dataset.sort!;
      state.sortDir = state.sortKey === key && state.sortDir === "asc" ? "desc" : "asc";
      state.sortKey = key;
      renderTable();
    });
  }

  const tbody = el("tbody", {});
  const emptyState = el("div", { class: "empty-state" }, "No modules match.");
  emptyState.style.display = "none";
  root.append(tableWrap(el("table", {}, [thead, tbody])));
  root.append(emptyState);

  function sortVal(m: RichModule, key: string): string | number {
    switch (key) {
      case "_name": return m._name;
      case "_priorityKey": return m._priorityKey;
      case "origin": return m.origin?.kind ?? "";
      case "tools": return (m.resolved_tools ?? []).join(",");
      case "review": return m.review ? 0 : 1;
      default: return String((m as unknown as Record<string, unknown>)[key] ?? "");
    }
  }

  function renderTable() {
    tbody.innerHTML = "";
    const query = state.search.toLowerCase();
    const filtered = allModules.filter((m) => {
      if (state.action === "review" ? !m.review : state.action !== "all" && m.action !== state.action) return false;
      if (!query) return true;
      return [m._name, m.resolved_branch, m.task, m.group, m.rename]
        .some((v) => (v ?? "").toLowerCase().includes(query));
    });
    const sorted = [...filtered].sort((a, b) => {
      const av = sortVal(a, state.sortKey);
      const bv = sortVal(b, state.sortKey);
      const cmp = typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv));
      return (state.sortDir === "asc" ? cmp : -cmp) || a._name.localeCompare(b._name);
    });

    emptyState.style.display = sorted.length === 0 ? "" : "none";

    for (const m of sorted) {
      const name = el("div", { class: "addon-name" }, m._name);
      if (m.rename) name.append(el("span", { class: "muted" }, ` → ${m.rename}`));
      if (m.reason) name.setAttribute("title", m.reason);
      tbody.append(el("tr", {}, [
        el("td", {}, name),
        el("td", {}, actionBadge(m.action)),
        el("td", {}, m.priority ?? "—"),
        el("td", { class: "muted mono" }, m.resolved_branch ?? "—"),
        el("td", { class: "mono" }, m.task ?? "—"),
        el("td", { class: "muted" }, m.group ?? "—"),
        el("td", {}, m.origin ? originBadge(m.origin.kind) : "—"),
        el("td", { class: "muted mono" }, (m.resolved_tools ?? []).join(", ") || "—"),
        el("td", {}, m.review ? "✎" : ""),
      ]));
    }

    for (const th of thead.querySelectorAll<HTMLElement>("th[data-sort]")) {
      th.classList.remove("sorted-asc", "sorted-desc");
      if (th.dataset.sort === state.sortKey)
        th.classList.add(state.sortDir === "asc" ? "sorted-asc" : "sorted-desc");
    }
  }

  searchInput.addEventListener("input", () => { state.search = searchInput.value; renderTable(); });
  renderTable();
}
