import { el } from "../render.js";

export function renderCharacterView({
  entity,
  asset,
  alt,
  className = "bob",
  mood = "normal",
  size = "large",
  frameClassName = "",
  spriteAsset = null,
  effectAssets = []
}) {
  const descriptor = normalizeDescriptor(entity, asset);
  const wrapper = el("div", {
    className: `character-frame character-frame--${size} ${frameClassName}`.trim(),
    dataset: {
      theme: entity?.theme ?? "default",
      mood,
      assetStatus: descriptor.status ?? "unknown",
      spriteStatus: spriteAsset?.status ?? "",
      loadPolicy: descriptor.loadPolicy ?? "show-placeholder-on-error"
    }
  });

  if (!descriptor.placeholder && descriptor.src) {
    const image = el("img", {
      src: descriptor.src,
      alt: alt ?? entity?.name ?? "캐릭터",
      className,
      loading: size === "small" ? "lazy" : "eager",
      draggable: "false"
    });
    image.addEventListener("error", () => {
      image.replaceWith(renderPlaceholder(entity?.name ?? "캐릭터", entity?.theme, descriptor));
    }, { once: true });
    wrapper.append(image);
  } else {
    wrapper.append(renderPlaceholder(entity?.name ?? "캐릭터", entity?.theme, descriptor));
  }

  if (Array.isArray(effectAssets) && effectAssets.length) {
    wrapper.append(renderEffectLayer(effectAssets));
  }

  return wrapper;
}

function normalizeDescriptor(entity, asset) {
  return asset ?? {
    src: entity?.file,
    placeholder: !entity?.file,
    status: entity?.file ? "entity" : "missing",
    loadPolicy: "show-placeholder-on-error"
  };
}

function renderPlaceholder(label, theme = "default", descriptor = {}) {
  return el("div", {
    className: "character-placeholder bob",
    role: "img",
    "aria-label": `${label} 임시 그림`,
    dataset: {
      theme,
      assetStatus: descriptor.status ?? "missing"
    }
  }, [
    el("span", { className: "character-placeholder__face", "aria-hidden": "true" }),
    el("span", { className: "character-placeholder__label", text: label })
  ]);
}

function renderEffectLayer(effectAssets) {
  return el("div", {
    className: "character-frame__effect-layer",
    "aria-hidden": "true"
  }, effectAssets.map((effect) => renderEffectToken(effect)));
}

function renderEffectToken(effect) {
  const descriptor = effect?.descriptor ?? effect;
  const wrapper = el("span", {
    className: "character-frame__effect",
    "aria-hidden": "true",
    dataset: {
      effectId: descriptor?.id ?? "",
      effectKind: descriptor?.kind ?? "status-effect",
      placement: effect?.placement ?? "",
      assetStatus: descriptor?.status ?? "missing"
    }
  });

  if (!descriptor?.placeholder && descriptor?.src) {
    const image = el("img", {
      src: descriptor.src,
      alt: "",
      loading: "lazy",
      draggable: "false"
    });
    image.addEventListener("error", () => {
      wrapper.classList.add("is-fallback");
      image.remove();
      wrapper.append(el("span", { className: "character-frame__effect-fallback", "aria-hidden": "true" }));
    }, { once: true });
    wrapper.append(image);
  } else {
    wrapper.append(el("span", { className: "character-frame__effect-fallback", "aria-hidden": "true" }));
  }

  return wrapper;
}
