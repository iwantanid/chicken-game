import { SCREENS } from "../../config.js";
import { decideChild, hatchRun } from "../../systems/hatchSystem.js";
import { registerChild } from "../../systems/collectionSystem.js";
import { renderCharacterView } from "../components/characterView.js";
import { renderResultSummary } from "../components/resultSummary.js";
import { el, screen } from "../render.js";

export function renderHatchResultScreen({ context, router }) {
  const state = context.getState();
  const run = state.currentRun;
  const child = run ? decideChild(run, context.content) : null;
  const isNewChild = Boolean(child && !state.collection.discoveredChildren.includes(child.id));

  if (run && child && run.stage === "egg") {
    const hatched = hatchRun(run, child);
    context.updateState((nextState) => ({
      ...nextState,
      currentRun: hatched,
      collection: registerChild(nextState.collection, child.id)
    }));
  }

  return screen("부화 결과", "새로운 친구를 만나는 순간", [
    el("section", {
      className: "result-hero result-hero--hatch",
      "aria-label": "부화한 친구",
      dataset: {
        resultTheme: "hatch",
        resultType: "hatch"
      }
    }, [
      el("div", { className: "result-hero__effects", "aria-hidden": "true" }, [
        renderEffectLayer(context.assets.describeEffectAsset?.("hatch_glow"), "result-effect result-effect--glow"),
        renderEffectLayer(context.assets.describeEffectAsset?.("hatch_crack_spark"), "result-effect result-effect--spark")
      ]),
      isNewChild ? renderResultBadge(context.assets.describeEffectAsset?.("new_dex_badge")) : null,
      el("div", { className: "result-sparkle", "aria-hidden": "true" }),
      el("span", { className: "result-particle result-particle--one", "aria-hidden": "true" }),
      el("span", { className: "result-particle result-particle--two", "aria-hidden": "true" }),
      el("span", { className: "result-particle result-particle--three", "aria-hidden": "true" }),
      renderCharacterView({
        entity: child,
        asset: context.assets.describeImage?.(child, "child"),
        alt: `${child?.name ?? "새 친구"} 그림`,
        className: "pop"
      })
    ]),
    el("p", {
      className: "feedback speech-bubble",
      role: "status",
      "aria-live": "polite",
      text: child ? `${child.name}이(가) 세상 밖으로 나왔어요.` : "새 친구가 아직 없어요."
    }),
    renderResultSummary([
      { label: "탄생한 친구", value: child?.name ?? "새 친구" },
      { label: "기억된 돌봄", value: favoriteCare(run?.history) },
      { label: "다음 목표", value: nextGoal(child) }
    ]),
    el("button", {
      className: "primary-button full-button",
      type: "button",
      onclick: () => router.navigate(SCREENS.care),
      text: "돌보기로 가기"
    })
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

function renderResultBadge(asset) {
  if (asset?.src) {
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

  return el("span", { className: "result-badge", text: "새 도감" });
}

function nextGoal(child) {
  if (!child) return "먹이기, 놀기, 씻기, 재우기를 골고루 해보세요.";
  if (child.personality === "play") return "놀기만 하지 말고 먹이기와 씻기도 함께 챙겨보세요.";
  return "먹이기, 씻기, 놀기를 섞으면 조금 더 다채로운 기록이 생겨요.";
}

function favoriteCare(history) {
  if (!history) return "처음 만난 시간";
  const counts = [
    ["먹이기", history.feedCount ?? 0],
    ["놀기", history.playCount ?? 0],
    ["씻기", history.washCount ?? 0],
    ["재우기", history.sleepCount ?? 0]
  ];
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? `${counts[0][0]}를 가장 많이 했어요` : "처음 만난 시간";
}
