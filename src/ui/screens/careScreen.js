import { ACTION_RULES } from "../../data/rules.js";
import { MINIGAMES, getRecommendedMinigame } from "../../data/minigames.js";
import { SCREENS } from "../../config.js";
import { performAction } from "../../systems/actionSystem.js";
import { canEvolve } from "../../systems/evolutionSystem.js";
import { canHatch } from "../../systems/hatchSystem.js";
import { renderActionButton } from "../components/actionButton.js";
import { renderCharacterView } from "../components/characterView.js";
import { renderStatList } from "../components/statBar.js";
import { renderWishCard } from "../components/wishCard.js";
import { el, screen } from "../render.js";

export function renderCareScreen({ context, router }) {
  const state = context.getState();
  const run = state.currentRun;
  if (!run) {
    return screen("진행 중인 돌봄이 없어", "", [
      el("button", {
        className: "primary-button",
        type: "button",
        onclick: () => router.navigate(SCREENS.eggSelect),
        text: "알 고르기"
      })
    ]);
  }

  const entity = run.stage === "egg"
    ? context.content.getEggById(run.eggId)
    : context.content.getChildById(run.creatureId);
  const recommended = getRecommendedMinigame(run) ?? MINIGAMES[0];
  const orderedMinigames = [
    recommended,
    ...MINIGAMES.filter((minigame) => minigame.id !== recommended.id)
  ];
  const background = context.assets.describeStorybookBackground?.(run.fun.mood)
    ?? context.assets.describeBackground?.("room_day", run.fun.mood);
  const stageOverlayId = selectStageOverlayId(entity?.theme, run.fun.mood);
  const stageOverlay = stageOverlayId
    ? context.assets.describeBackgroundOverlay?.(stageOverlayId)
    : null;
  const guideSparkle = context.assets.describeTutorialAsset?.("guide_sparkle");
  const guideArrow = context.assets.describeTutorialAsset?.("guide_arrow");
  const statusEffects = buildStatusEffectDescriptors(context.assets, run);
  const now = Date.now();
  const statKeys = run.stage === "child"
    ? ["hunger", "happiness", "cleanliness", "energy", "growth"]
    : ["hunger", "happiness", "cleanliness", "energy"];
  const guidedAction = getGuidedAction(run);
  const isReady = canHatch(run, now) || canEvolve(run, now);
  const readyText = canHatch(run, now)
    ? "부화할 준비가 됐어"
    : canEvolve(run, now)
      ? "진화할 준비가 됐어"
      : `${run.history.totalActionCount}번 돌봤어`;
  const nextCooldownMs = Object.values(run.cooldowns)
    .map((cooldownUntil) => cooldownUntil - now)
    .filter((remainingMs) => remainingMs > 0)
    .sort((a, b) => a - b)[0];

  if (nextCooldownMs) {
    window.setTimeout(() => {
      if (router.getCurrent().screen === SCREENS.care) router.refresh();
    }, nextCooldownMs + 80);
  }

  function handleAction(actionKey) {
    const currentRun = context.getState().currentRun;
    if (!currentRun) return;

    const result = performAction(currentRun, actionKey);
    context.updateState((nextState) => ({
      ...nextState,
      currentRun: result.ok
        ? result.run
        : {
          ...currentRun,
          fun: {
            ...currentRun.fun,
            lastFeedback: result.message
          }
        }
    }));
    router.navigate(result.nextScreen);
  }

  return screen(entity?.name ?? "작은 친구", `${stageLabel(run.stage)} · ${moodLabel(run.fun.mood)}`, [
    el("section", {
      className: "care-stage",
      "aria-label": "캐릭터",
      style: buildStageStyle(background, stageOverlay),
      dataset: {
        assetStatus: background?.status ?? "missing",
        overlayStatus: stageOverlay?.status ?? "missing",
        theme: entity?.theme ?? "default",
        mood: run.fun.mood,
        ready: isReady ? "true" : "false",
        layout: "hud"
      }
    }, [
      el("div", { className: "stage-sky", "aria-hidden": "true" }),
      el("span", { className: "stage-decor stage-decor--one", "aria-hidden": "true" }),
      el("span", { className: "stage-decor stage-decor--two", "aria-hidden": "true" }),
      el("span", { className: "stage-decor stage-decor--three", "aria-hidden": "true" }),
      el("div", { className: "care-stage__hud", "aria-label": "돌봄 HUD" }, [
        el("div", {
          className: "care-stage__bubble",
          role: "status",
          "aria-live": "polite",
          dataset: {
            kind: "feedback"
          },
          text: run.fun.lastFeedback || "짧게 반응을 기다리는 중"
        }),
        el("div", { className: "care-stage__status-strip", "aria-label": "상태 요약" }, [
          el("span", { className: "care-pill", text: readyText }),
          el("span", { className: "care-pill care-pill--soft", text: run.stage === "child" ? `성장 ${run.stats.growth}` : "알 돌보기" }),
          el("span", { className: "care-pill care-pill--soft", text: `${stageLabel(run.stage)} · ${moodLabel(run.fun.mood)}` })
        ]),
        el("div", { className: "care-stage__detail-strip" }, [
          renderWishCard(run.fun.currentWish, { compact: true, tone: "overlay" }),
          el("section", {
            className: "tutorial-card tutorial-card--compact care-stage__tutorial",
            "aria-label": "다음 돌봄 안내",
            dataset: { layout: "chip" }
          }, [
            renderTutorialAsset(guideSparkle, "tutorial-card__guide", "guide_sparkle"),
            el("strong", { text: "다음 한 걸음" }),
            el("span", { className: "tutorial-card__copy", text: guideText(run, recommended) })
          ]),
          renderStatList(run.stats, { keys: statKeys, compact: true, layout: "strip" })
        ])
      ]),
      renderCharacterView({
        entity,
        asset: context.assets.describeImage?.(entity, run.stage),
        spriteAsset: context.assets.describeSpriteSheet?.(run.stage, entity?.id, motionFor(run.fun.mood)),
        alt: `${entity?.name ?? "작은 친구"} 모습`,
        mood: run.fun.mood,
        frameClassName: run.history.lastActionKey ? `has-action-${run.history.lastActionKey}` : "",
        effectAssets: statusEffects
      })
    ]),
    el("section", { className: "minigame-picker", "aria-label": "미니게임 선택", dataset: { layout: "rail" } }, [
      el("div", { className: "minigame-picker__header" }, [
        el("strong", { text: "다른 놀이도 있어" }),
        el("span", { text: "옆으로 밀어 골라봐" })
      ]),
      el("div", { className: "minigame-chip-list minigame-chip-list--rail" }, orderedMinigames.map((minigame) =>
        renderMinigameChip(minigame, minigame.id === recommended.id, context, router)
      ))
    ]),
    el("nav", { className: "action-dock", "aria-label": "돌봄 행동", dataset: { layout: "dock" } }, [
      el("div", { className: "action-grid action-grid--compact" }, Object.keys(ACTION_RULES).map((actionKey) =>
        renderActionButton(actionKey, () => handleAction(actionKey), {
          remainingMs: (run.cooldowns[actionKey] ?? 0) - now,
          iconAsset: context.assets.describeIconImage?.(actionKey),
          isGuided: guidedAction === actionKey,
          compact: true
        })
      ))
    ])
  ], {
    className: "screen--care",
    actions: [
      el("nav", {
        className: "care-top-nav",
        "aria-label": "화면 이동",
        style: "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:100%;"
      }, [
        el("button", {
          className: "ghost-button",
          type: "button",
          onclick: () => router.navigate(SCREENS.eggSelect),
          text: "처음"
        }),
        el("button", {
          className: "ghost-button",
          type: "button",
          onclick: () => router.navigate(SCREENS.collection),
          text: "도감"
        })
      ])
    ]
  });
}

function renderMinigameChip(minigame, isRecommended, context, router) {
  const icon = context.assets.describeMinigameIcon?.(minigame.id);
  return el("button", {
    className: `minigame-chip${isRecommended ? " is-recommended" : ""} minigame-chip--rail`,
    type: "button",
    onclick: () => router.navigate(SCREENS.minigame, { minigameId: minigame.id }),
    "aria-label": `${minigame.name}${isRecommended ? ", 추천 놀이" : ""}`,
    dataset: {
      trait: minigame.trait,
      layout: "icon"
    }
  }, [
    renderMinigameIcon(icon, minigame.id),
    el("span", { className: "minigame-chip__copy" }, [
      el("strong", { text: minigame.name }),
      el("small", { text: isRecommended ? "추천" : actionLabel(minigame.sourceAction) })
    ])
  ]);
}

function renderMinigameIcon(icon, minigameId) {
  const wrapper = el("span", {
    className: "minigame-chip__icon",
    "aria-hidden": "true",
    dataset: {
      minigameId,
      assetStatus: icon?.status ?? "missing"
    }
  });

  if (!icon?.placeholder && icon?.src) {
    const image = el("img", { src: icon.src, alt: "", loading: "lazy", draggable: "false" });
    image.addEventListener("error", () => {
      wrapper.classList.add("is-fallback");
      image.remove();
    }, { once: true });
    wrapper.append(image);
  }

  return wrapper;
}

function renderTutorialAsset(descriptor, className, tutorialAssetId) {
  if (!descriptor) return null;

  const wrapper = el("span", {
    className: `tutorial-asset ${className}`.trim(),
    "aria-hidden": "true",
    dataset: {
      tutorialAssetId: tutorialAssetId ?? descriptor.id ?? "",
      assetStatus: descriptor.status ?? "missing"
    }
  });

  if (!descriptor.placeholder && descriptor.src) {
    const image = el("img", {
      src: descriptor.src,
      alt: "",
      loading: "lazy",
      draggable: "false"
    });
    image.addEventListener("error", () => {
      wrapper.classList.add("is-fallback");
      image.remove();
    }, { once: true });
    wrapper.append(image);
  } else {
    wrapper.append(el("span", { className: "tutorial-asset__fallback", "aria-hidden": "true" }));
  }

  return wrapper;
}

function buildStageStyle(background, overlay) {
  const styles = [];
  if (background?.src) styles.push(`--stage-bg-image: url("${background.src}");`);
  if (overlay?.src) styles.push(`--stage-overlay-image: url("${overlay.src}");`);
  return styles.length ? styles.join(" ") : null;
}

function selectStageOverlayId(theme, mood) {
  const byTheme = {
    leaf: "leaf_overlay",
    drop: "water_overlay",
    spark: "spark_overlay"
  };
  const byMood = {
    happy: "spark_overlay",
    sleepy: "sleep_overlay",
    messy: "rain_overlay"
  };
  return byMood[mood] ?? byTheme[theme] ?? null;
}

function buildStatusEffectDescriptors(assets, run) {
  const effectSlots = [
    { id: "hungry_bubble", active: run.stats.hunger < 40, placement: "top-start" },
    { id: "happy_spark", active: run.stats.happiness >= 70 || run.fun.mood === "happy", placement: "top-end" },
    { id: "clean_sparkle", active: run.stats.cleanliness >= 70, placement: "bottom-start" },
    { id: "sleepy_zzz", active: run.stats.energy < 40 || run.fun.mood === "sleepy", placement: "bottom-end" },
    { id: "messy_dust", active: run.stats.cleanliness < 40 || run.fun.mood === "messy", placement: "center-end" }
  ];

  return effectSlots
    .filter((slot) => slot.active)
    .map((slot) => ({
      ...slot,
      descriptor: assets.describeStatusEffect?.(slot.id)
    }))
    .filter((slot) => slot.descriptor);
}

function stageLabel(stage) {
  return stage === "egg" ? "알" : "어린 생명체";
}

function motionFor(mood) {
  const motions = {
    happy: "happy",
    hungry: "sad",
    sleepy: "sleep",
    messy: "sad",
    lonely: "sad",
    normal: "idle"
  };
  return motions[mood] ?? "idle";
}

function actionLabel(actionKey) {
  const labels = {
    feed: "먹이 놀이",
    play: "놀기 놀이",
    wash: "씻기 놀이",
    sleep: "재우기 놀이",
    explore: "찾기 놀이"
  };
  return labels[actionKey] ?? "다른 놀이";
}

function guideText(run, recommended) {
  if (canHatch(run, Date.now())) return "알이 흔들려. 결과를 보자.";
  if (canEvolve(run, Date.now())) return "충분히 자랐어. 모습을 보러 가자.";
  if (run.history.totalActionCount === 0) return "먼저 먹이를 줘봐. 아래 버튼이 반짝여.";
  const lowStats = [
    ["hunger", run.stats.hunger, "포만감이 낮아. 먹이를 줘봐."],
    ["happiness", run.stats.happiness, "기분이 낮아. 같이 놀아줘."],
    ["cleanliness", run.stats.cleanliness, "청결이 낮아. 씻겨주자."],
    ["energy", run.stats.energy, "기력이 낮아. 재워주자."]
  ];
  const low = lowStats.find(([, value]) => value < 40);
  if (low) return low[2];
  return `${recommended.name}도 해보고, 버튼을 골고루 눌러봐.`;
}

function getGuidedAction(run) {
  if (canHatch(run, Date.now()) || canEvolve(run, Date.now())) return null;
  if (run.history.totalActionCount === 0) return "feed";
  const lowStats = [
    ["feed", run.stats.hunger],
    ["play", run.stats.happiness],
    ["wash", run.stats.cleanliness],
    ["sleep", run.stats.energy]
  ];
  const low = lowStats.find(([, value]) => value < 40);
  return low?.[0] ?? run.fun.currentWish?.actionKey ?? null;
}

function moodLabel(mood) {
  const labels = {
    happy: "활짝 웃는 중",
    hungry: "배고픈 중",
    sleepy: "졸린 중",
    messy: "씻고 싶은 중",
    lonely: "심심한 중",
    normal: "차분한 중"
  };
  return labels[mood] ?? "차분한 중";
}
