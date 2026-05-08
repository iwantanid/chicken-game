import { ACTION_RULES } from "../../data/rules.js";
import { el } from "../render.js";

const ACTION_HINTS = {
  feed: "포만감",
  play: "기분",
  wash: "청결",
  sleep: "기력"
};

export function renderActionButton(actionKey, onClick, options = {}) {
  const rule = ACTION_RULES[actionKey];
  const remainingMs = Math.max(0, options.remainingMs ?? 0);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const isCooling = remainingMs > 0;
  const statusText = isCooling ? `${remainingSec}초 쉬는 중` : rule.feedback;
  const iconAsset = options.iconAsset;
  const isGuided = Boolean(options.isGuided);
  const isCompact = Boolean(options.compact);

  return el("button", {
    className: [
      "action-button",
      `action-button--${actionKey}`,
      isCompact ? "action-button--compact" : "",
      isCooling ? "is-cooling" : "",
      isGuided ? "is-guided" : ""
    ].filter(Boolean).join(" "),
    type: "button",
    onclick: onClick,
    "aria-disabled": isCooling ? "true" : null,
    "aria-label": `${rule.label}. ${isGuided ? "추천 행동. " : ""}${statusText}`,
    dataset: {
      actionKey,
      compact: isCompact ? "true" : "false",
      cooling: isCooling ? "true" : "false",
      guided: isGuided ? "true" : "false"
    }
  }, [
    renderActionIcon(actionKey, rule.label, iconAsset),
    el("span", { className: "action-button__copy" }, [
      el("strong", { text: rule.label }),
      el("span", { text: ACTION_HINTS[actionKey] ?? "돌봄" })
    ]),
    isGuided ? el("span", { className: "action-button__guide", text: "먼저!" }) : null,
    el("span", {
      className: `action-button__status${isCompact ? " action-button__status--compact" : ""}`,
      text: isCompact && !isCooling ? rule.label : statusText
    })
  ]);
}

function renderActionIcon(actionKey, label, iconAsset) {
  const icon = el("span", {
    className: "action-button__icon",
    "aria-hidden": "true",
    dataset: {
      assetStatus: iconAsset?.status ?? "css"
    }
  });

  if (!iconAsset?.placeholder && iconAsset?.src) {
    const image = el("img", {
      src: iconAsset.src,
      alt: "",
      loading: "lazy",
      draggable: "false"
    });
    image.addEventListener("error", () => {
      icon.classList.add("is-fallback");
      image.remove();
    }, { once: true });
    icon.append(image);
  } else {
    icon.dataset.fallbackLabel = label;
  }

  icon.classList.add(`action-button__icon--${actionKey}`);
  return icon;
}
