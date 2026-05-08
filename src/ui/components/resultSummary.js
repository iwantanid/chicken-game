import { el } from "../render.js";

export function renderResultSummary(items, options = {}) {
  return el("dl", {
    className: `result-summary ${options.className ?? ""}`.trim(),
    "aria-label": options.label ?? "결과 요약"
  }, items.flatMap((item) => [
    el("dt", { text: item.label }),
    el("dd", { text: item.value })
  ]));
}
