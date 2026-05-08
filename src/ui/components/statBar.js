import { el } from "../render.js";

const LABELS = {
  hunger: "포만감",
  happiness: "기분",
  cleanliness: "청결",
  energy: "기력",
  affection: "애정",
  curiosity: "호기심",
  growth: "성장"
};

export function renderStatList(stats, options = {}) {
  const keys = options.keys ?? Object.keys(LABELS);
  const isCompact = Boolean(options.compact);
  const layout = options.layout ?? (isCompact ? "strip" : "panel");
  return el("div", {
    className: [
      "stat-list",
      isCompact ? "stat-list--compact" : "panel",
      isCompact ? "stat-list--strip" : ""
    ].filter(Boolean).join(" "),
    "aria-label": "현재 상태",
    dataset: {
      layout,
      compact: isCompact ? "true" : "false"
    }
  }, isCompact
    ? keys.map((key) => {
        const label = LABELS[key] ?? key;
        const value = Math.max(0, Math.min(100, Math.round(stats[key] ?? 0)));
        return el("div", { className: "stat-chip", dataset: { stat: key } }, [
          el("span", { className: "stat-chip__label", text: label }),
          el("span", {
            className: "stat-chip__value",
            text: `${value}`,
            "aria-label": `${label} ${value}점`
          }),
          el("div", {
            className: "stat-chip__track",
            role: "progressbar",
            "aria-label": `${label} ${value}점`,
            "aria-valuemin": "0",
            "aria-valuemax": "100",
            "aria-valuenow": String(value)
          }, [
            el("div", { className: "stat-chip__fill", style: `width:${value}%` })
          ])
        ]);
      })
    : keys.map((key) => {
        const label = LABELS[key] ?? key;
        const value = Math.max(0, Math.min(100, Math.round(stats[key] ?? 0)));
        return el("div", { className: "stat-row", dataset: { stat: key } }, [
          el("span", { className: "stat-label", text: label }),
          el("div", {
            className: "stat-track",
            role: "progressbar",
            "aria-label": `${label} ${value}점`,
            "aria-valuemin": "0",
            "aria-valuemax": "100",
            "aria-valuenow": String(value)
          }, [
            el("div", { className: "stat-fill", style: `width:${value}%` })
          ]),
          el("span", { className: "stat-value", text: `${value}` })
        ]);
      })
  );
}
