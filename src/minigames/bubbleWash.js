import { createSvgIcon, getMinigameDifficulty } from "./minigameArt.js";

const SPOT_BLUEPRINTS = [
  { x: 34, y: 31, size: 18 },
  { x: 58, y: 28, size: 16 },
  { x: 45, y: 45, size: 22 },
  { x: 64, y: 52, size: 18 },
  { x: 35, y: 61, size: 17 },
  { x: 52, y: 68, size: 19 },
  { x: 26, y: 48, size: 15 },
  { x: 72, y: 66, size: 15 }
];

const DIFFICULTY = {
  easy: { spotCount: 5, hitsNeeded: 2, rubCooldownMs: 75 },
  normal: { spotCount: 6, hitsNeeded: 3, rubCooldownMs: 95 },
  advanced: { spotCount: 8, hitsNeeded: 3, rubCooldownMs: 110 }
};

export function createBubbleWashGame(context = {}) {
  const config = DIFFICULTY[getMinigameDifficulty(context)] ?? DIFFICULTY.easy;
  let stageElement = null;
  let pointerIsDown = false;
  let score = 0;
  const spots = SPOT_BLUEPRINTS.slice(0, config.spotCount).map((spot) => ({
    ...spot,
    hitsNeeded: config.hitsNeeded,
    hits: 0,
    cleaned: false,
    element: null,
    lastRubbedAt: 0
  }));

  return {
    id: "bubbleWash",
    setup(nextStageElement) {
      stageElement = nextStageElement;
      stageElement.replaceChildren();
      stageElement.classList.add("bubble-wash-stage");

      const field = createNode("div", "bubble-wash-field");
      field.dataset.playfield = "true";

      const creature = createNode("div", "bubble-wash-creature");
      creature.dataset.creature = "sparkle-friend";
      creature.setAttribute("aria-label", "반짝 친구");
      creature.append(createSvgIcon("creature", "creature-icon"));
      field.append(creature);

      for (const [index, spot] of spots.entries()) {
        const spotElement = createNode("button", "soap-spot");
        spotElement.type = "button";
        spotElement.dataset.soap = "spot";
        spotElement.dataset.soapIndex = String(index);
        spotElement.dataset.soapHitsNeeded = String(spot.hitsNeeded);
        spotElement.dataset.soapState = "dirty";
        spotElement.setAttribute("aria-label", "거품 얼룩");
        spotElement.append(createSvgIcon("soap", "spot-icon"));
        spotElement.style.left = `${spot.x}%`;
        spotElement.style.top = `${spot.y}%`;
        spotElement.style.width = `${spot.size}%`;
        spotElement.style.setProperty("--wash-progress", "1");
        spotElement.style.setProperty("--wash-scale", "1");
        spot.element = spotElement;
        field.append(spotElement);
      }

      stageElement.append(field);
    },
    update() {},
    handleInput(event) {
      if (event.type === "pointerdown") pointerIsDown = true;
      if (event.type === "pointerup" || event.type === "pointercancel") pointerIsDown = false;
      if (!pointerIsDown || (event.type !== "pointerdown" && event.type !== "pointermove")) return;

      const hitSpot = findHitSpot(event);
      if (!hitSpot || hitSpot.cleaned) return;

      const now = performance.now();
      if (now - hitSpot.lastRubbedAt < config.rubCooldownMs) return;
      hitSpot.lastRubbedAt = now;

      hitSpot.hits += 1;
      const remaining = Math.max(0, 1 - hitSpot.hits / hitSpot.hitsNeeded);
      hitSpot.element?.style.setProperty("--wash-progress", String(remaining));
      hitSpot.element?.style.setProperty("--wash-scale", String(0.72 + remaining * 0.28));
      hitSpot.element?.classList.add("is-rubbed");
      if (hitSpot.element) hitSpot.element.dataset.soapState = "rubbed";
      window.setTimeout(() => hitSpot.element?.classList.remove("is-rubbed"), 120);

      if (hitSpot.hits >= hitSpot.hitsNeeded) {
        hitSpot.cleaned = true;
        hitSpot.element?.classList.add("is-cleaned");
        if (hitSpot.element) hitSpot.element.dataset.soapState = "cleaned";
        score += 1;
      }
    },
    finish() {
      return { score, maxScore: spots.length };
    },
    destroy() {
      stageElement?.classList.remove("bubble-wash-stage");
      stageElement = null;
    },
    getProgress() {
      return { score, maxScore: spots.length, done: score >= spots.length };
    }
  };

  function findHitSpot(event) {
    const directSpot = event.target instanceof Element ? event.target.closest("[data-soap='spot']") : null;
    if (directSpot) {
      return spots.find((spot) => spot.element === directSpot);
    }

    return spots.find((spot) => {
      if (spot.cleaned) return false;
      const centerX = event.width * (spot.x / 100);
      const centerY = event.height * (spot.y / 100);
      const radius = Math.max(24, Math.min(event.width, event.height) * (spot.size / 100) * 0.42);
      return Math.hypot(event.x - centerX, event.y - centerY) <= radius;
    });
  }
}

function createNode(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}
