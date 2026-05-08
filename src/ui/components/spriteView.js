import { el } from "../render.js";

export function renderSpriteView({ src, asset, label, className = "" }) {
  const descriptor = asset ?? {
    src,
    placeholder: !src,
    status: src ? "direct" : "missing",
    loadPolicy: "show-placeholder-on-error"
  };

  if (descriptor.placeholder || !descriptor.src) {
    return renderSpriteFallback(label, descriptor);
  }

  const image = el("img", {
    src: descriptor.src,
    alt: label,
    className,
    draggable: "false",
    dataset: {
      assetStatus: descriptor.status ?? "unknown",
      loadPolicy: descriptor.loadPolicy ?? "show-placeholder-on-error"
    }
  });
  image.addEventListener("error", () => {
    image.replaceWith(renderSpriteFallback(label, descriptor));
  }, { once: true });
  return image;
}

function renderSpriteFallback(label, descriptor = {}) {
  return el("div", {
    className: "sprite-placeholder",
    role: "img",
    "aria-label": `${label} 그림 자리`,
    text: label,
    dataset: {
      assetStatus: descriptor.status ?? "missing"
    }
  });
}
