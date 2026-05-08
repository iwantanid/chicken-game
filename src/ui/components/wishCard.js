import { el } from "../render.js";

const ACTION_LABELS = {
  feed: "먹이",
  play: "놀기",
  wash: "씻기",
  sleep: "재우기"
};

export function renderWishCard(wish, options = {}) {
  const actionLabel = wish?.actionKey ? ACTION_LABELS[wish.actionKey] : "오늘";
  const isCompact = Boolean(options.compact);
  return el("aside", {
    className: [
      "wish-card",
      isCompact ? "wish-card--chip" : "",
      options.tone ? `wish-card--${options.tone}` : ""
    ].filter(Boolean).join(" "),
    "aria-label": "작은 부탁",
    dataset: {
      layout: isCompact ? "chip" : "panel",
      action: wish?.actionKey ?? "none"
    }
  }, isCompact
    ? [
        el("span", { className: "wish-card__label", text: "부탁" }),
        el("span", { className: "wish-card__text", text: wish?.text ?? "오늘은 무엇을 해볼까?" }),
        el("span", { className: "wish-card__action", text: actionLabel })
      ]
    : [
        el("span", { className: "wish-card__label", text: "작은 부탁" }),
        el("p", { text: wish?.text ?? "오늘은 무엇을 해볼까?" }),
        el("span", { className: "wish-card__action", text: actionLabel })
      ]
  );
}
