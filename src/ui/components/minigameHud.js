import { el } from "../render.js";

export function renderMinigameHud({
  name,
  grade = null,
  score = 0,
  maxScore = 1,
  remainingMs = 0,
  iconAsset = null
}) {
  return el("div", {
    className: "minigame-hud",
    dataset: {
      score: String(score),
      maxScore: String(maxScore),
      grade: grade ?? ""
    }
  }, [
    renderHudIcon(iconAsset, name),
    el("div", { className: "minigame-hud__copy" }, [
      el("strong", { className: "minigame-hud__title", text: name }),
      el("div", { className: "minigame-hud__chips" }, [
        el("span", { className: "minigame-hud__chip minigame-hud__time", text: formatTime(remainingMs) }),
        el("span", { className: "minigame-hud__chip minigame-hud__score", text: formatScore(score, maxScore) }),
        el("span", { className: "minigame-hud__chip minigame-hud__grade", text: formatGrade(grade) })
      ])
    ])
  ]);
}

export function updateMinigameHud(hud, { score, maxScore, grade, remainingMs }) {
  const timeNode = hud.querySelector(".minigame-hud__time");
  const scoreNode = hud.querySelector(".minigame-hud__score");
  const gradeNode = hud.querySelector(".minigame-hud__grade");

  if (timeNode && remainingMs != null) timeNode.textContent = formatTime(remainingMs);
  if (scoreNode && score != null) scoreNode.textContent = formatScore(score, maxScore ?? Number(hud.dataset.maxScore ?? 1));
  if (gradeNode) gradeNode.textContent = formatGrade(grade);

  if (score != null) hud.dataset.score = String(score);
  if (maxScore != null) hud.dataset.maxScore = String(maxScore);
  if (grade) hud.dataset.grade = grade;
}

function renderHudIcon(iconAsset, name) {
  const icon = el("span", {
    className: "minigame-hud__icon",
    "aria-hidden": "true",
    dataset: {
      assetStatus: iconAsset?.status ?? "missing"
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
      if (!icon.textContent) icon.textContent = fallbackGlyph(name);
    }, { once: true });
    icon.append(image);
  } else {
    icon.textContent = fallbackGlyph(name);
  }

  return icon;
}

function fallbackGlyph(name) {
  const initial = String(name ?? "").trim().charAt(0);
  return initial || "놀이";
}

function formatTime(ms) {
  return `남은 시간 ${Math.ceil(Math.max(0, ms) / 1000)}초`;
}

function formatScore(score, maxScore) {
  return `점수 ${Math.max(0, Math.round(score))}/${Math.max(1, Math.round(maxScore))}`;
}

function formatGrade(grade) {
  const labels = {
    S: "최고",
    A: "아주 좋아",
    B: "괜찮아",
    C: "함께했어"
  };
  return labels[grade] ?? "놀이 중";
}
