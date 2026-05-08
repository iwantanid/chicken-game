import { SCREENS } from "../../config.js";
import { isAdultDiscovered } from "../../systems/collectionSystem.js";
import { renderCollectionCard } from "../components/collectionCard.js";
import { el, screen } from "../render.js";

export function renderCollectionScreen({ context, router }) {
  const state = context.getState();
  const adults = context.content.getAdults();
  const discoveredCount = adults.filter((adult) => isAdultDiscovered(state.collection, adult.id)).length;
  const percent = adults.length ? Math.round((discoveredCount / adults.length) * 100) : 0;
  const filter = "filter" in router.getCurrent().params ? router.getCurrent().params.filter : "all";
  const visibleAdults = adults.filter((adult) => {
    const discovered = isAdultDiscovered(state.collection, adult.id);
    if (filter === "found") return discovered;
    if (filter === "hidden") return !discovered;
    return true;
  });

  return screen("도감", `수집 ${discoveredCount}/${adults.length}`, [
    el("section", { className: "collection-progress", "aria-label": "전체 수집률", dataset: { collectionTheme: "album" } }, [
      el("div", {}, [
        el("strong", { text: `${percent}%` }),
        el("span", { text: "전체 수집률" })
      ]),
      el("div", {
        className: "collection-progress__track",
        role: "progressbar",
        "aria-label": `전체 수집률 ${percent}%`,
        "aria-valuemin": "0",
        "aria-valuemax": "100",
        "aria-valuenow": String(percent)
      }, [
        el("div", { className: "collection-progress__fill", style: `width:${percent}%` })
      ])
    ]),
    el("div", {
      className: "filter-tabs",
      role: "group",
      "aria-label": "도감 필터",
      dataset: {
        collectionFilter: filter,
        collectionCount: String(discoveredCount),
        collectionTotal: String(adults.length)
      }
    }, [
      renderFilterButton("all", "전체", filter, router),
      renderFilterButton("found", "만난 친구", filter, router),
      renderFilterButton("hidden", "미등록", filter, router)
    ]),
    visibleAdults.length
      ? el("div", {
        className: "collection-grid",
        dataset: {
          collectionFilter: filter,
          collectionView: "album"
        }
      }, visibleAdults.map((adult) =>
        renderCollectionCard(
          adult,
          isAdultDiscovered(state.collection, adult.id),
          context.assets.describeImage?.(adult, "adult"),
          {
            isNew: state.collection.lastAdultId === adult.id,
            newBadgeAsset: context.assets.describeEffectAsset?.("new_dex_badge")
          }
        )
      ))
      : el("p", { className: "empty-note", text: "아직 보여줄 친구가 없어요." })
  ], {
    className: "screen--collection",
    actions: [
      el("button", {
        className: "ghost-button",
        type: "button",
        onclick: () => router.navigate(state.currentRun ? SCREENS.care : SCREENS.eggSelect),
        text: state.currentRun ? "돌아가기" : "알 선택"
      })
    ]
  });
}

function renderFilterButton(value, label, current, router) {
  const selected = current === value;
  return el("button", {
    className: `filter-tab${selected ? " is-active" : ""}`,
    type: "button",
    "aria-pressed": selected ? "true" : "false",
    dataset: {
      filterValue: value,
      selected: selected ? "true" : "false"
    },
    onclick: () => router.navigate(SCREENS.collection, { filter: value }),
    text: label
  });
}
