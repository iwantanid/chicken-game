import { SCREENS } from "../../config.js";
import { decideAdult } from "../../systems/evolutionSystem.js";
import { registerAdult } from "../../systems/collectionSystem.js";
import { getRecommendedCollectionTarget } from "../../systems/recommendationSystem.js";
import { renderCharacterView } from "../components/characterView.js";
import { renderResultSummary } from "../components/resultSummary.js";
import { el, screen } from "../render.js";

export function renderEvolveResultScreen({ context, router }) {
  const state = context.getState();
  const run = state.currentRun;
  const adult = run ? decideAdult(run, context.content) : context.content.getAdultById(state.collection.lastAdultId);
  const wasDiscovered = adult ? state.collection.discoveredAdults.includes(adult.id) : false;
  const isNewAdult = Boolean(adult && !wasDiscovered);

  if (run && adult) {
    context.updateState((nextState) => ({
      ...nextState,
      currentRun: null,
      collection: registerAdult(nextState.collection, adult.id)
    }));
  }

  const latestState = context.getState();
  const recommendation = getRecommendedCollectionTarget(latestState.collection, context.content, run?.eggId);

  return screen("진화 결과", wasDiscovered ? "다시 만난 친구의 새로운 모습" : "새 도감에 남는 특별한 순간", [
    el("section", {
      className: "result-hero result-hero--evolve",
      "aria-label": "진화한 친구",
      dataset: {
        resultTheme: "evolve",
        resultType: "evolve"
      }
    }, [
      el("div", { className: "result-hero__effects", "aria-hidden": "true" }, [
        renderEffectLayer(context.assets.describeEffectAsset?.("evolve_glow"), "result-effect result-effect--glow"),
        renderEffectLayer(context.assets.describeEffectAsset?.("evolve_stars"), "result-effect result-effect--stars")
      ]),
      renderResultBadge(context.assets.describeEffectAsset?.("new_dex_badge"), isNewAdult),
      el("div", { className: "result-sparkle", "aria-hidden": "true" }),
      el("span", { className: "result-particle result-particle--one", "aria-hidden": "true" }),
      el("span", { className: "result-particle result-particle--two", "aria-hidden": "true" }),
      el("span", { className: "result-particle result-particle--three", "aria-hidden": "true" }),
      renderCharacterView({
        entity: adult,
        asset: context.assets.describeImage?.(adult, "adult"),
        alt: `${adult?.name ?? "진화한 친구"} 그림`,
        className: "pop"
      })
    ]),
    renderResultSummary([
      { label: "성장한 친구", value: adult?.name ?? "진화한 친구" },
      { label: "기록", value: adult?.resultCategory ?? resultCopy(adult?.resultCategoryKey ?? adult?.resultType) },
      { label: "다음 목표", value: recommendation.completed ? recommendation.text : recommendation.text.replace(/^다음에는\s*/, "") }
    ]),
    el("div", {
      className: "feedback speech-bubble",
      role: "status",
      "aria-live": "polite",
      text: "새로운 모습이 도감에 등록됐어요."
    }),
    el("div", { className: "toolbar toolbar--split" }, [
      el("button", { className: "primary-button", type: "button", onclick: () => router.navigate(SCREENS.eggSelect), text: "다시 알 고르기" }),
      el("button", { className: "secondary-button", type: "button", onclick: () => router.navigate(SCREENS.collection), text: "도감 보기" })
    ])
  ], { className: "screen--result" });
}

function renderEffectLayer(asset, className) {
  if (!asset?.src) return null;
  return el("img", {
    src: asset.src,
    alt: "",
    className,
    draggable: "false",
    loading: "eager",
    "aria-hidden": "true",
    dataset: {
      assetStatus: asset.status ?? "unknown",
      effectId: asset.id ?? ""
    }
  });
}

function renderResultBadge(asset, isNewAdult) {
  if (isNewAdult && asset?.src) {
    return el("img", {
      src: asset.src,
      alt: "새 도감 등록 배지",
      className: "result-badge result-badge--image",
      draggable: "false",
      loading: "eager",
      dataset: {
        assetStatus: asset.status ?? "unknown",
        badgeType: "new-dex"
      }
    });
  }

  return el("span", {
    className: "result-badge",
    text: isNewAdult ? "새 도감" : "기록"
  });
}

function resultCopy(resultType) {
  const copy = {
    balanced: "고른 진화 기록",
    signature: "특별한 진화 기록",
    extended: "확장된 진화 기록",
    wild: "자유로운 진화 기록",
    neglect: "방치된 진화 기록",
    lovely: "사랑스러운 진화 기록",
    wise: "지혜로운 진화 기록",
    sleepy: "졸린 진화 기록",
    gourmet: "먹성 좋은 진화 기록",
    rare: "희귀한 진화 기록"
  };
  return copy[resultType] ?? "새로운 진화 기록";
}
