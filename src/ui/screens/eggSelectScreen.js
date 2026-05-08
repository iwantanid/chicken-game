import { createNewRun } from "../../systems/gameState.js";
import { ensureWish } from "../../systems/wishSystem.js";
import { registerEgg } from "../../systems/collectionSystem.js";
import { SCREENS } from "../../config.js";
import { renderCharacterView } from "../components/characterView.js";
import { el, screen } from "../render.js";

export function renderEggSelectScreen({ context, router }) {
  const eggs = context.content.getEggs();
  const state = context.getState();
  const adultTotal = context.content.getAdults().length;
  const adultCount = state.collection.discoveredAdults.length;

  return screen("알 선택", "첫 친구를 고르는 시간", [
    el("section", { className: "intro-panel", "aria-label": "오늘의 목표" }, [
      el("p", { text: "먹이고, 놀고, 씻기며 어떤 친구가 나올지 살펴보세요." }),
      el("span", { text: `도감 ${adultCount}/${adultTotal}` })
    ]),
    el("section", { className: "tutorial-card", "aria-label": "처음 하는 방법" }, [
      el("strong", { text: "처음이라면 이렇게 해보세요." }),
      el("ol", { className: "tutorial-steps" }, [
        renderTutorialStep("1", "알 선택하기", "마음에 드는 알을 눌러 시작해요."),
        renderTutorialStep("2", "돌보기", "먹이기, 놀기, 씻기, 재우기를 해보세요."),
        renderTutorialStep("3", "도감 채우기", "자라나는 모습과 기록을 모아보세요.")
      ])
    ]),
    el("div", {
      className: "egg-grid",
      dataset: {
        collectionTheme: "egg-select"
      }
    }, eggs.map((egg) =>
      el("button", {
        className: `egg-card egg-card--theme-${egg.theme}`,
        type: "button",
        "aria-label": `${egg.name} 선택하기`,
        dataset: {
          theme: egg.theme,
          eggId: egg.id
        },
        onclick: () => {
          const run = ensureWish(createNewRun(egg.id));
          context.updateState((currentState) => ({
            ...currentState,
            currentRun: run,
            collection: registerEgg(currentState.collection, egg.id)
          }));
          router.navigate(SCREENS.care);
        }
      }, [
        renderCharacterView({
          entity: egg,
          asset: context.assets.describeImage?.(egg, "egg"),
          alt: `${egg.name} 그림`,
          className: "egg-float",
          size: "small"
        }),
        el("span", { className: "egg-card__copy" }, [
          el("strong", { text: egg.name }),
          el("small", { text: themeCopy(egg.theme) })
        ]),
        el("span", { className: "egg-card__cta", text: "함께 시작" })
      ])
    )),
    el("button", {
      className: "secondary-button full-button",
      type: "button",
      onclick: () => router.navigate(SCREENS.collection),
      text: "도감 보기"
    })
  ], { className: "screen--egg-select" });
}

function renderTutorialStep(number, title, text) {
  return el("li", {}, [
    el("span", { className: "tutorial-step__number", text: number }),
    el("span", { className: "tutorial-step__copy" }, [
      el("strong", { text: title }),
      el("small", { text })
    ])
  ]);
}

function themeCopy(theme) {
  const copy = {
    leaf: "초록빛 기운",
    drop: "맑은 물방울 기운",
    spark: "반짝이는 기운",
    flame: "따뜻한 불꽃 기운",
    cloud: "부드러운 구름 기운",
    moon: "조용한 달빛 기운",
    stone: "단단한 돌빛 기운",
    berry: "달콤한 열매 기운"
  };
  return copy[theme] ?? "낯선 분위기의 기운";
}
