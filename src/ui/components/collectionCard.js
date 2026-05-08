import { el } from "../render.js";

export function renderCollectionCard(adult, discovered, asset, options = {}) {
  const descriptor = asset ?? {
    src: adult?.file,
    placeholder: !adult?.file,
    status: adult?.file ? "entity" : "missing",
    loadPolicy: "show-placeholder-on-error"
  };
  const resultKey = adult?.resultCategoryKey ?? adult?.resultType;
  const resultText = adult?.resultCategory ?? adult?.resultCategoryLabel ?? resultLabel(resultKey);
  const art = discovered && !descriptor.placeholder && descriptor.src
    ? renderAdultImage(adult, descriptor)
    : renderCollectionFallback("?", "아직 만나지 못한 친구", descriptor);
  const isStamped = !discovered;

  return el("article", {
    className: [
      "collection-card",
      discovered ? "is-discovered" : "is-hidden",
      isStamped ? "collection-card--stamp" : "",
      options.className ?? ""
    ].filter(Boolean).join(" "),
    dataset: {
      theme: adult?.theme ?? "default",
      result: resultKey ?? "",
      collectionState: discovered ? "discovered" : "hidden",
      cardRole: "collection"
    }
  }, [
    discovered && options.isNew
      ? renderNewBadge(options.newBadgeAsset)
      : null,
    art,
    el("div", { className: "collection-card__copy" }, [
      el("strong", { text: discovered ? adult.name : "???" }),
      el("small", { text: discovered ? resultText : adult?.hint ?? "아직 기록이 없어요." })
    ])
  ]);
}

function renderNewBadge(asset) {
  if (asset?.src && !asset.placeholder) {
    return el("img", {
      src: asset.src,
      alt: "새 도감 등록 배지",
      className: "collection-badge collection-badge--image",
      draggable: "false",
      loading: "eager",
      dataset: {
        assetStatus: asset.status ?? "unknown",
        badgeType: "new-dex"
      }
    });
  }

  return el("span", {
    className: "collection-badge",
    text: "새 도감"
  });
}

function renderAdultImage(adult, descriptor) {
  const image = el("img", {
    src: descriptor.src,
    alt: adult.name,
    loading: "lazy",
    draggable: "false",
    dataset: {
      assetStatus: descriptor.status ?? "unknown",
      loadPolicy: descriptor.loadPolicy ?? "show-placeholder-on-error"
    }
  });
  image.addEventListener("error", () => {
    image.replaceWith(renderCollectionFallback(adult.name, `${adult.name} 그림 자리`, descriptor));
  }, { once: true });
  return image;
}

function renderCollectionFallback(text, label, descriptor = {}) {
  return el("div", {
    className: "collection-silhouette",
    role: "img",
    "aria-label": label,
    text,
    dataset: {
      assetStatus: descriptor.status ?? "missing"
    }
  });
}

function resultLabel(resultType) {
  const labels = {
    balanced: "고른 도감 기록",
    signature: "특별한 도감 기록",
    extended: "확장된 도감 기록",
    wild: "자유로운 도감 기록",
    neglect: "방치된 도감 기록",
    lovely: "사랑스러운 도감 기록",
    wise: "지혜로운 도감 기록",
    sleepy: "졸린 도감 기록",
    gourmet: "먹성 좋은 도감 기록",
    rare: "희귀 도감 기록"
  };
  return labels[resultType] ?? "새로운 도감 기록";
}
