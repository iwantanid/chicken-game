import { SCREENS } from "../../config.js";
import { getMinigameById } from "../../data/minigames.js";
import { createMinigameSession } from "../../minigames/registry.js";
import {
  calculateMinigameGrade,
  getMinigameGradeLabel,
  getMinigameRewardPreview,
  handleMinigameResult
} from "../../systems/minigameRewardSystem.js";
import { renderMinigameHud, updateMinigameHud } from "../components/minigameHud.js";
import { el, screen } from "../render.js";

const DEFAULT_MINIGAME_ID = "bubbleWash";
const POINTER_CAPTURE_GAMES = new Set(["foodCatch", "bubbleWash", "blanketSet"]);

const MINIGAME_DECOR_ASSETS = {
  foodCatch: { statusEffect: "hungry_bubble", accentEffect: "hatch_crack_spark" },
  starFollow: { statusEffect: "happy_spark", accentEffect: "evolve_glow" },
  bubbleWash: { statusEffect: "clean_sparkle", accentEffect: "hatch_glow" },
  blanketSet: { statusEffect: "sleepy_zzz", accentEffect: "evolve_stars" },
  memoryCards: { statusEffect: "happy_spark", accentEffect: "new_dex_badge" },
  cloudJump: { statusEffect: "happy_spark", accentEffect: "hatch_glow" },
  seedCare: { statusEffect: "happy_spark", accentEffect: "evolve_glow" },
  clueFind: { statusEffect: "clean_sparkle", accentEffect: "new_dex_badge" }
};

export function renderMinigameScreen({ context, router, params }) {
  const run = context.getState().currentRun;
  if (!run) {
    return screen("미니게임", "진행 중인 돌봄 기록이 없어요.", [
      el("button", {
        className: "primary-button",
        type: "button",
        onclick: () => router.navigate(SCREENS.eggSelect),
        text: "처음 화면으로"
      })
    ]);
  }

  const minigame = getMinigameById(params?.minigameId) ?? getMinigameById(DEFAULT_MINIGAME_ID);
  const durationMs = Math.max(10, minigame.durationSec) * 1000;
  const session = createMinigameSession(minigame.id, { minigame, run, durationMs });

  if (!session) {
    return screen("미니게임", "아직 준비 중인 놀이예요.", [
      el("button", {
        className: "primary-button",
        type: "button",
        onclick: () => router.navigate(SCREENS.care),
        text: "돌보기로 돌아가기"
      })
    ]);
  }

  const assets = getMinigameAssets(context.assets, minigame.id);
  let rafId = 0;
  let startedAt = 0;
  let previousFrameAt = 0;
  let finished = false;
  let rewardCommitted = false;
  let setupDone = false;

  const initialProgress = readProgress(session);
  const hud = renderMinigameHud({
    name: minigame.name,
    score: initialProgress.score,
    maxScore: initialProgress.maxScore,
    remainingMs: durationMs,
    iconAsset: assets.icon
  });
  const status = renderStatus(minigame, assets);
  const tutorial = renderTutorial(minigame, assets);
  const stage = el("div", {
    className: `minigame-stage minigame-stage--${minigame.id}`,
    role: "application",
    "aria-label": minigame.name,
    tabindex: "0",
    dataset: { minigameId: minigame.id }
  });
  const stageDecor = renderStageDecor(minigame, assets);
  const stageShell = el("div", { className: "minigame-stage-shell" }, [stage, stageDecor]);
  const quitButton = el("button", {
    className: "secondary-button",
    type: "button",
    onclick: () => abortToCare(),
    text: "그만하기"
  });
  const shell = el("div", { className: "minigame-shell panel" }, [
    hud,
    status,
    tutorial,
    stageShell,
    el("div", { className: "minigame-actions" }, [quitButton])
  ]);
  const view = screen(minigame.name, minigame.instruction, [shell]);

  const handlePointer = (event) => {
    if (finished || !isPlayablePointerTarget(event, stage)) return;
    event.preventDefault();

    if (POINTER_CAPTURE_GAMES.has(minigame.id) && event.type === "pointerdown") {
      trySetPointerCapture(stage, event.pointerId);
    }
    if (POINTER_CAPTURE_GAMES.has(minigame.id) && (event.type === "pointerup" || event.type === "pointercancel")) {
      tryReleasePointerCapture(stage, event.pointerId);
    }

    session.handleInput(toSessionInput(stage, event));
    updateHud();
  };

  for (const eventName of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
    stage.addEventListener(eventName, handlePointer);
  }

  rafId = requestAnimationFrame((time) => {
    if (!view.isConnected || finished) return;
    try {
      session.setup(stage);
      setupDone = true;
      updateHud(durationMs);
    } catch (error) {
      console.error(error);
      abortToCare();
      return;
    }

    startedAt = time;
    previousFrameAt = time;
    rafId = requestAnimationFrame(tick);
  });

  return view;

  function tick(time) {
    if (finished) return;
    if (!view.isConnected) {
      cleanup();
      return;
    }

    const deltaMs = Math.max(0, time - previousFrameAt);
    previousFrameAt = time;

    try {
      session.update(deltaMs);
    } catch (error) {
      console.error(error);
      abortToCare();
      return;
    }

    const remainingMs = Math.max(0, durationMs - (time - startedAt));
    updateHud(remainingMs);
    const progress = readProgress(session);
    if (remainingMs <= 0 || progress.done) {
      finishWithReward();
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  function updateHud(remainingMs = startedAt > 0 ? Math.max(0, durationMs - (performance.now() - startedAt)) : durationMs) {
    const progress = readProgress(session);
    const grade = calculateMinigameGrade(progress.score, progress.maxScore, minigame.id);
    updateMinigameHud(hud, {
      score: progress.score,
      maxScore: progress.maxScore,
      grade,
      remainingMs
    });
  }

  function finishWithReward() {
    if (finished) return;
    finished = true;
    cleanup();

    const result = safeFinish(session);
    const grade = calculateMinigameGrade(result.score, result.maxScore, minigame.id);
    const reward = getMinigameRewardPreview(minigame.id, grade);

    if (!rewardCommitted) {
      rewardCommitted = true;
      context.updateState((state) => ({
        ...state,
        currentRun: state.currentRun ? handleMinigameResult(state.currentRun, minigame.id, grade) : null
      }));
    }

    updateMinigameHud(hud, {
      score: result.score,
      maxScore: result.maxScore,
      grade,
      remainingMs: 0
    });

    const statusText = status.querySelector(".minigame-status__text");
    if (statusText) {
      statusText.textContent = `${getGradePraise(grade)} 결과를 확인해 봐!`;
    }

    stageShell.append(renderResultDialog({
      minigame,
      grade,
      reward,
      result,
      assets,
      onConfirm: () => router.navigate(SCREENS.care),
      onRetry: () => router.navigate(SCREENS.minigame, { minigameId: minigame.id })
    }));
  }

  function abortToCare() {
    if (finished) return;
    finished = true;
    cleanup();
    router.navigate(SCREENS.care);
  }

  function cleanup() {
    cancelAnimationFrame(rafId);
    for (const eventName of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
      stage.removeEventListener(eventName, handlePointer);
    }
    if (setupDone) {
      session.destroy();
      setupDone = false;
    }
  }
}

function renderStatus(minigame, assets) {
  return el("div", {
    className: "minigame-status",
    "aria-label": "진행 안내",
    dataset: {
      minigameId: minigame.id,
      assetStatus: assets.statusEffect?.status ?? "missing"
    }
  }, [
    renderAssetBadge(assets.statusEffect ?? assets.icon, "minigame-status__sparkle", "안내"),
    el("span", {
      className: "minigame-status__text",
      text: minigame.instruction
    }),
    el("span", { className: "minigame-status__arrow", "aria-hidden": "true", text: "→" })
  ]);
}

function renderTutorial(minigame, assets) {
  const tutorialAsset = assets.tutorial ?? assets.icon;
  return el("div", {
    className: "minigame-tutorial",
    "aria-label": "조작 안내",
    dataset: { minigameId: minigame.id }
  }, [
    renderAssetBadge(tutorialAsset, "tutorial-icon tutorial-icon--minigame", "힌트"),
    el("div", { className: "minigame-tutorial__copy" }, [
      el("strong", { text: "조작 방법" }),
      el("p", { text: minigame.visualHint ?? minigame.instruction })
    ]),
    renderAssetBadge(assets.icon ?? assets.statusEffect, "minigame-guide__sparkle", "놀이"),
    el("span", { className: "minigame-guide__arrow", "aria-hidden": "true", text: "→" })
  ]);
}

function renderStageDecor(minigame, assets) {
  return el("div", {
    className: "minigame-stage__decor-panel",
    "aria-hidden": "true",
    dataset: { minigameId: minigame.id }
  }, [
    renderAssetBadge(assets.icon, "minigame-stage__badge", "놀이"),
    renderAssetBadge(assets.tutorial, "minigame-stage__badge minigame-stage__badge--tutorial", "힌트"),
    renderAssetBadge(assets.statusEffect ?? assets.icon, "minigame-stage__badge minigame-stage__badge--status", "상태"),
    renderAssetBadge(assets.accentEffect ?? assets.result, "minigame-stage__badge minigame-stage__badge--accent", "반짝"),
    el("span", {
      className: "minigame-stage__caption",
      text: minigame.visualHint ?? minigame.instruction
    })
  ]);
}

function renderResultDialog({ minigame, grade, reward, result, assets, onConfirm, onRetry }) {
  return el("div", {
    className: "minigame-result-dialog",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${minigame.name} 결과`
  }, [
    el("div", { className: "minigame-result-dialog__scrim" }),
    el("div", { className: "minigame-result-card", dataset: { grade, minigameId: minigame.id } }, [
      renderResultEffectLayer(assets.result),
      renderAssetBadge(assets.icon, "minigame-result-card__badge", "완료"),
      el("div", { className: "result-sparkles", "aria-hidden": "true" }, [
        el("span", { className: "result-sparkle result-sparkle--one", text: "반짝" }),
        el("span", { className: "result-sparkle result-sparkle--two", text: "톡톡" }),
        el("span", { className: "result-sparkle result-sparkle--three", text: "뿅" })
      ]),
      el("strong", { text: getGradePraise(grade) }),
      el("p", { text: `${result.score}/${result.maxScore} 만큼 해냈어.` }),
      el("p", { className: "result-reward-line", text: `${reward.statLabel} 보너스를 받았어.` }),
      el("div", { className: "minigame-result-card__actions" }, [
        el("button", { className: "secondary-button", type: "button", onclick: onRetry, text: "재도전" }),
        el("button", { className: "primary-button", type: "button", onclick: onConfirm, text: "확인" })
      ])
    ])
  ]);
}

function renderResultEffectLayer(effectAsset) {
  return el("span", {
    className: "minigame-result-card__effect",
    "aria-hidden": "true",
    dataset: {
      assetStatus: effectAsset?.status ?? "missing"
    }
  }, effectAsset?.src && !effectAsset.placeholder ? [
    el("img", {
      src: effectAsset.src,
      alt: "",
      loading: "lazy",
      draggable: "false"
    })
  ] : []);
}

function renderAssetBadge(asset, className, fallbackText) {
  const wrapper = el("span", {
    className,
    "aria-hidden": "true",
    dataset: {
      assetStatus: asset?.status ?? "missing"
    }
  });

  if (!asset?.placeholder && asset?.src) {
    const image = el("img", {
      src: asset.src,
      alt: "",
      loading: "lazy",
      draggable: "false"
    });
    image.addEventListener("error", () => {
      wrapper.classList.add("is-fallback");
      image.remove();
      if (!wrapper.textContent) wrapper.textContent = fallbackText;
    }, { once: true });
    wrapper.append(image);
  } else {
    wrapper.textContent = fallbackText;
  }

  return wrapper;
}

function getMinigameAssets(assets, minigameId) {
  const tutorialId = getTutorialAssetId(minigameId);
  const decor = MINIGAME_DECOR_ASSETS[minigameId] ?? {};
  return {
    icon: assets?.describeMinigameIcon?.(minigameId) ?? null,
    tutorial: assets?.describeTutorialAsset?.(tutorialId) ?? null,
    result: assets?.describeEffectAsset?.("evolve_stars") ?? null,
    statusEffect: assets?.describeStatusEffect?.(decor.statusEffect ?? "happy_spark") ?? null,
    accentEffect: assets?.describeEffectAsset?.(decor.accentEffect ?? "evolve_glow") ?? null
  };
}

function getTutorialAssetId(minigameId) {
  return POINTER_CAPTURE_GAMES.has(minigameId) ? "pointer_drag" : "pointer_tap";
}

function getGradePraise(grade) {
  const labels = {
    S: "완벽해!",
    A: "아주 좋아!",
    B: "괜찮아!",
    C: "함께해서 좋아!"
  };
  return labels[grade] ?? getMinigameGradeLabel(grade);
}

function readProgress(session) {
  if (typeof session.getProgress === "function") {
    return normalizeResult(session.getProgress());
  }
  return { score: 0, maxScore: 1, done: false };
}

function safeFinish(session) {
  try {
    return normalizeResult(session.finish());
  } catch (error) {
    console.error(error);
    return { score: 0, maxScore: 1, done: false };
  }
}

function normalizeResult(result = {}) {
  const maxScore = Math.max(1, Number(result.maxScore ?? 1));
  const score = Math.max(0, Math.min(maxScore, Number(result.score ?? 0)));
  return { score, maxScore, done: Boolean(result.done) };
}

function toSessionInput(stage, event) {
  const rect = stage.getBoundingClientRect();
  return {
    type: event.type,
    pointerId: event.pointerId,
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    width: rect.width,
    height: rect.height,
    target: event.target,
    originalEvent: event
  };
}

function isPlayablePointerTarget(event, stage) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return false;
  if (target.closest(".minigame-result-dialog")) return false;
  return Boolean(target.closest("[data-playfield='true']")) || target === stage;
}

function trySetPointerCapture(stage, pointerId) {
  try {
    if (stage.setPointerCapture) stage.setPointerCapture(pointerId);
  } catch {
    // Pointer capture is best effort.
  }
}

function tryReleasePointerCapture(stage, pointerId) {
  try {
    if (stage.releasePointerCapture && stage.hasPointerCapture?.(pointerId)) {
      stage.releasePointerCapture(pointerId);
    }
  } catch {
    // Pointer capture is best effort.
  }
}
