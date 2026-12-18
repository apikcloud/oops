// Shared project-summary building blocks: stat cards, classification donut,
// LoC-by-type bar chart and the filterable/sortable addons table.
//
// Used by `addons list` (viewList), `project serve` (viewServe index) and the
// `addons analyze` report (viewAnalyze). Each view maps its own payload onto
// `SummaryRow` and the aggregate dicts below; this module only renders.

import * as d3 from "d3";
import type { Loc } from "../types";
import { el, fmt, badge, numCell, tableWrap } from "../dom";

export const LOC_KEYS = ["python", "xml", "javascript", "docs"] as const;
export type LocKey = (typeof LOC_KEYS)[number];

/** One addon row of the summary table, normalised across payloads. */
export interface SummaryRow {
    name: string;
    /** Link target for the addon name; plain text when absent. */
    href?: string | null;
    summary?: string | null;
    classification: string;
    version?: string | null;
    submodule?: string | null;
    loadIndex?: number | null;
    loc: Partial<Loc>;
    locTotal: number;
    locPct?: number | null;
    /** Extra text matched by the search box (author, submodule, …). */
    searchText?: string;
}

/** Optional table columns (Addon, Type, LoC and Breakdown are always shown). */
export type SummaryColumn = "version" | "submodule" | "load" | "pct";

export interface StatGroup {
    label: string;
    /** [label, value, isTotal] */
    rows: Array<[string, number, boolean]>;
}

function readColor(varName: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
}

function classColors(): Record<string, string> {
    return {
        oca: readColor("--oca"),
        custom: readColor("--custom"),
        "third-party": readColor("--third-party"),
    };
}

function locColors(): Record<LocKey, string> {
    return {
        python: readColor("--loc-python"),
        xml: readColor("--loc-xml"),
        javascript: readColor("--loc-javascript"),
        docs: readColor("--loc-docs"),
    };
}

/** Sum of the four LoC buckets (ignores a possibly stale `total`). */
export function locSum(loc: Partial<Loc> | null | undefined): number {
    const l = loc ?? {};
    return (l.python ?? 0) + (l.xml ?? 0) + (l.javascript ?? 0) + (l.docs ?? 0);
}

/** Aggregate rows into the classification counts and per-type LoC totals. */
export function aggregate(rows: SummaryRow[]): {
    byClass: Record<string, number>;
    locTotals: Record<LocKey, number>;
    totalLoc: number;
} {
    const byClass: Record<string, number> = {};
    const locTotals: Record<LocKey, number> = { python: 0, xml: 0, javascript: 0, docs: 0 };
    let totalLoc = 0;
    for (const r of rows) {
        byClass[r.classification] = (byClass[r.classification] ?? 0) + 1;
        for (const k of LOC_KEYS) locTotals[k] += r.loc[k] ?? 0;
        totalLoc += r.loc.total ?? r.locTotal;
    }
    return { byClass, locTotals, totalLoc };
}

// ---------------------------------------------------------------------------
// Stat cards
// ---------------------------------------------------------------------------

export function statCards(groups: StatGroup[]): HTMLElement {
    const cards = el("div", { class: "stats-grid" });
    for (const g of groups) {
        const card = el("div", { class: "stat-card" }, el("div", { class: "stat-card-label" }, g.label));
        for (const [label, value, isTotal] of g.rows) {
            card.append(
                el("div", { class: `stat-row${isTotal ? " is-total" : ""}` }, [
                    el("span", { class: "label" }, label),
                    el("span", { class: "value" }, fmt(value)),
                ]),
            );
        }
        cards.append(card);
    }
    return cards;
}

// ---------------------------------------------------------------------------
// Charts (D3 renders after DOM insertion, so colors resolve from CSS vars)
// ---------------------------------------------------------------------------

type Datum = { key: string; value: number };

function drawDonut(container: HTMLElement, legend: HTMLElement, byClass: Record<string, number>, total: number) {
    const colors = classColors();
    const data: Datum[] = Object.entries(byClass)
        .filter(([, value]) => value > 0)
        .map(([key, value]) => ({ key, value }))
        .sort((a, b) => b.value - a.value);
    if (!data.length) return;

    const w = 220,
        h = 220,
        r = Math.min(w, h) / 2;
    const svg = d3
        .select(container)
        .append("svg")
        .attr("viewBox", `${-w / 2} ${-h / 2} ${w} ${h}`)
        .attr("width", w)
        .attr("height", h);
    const pie = d3
        .pie<Datum>()
        .value((d) => d.value)
        .sort(null);
    const arc = d3
        .arc<d3.PieArcDatum<Datum>>()
        .innerRadius(r * 0.55)
        .outerRadius(r - 5);
    svg.selectAll<SVGPathElement, d3.PieArcDatum<Datum>>("path")
        .data(pie(data))
        .join("path")
        .attr("d", arc)
        .attr("fill", (d) => colors[d.data.key] || "#999")
        .attr("stroke", "white")
        .attr("stroke-width", 2);
    svg.append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "-0.2em")
        .style("font-size", "1.4rem")
        .style("font-weight", "600")
        .style("font-family", "var(--mono)")
        .text(total);
    svg.append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "1.2em")
        .style("font-size", ".7rem")
        .style("fill", "var(--text-muted)")
        .style("text-transform", "uppercase")
        .style("letter-spacing", ".05em")
        .text("addons");
    for (const d of data) {
        const li = d3.select(legend).append("div").attr("class", "legend-item");
        li.append("span")
            .attr("class", "legend-swatch")
            .style("background", colors[d.key] || "#999");
        li.append("span").text(`${d.key} (${d.value})`);
    }
}

function drawLocBars(container: HTMLElement, legend: HTMLElement, locTotals: Record<LocKey, number>) {
    const colors = locColors();
    const data: Datum[] = Object.entries(locTotals)
        .filter(([, v]) => v > 0)
        .map(([key, value]) => ({ key, value }));
    if (!data.length) return;

    const w = 300,
        h = 220,
        m = { top: 10, right: 10, bottom: 28, left: 52 };
    const iW = w - m.left - m.right,
        iH = h - m.top - m.bottom;
    const svg = d3.select(container).append("svg").attr("viewBox", `0 0 ${w} ${h}`).attr("width", w).attr("height", h);
    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);
    const x = d3
        .scaleBand()
        .domain(data.map((d) => d.key))
        .range([0, iW])
        .padding(0.3);
    const y = d3
        .scaleLinear()
        .domain([0, d3.max(data, (d) => d.value) ?? 0])
        .nice()
        .range([iH, 0]);
    g.selectAll("rect")
        .data(data)
        .join("rect")
        .attr("x", (d) => x(d.key) ?? 0)
        .attr("y", (d) => y(d.value))
        .attr("width", x.bandwidth())
        .attr("height", (d) => iH - y(d.value))
        .attr("fill", (d) => colors[d.key as LocKey] || "#999")
        .attr("rx", 2);
    g.selectAll<SVGTextElement, Datum>("text.bar-label")
        .data(data)
        .join("text")
        .attr("class", "bar-label")
        .attr("x", (d) => (x(d.key) ?? 0) + x.bandwidth() / 2)
        .attr("y", (d) => y(d.value) - 4)
        .attr("text-anchor", "middle")
        .style("font-size", ".7rem")
        .style("font-family", "var(--mono)")
        .style("fill", "var(--text-muted)")
        .text((d) => fmt(d.value));
    g.append("g")
        .attr("transform", `translate(0,${iH})`)
        .call(d3.axisBottom(x).tickSize(0).tickPadding(8))
        .call((ax) => ax.select(".domain").remove())
        .selectAll("text")
        .style("font-size", ".75rem")
        .style("fill", "var(--text-muted)");
    g.append("g")
        .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format("~s")))
        .call((ax) => ax.select(".domain").remove())
        .selectAll("text")
        .style("font-size", ".7rem")
        .style("fill", "var(--text-muted)");
    for (const d of data) {
        const li = d3.select(legend).append("div").attr("class", "legend-item");
        li.append("span")
            .attr("class", "legend-swatch")
            .style("background", colors[d.key as LocKey] || "#999");
        li.append("span").text(`${d.key} (${fmt(d.value)})`);
    }
}

/** "By classification" donut + "Lines of code by type" bar chart row. */
export function summaryCharts(
    byClass: Record<string, number>,
    locTotals: Record<LocKey, number>,
    total: number,
): HTMLElement {
    const donutContainer = el("div", { class: "chart-container" });
    const donutLegend = el("div", { class: "legend" });
    const locContainer = el("div", { class: "chart-container" });
    const locLegend = el("div", { class: "legend" });
    const row = el("div", { class: "charts-row" }, [
        el("div", { class: "chart-card" }, [el("h3", {}, "By classification"), donutContainer, donutLegend]),
        el("div", { class: "chart-card" }, [el("h3", {}, "Lines of code by type"), locContainer, locLegend]),
    ]);
    setTimeout(() => {
        drawDonut(donutContainer, donutLegend, byClass, total);
        drawLocBars(locContainer, locLegend, locTotals);
    }, 0);
    return row;
}

// ---------------------------------------------------------------------------
// Addons table
// ---------------------------------------------------------------------------

type SortKey = "name" | "classification" | "version" | "submodule" | "loadIndex" | "locTotal" | "locPct";

const COLUMN_HEADERS: Record<SummaryColumn, { key: SortKey; label: string; cls: string }> = {
    version: { key: "version", label: "Version", cls: "sortable" },
    submodule: { key: "submodule", label: "Submodule", cls: "muted sortable" },
    load: { key: "loadIndex", label: "Load", cls: "num sortable" },
    pct: { key: "locPct", label: "%", cls: "num muted sortable" },
};

function sortValue(r: SummaryRow, key: SortKey): string | number {
    switch (key) {
        case "loadIndex":
            return r.loadIndex ?? Infinity;
        case "locTotal":
            return r.locTotal;
        case "locPct":
            return r.locPct ?? 0;
        default:
            return r[key] ?? "";
    }
}

function locBar(r: SummaryRow, colors: Record<LocKey, string>): HTMLElement {
    const bar = el("div", { class: "loc-bar" });
    for (const k of LOC_KEYS) {
        const v = r.loc[k] ?? 0;
        if (!r.locTotal || !v) continue;
        const seg = el("div", {
            class: "loc-bar-segment",
            title: `${k}: ${fmt(v)} (${((v / r.locTotal) * 100).toFixed(1)}%)`,
        });
        seg.style.width = `${(v / r.locTotal) * 100}%`;
        seg.style.background = colors[k] ?? "#999";
        bar.append(seg);
    }
    return bar;
}

/**
 * Search box + classification pills + sortable table. Columns between "Type"
 * and "LoC" follow the order of `columns` (except "pct", always last).
 */
export function addonsTable(rows: SummaryRow[], columns: SummaryColumn[], title = "All addons"): HTMLElement {
    const wrap = el("div", { class: "addons-summary" });
    const { byClass } = aggregate(rows);
    const state = { sortKey: "locTotal" as SortKey, sortDir: "desc" as "asc" | "desc", classification: "all", search: "" };

    wrap.append(el("h2", {}, title));

    const filtersEl = el("div", { class: "filters" });
    const searchInput = el("input", {
        type: "search",
        class: "search-input",
        placeholder: "Search addons…",
        autocomplete: "off",
    }) as HTMLInputElement;
    filtersEl.append(searchInput);

    const pillDefs = [
        { label: "All", cls: "all" },
        { label: "OCA", cls: "oca" },
        { label: "Custom", cls: "custom" },
        { label: "Third-party", cls: "third-party" },
    ];
    const pillBtns = pillDefs.map(({ label, cls }) => {
        const count = cls === "all" ? rows.length : (byClass[cls] ?? 0);
        const btn = el("button", { class: "filter-btn" + (cls === "all" ? " active" : ""), "data-cls": cls }, [
            label,
            el("span", { class: "filter-count" }, count),
        ]);
        btn.addEventListener("click", () => {
            pillBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            state.classification = cls;
            renderTable();
        });
        filtersEl.append(btn);
        return btn;
    });
    wrap.append(filtersEl);

    const middle = columns.filter((c) => c !== "pct");
    const showPct = columns.includes("pct");
    const th = (key: SortKey, label: string, cls: string) => el("th", { class: cls, "data-sort": key }, label);
    const thead = el("thead", {}, [
        el("tr", {}, [
            th("name", "Addon", "sortable"),
            th("classification", "Type", "sortable"),
            ...middle.map((c) => th(COLUMN_HEADERS[c].key, COLUMN_HEADERS[c].label, COLUMN_HEADERS[c].cls)),
            th("locTotal", "LoC", "num sortable"),
            el("th", {}, "Breakdown"),
            showPct ? th("locPct", "%", COLUMN_HEADERS.pct.cls) : null,
        ]),
    ]);
    for (const h of thead.querySelectorAll<HTMLElement>("th[data-sort]")) {
        h.addEventListener("click", () => {
            const key = h.dataset["sort"] as SortKey;
            state.sortDir = state.sortKey === key && state.sortDir === "desc" ? "asc" : "desc";
            state.sortKey = key;
            renderTable();
        });
    }

    const tbody = el("tbody", {});
    const emptyState = el("div", { class: "empty-state" }, "No addons match.");
    emptyState.style.display = "none";
    wrap.append(tableWrap(el("table", {}, [thead, tbody])));
    wrap.append(emptyState);

    function cell(r: SummaryRow, c: SummaryColumn): HTMLElement {
        switch (c) {
            case "version":
                return el("td", { class: "muted" }, r.version || "—");
            case "submodule":
                return el("td", { class: "muted" }, r.submodule || "—");
            case "load":
                return el("td", { class: "num muted" }, r.loadIndex != null ? "#" + r.loadIndex : "—");
            case "pct":
                return el("td", { class: "num muted" }, r.locPct != null ? `${r.locPct}%` : "—");
        }
    }

    function renderTable() {
        tbody.innerHTML = "";
        const query = state.search.toLowerCase();
        const filtered = rows.filter((r) => {
            if (state.classification !== "all" && r.classification !== state.classification) return false;
            if (!query) return true;
            return [r.name, r.summary, r.submodule, r.searchText].some((s) => (s ?? "").toLowerCase().includes(query));
        });

        const sorted = [...filtered].sort((a, b) => {
            const av = sortValue(a, state.sortKey);
            const bv = sortValue(b, state.sortKey);
            if (typeof av === "number" && typeof bv === "number") return state.sortDir === "asc" ? av - bv : bv - av;
            return state.sortDir === "asc"
                ? String(av).localeCompare(String(bv))
                : String(bv).localeCompare(String(av));
        });

        emptyState.style.display = sorted.length === 0 ? "" : "none";

        // Read colors each render (theme-safe)
        const colors = locColors();
        for (const r of sorted) {
            const nameCell = el("td", {}, [
                el("div", { class: "addon-name" }, r.href ? el("a", { href: r.href }, r.name) : r.name),
                r.summary ? el("div", { class: "addon-summary" }, r.summary) : null,
            ]);
            tbody.append(
                el("tr", {}, [
                    nameCell,
                    el("td", {}, badge(r.classification)),
                    ...middle.map((c) => cell(r, c)),
                    numCell(r.locTotal || null),
                    el("td", {}, locBar(r, colors)),
                    showPct ? cell(r, "pct") : null,
                ]),
            );
        }

        for (const h of thead.querySelectorAll<HTMLElement>("th[data-sort]")) {
            h.classList.remove("sorted-asc", "sorted-desc");
            if (h.dataset["sort"] === state.sortKey) h.classList.add(state.sortDir === "asc" ? "sorted-asc" : "sorted-desc");
        }
    }

    searchInput.addEventListener("input", () => {
        state.search = searchInput.value;
        renderTable();
    });
    renderTable();
    return wrap;
}
