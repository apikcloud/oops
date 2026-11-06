import type { Payload, ListPayload, ListSummary } from "../types";
import { el, fmt, renderMetadataBar } from "../dom";
import { statCards, summaryCharts, addonsTable, type StatGroup, type SummaryRow } from "../components/summary";

const EMPTY_SUMMARY: ListSummary = {
  total: 0,
  by_location: { active: 0, local: 0, inactive: 0 },
  by_classification: { custom: 0, oca: 0, "third-party": 0 },
  loc: { python: 0, xml: 0, javascript: 0, docs: 0, total: 0 },
};

// Same cards/labels as the human `addons list` panels.
function metricCards(summary: ListSummary): StatGroup[] {
  const { by_location: loc, by_classification: cls } = summary;
  return [
    { label: "Summary", rows: [
      ["Local", loc.local, false], ["Active", loc.active, false],
      ["Inactive", loc.inactive, false], ["Total", summary.total, true],
    ] },
    { label: "Classification", rows: [
      ["Custom", cls.custom, false], ["OCA", cls.oca, false], ["Third-party", cls["third-party"], false],
    ] },
    { label: "Lines of code", rows: [
      ["Python", summary.loc.python, false], ["XML", summary.loc.xml, false],
      ["JavaScript", summary.loc.javascript, false], ["Docs", summary.loc.docs, false],
      ["Total", summary.loc.total, true],
    ] },
  ];
}

export function viewList(root: HTMLElement, payload: Payload): void {
  const p = payload as unknown as ListPayload;
  const addons = p.data?.addons ?? [];
  const summary = p.data?.summary ?? EMPTY_SUMMARY;

  const rows: SummaryRow[] = addons.map((a) => ({
    name: a.technical_name,
    summary: a.summary,
    classification: a.classification || "unknown",
    version: a.version,
    submodule: a.submodule,
    loc: a.loc,
    locTotal: a.loc.total,
    locPct: a.loc.pct,
    searchText: a.author,
  }));

  // --- Metadata bar ---
  const metaBar = renderMetadataBar(p.metadata);
  if (metaBar) root.append(metaBar);

  // --- Page header ---
  root.append(el("div", { class: "page-header" }, [
    el("h1", {}, "Addons"),
    el("p", { class: "page-subtitle" }, `${addons.length} addons · ${fmt(summary.loc.total)} total LoC`),
  ]));

  // --- Errors / warnings ---
  for (const msgs of [p.errors, p.warnings]) {
    if (msgs?.length) {
      root.append(el("div", { class: "warnings" },
        el("ul", {}, msgs.map((w) => el("li", {}, w)))
      ));
    }
  }

  root.append(statCards(metricCards(summary)));
  root.append(summaryCharts(
    { ...summary.by_classification },
    {
      python: summary.loc.python, xml: summary.loc.xml,
      javascript: summary.loc.javascript, docs: summary.loc.docs,
    },
    addons.length,
  ));
  root.append(addonsTable(rows, ["version", "submodule", "pct"]));
}
