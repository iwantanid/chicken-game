import { createSvgIcon, getMinigameDifficulty } from "./minigameArt.js";

const MAX_FOOD = 12;
const FOOD_ITEMS = [
  { icon: "foodBerry", label: "열매" },
  { icon: "foodBean", label: "콩 간식" },
  { icon: "foodLeaf", label: "잎사귀 간식" },
  { icon: "droplet", label: "물방울 먹이" }
];
const DECOY_ITEMS = [
  { icon: "stone", label: "돌멩이" },
  { icon: "cloud", label: "장난 구름" }
];

const DIFFICULTY = {
  easy: { decoyCount: 2, spawnIntervalMs: 1120, foodSpeed: 0.096, decoySpeed: 0.086 },
  normal: { decoyCount: 4, spawnIntervalMs: 980, foodSpeed: 0.108, decoySpeed: 0.094 },
  advanced: { decoyCount: 6, spawnIntervalMs: 850, foodSpeed: 0.124, decoySpeed: 0.108 }
};

export function createFoodCatchGame(context = {}) {
  const config = DIFFICULTY[getMinigameDifficulty(context)] ?? DIFFICULTY.easy;
  let stageElement = null;
  let fieldElement = null;
  let basketElement = null;
  let score = 0;
  let basketXRatio = 0.5;
  let spawnTimer = 0;
  let goodSpawned = 0;
  let decoySpawned = 0;
  let itemId = 0;
  const items = [];
  const timers = [];

  return {
    id: "foodCatch",
    setup(nextStageElement) {
      stageElement = nextStageElement;
      stageElement.replaceChildren();
      stageElement.classList.add("food-catch-stage");

      fieldElement = createNode("div", "food-catch-field");
      fieldElement.dataset.playfield = "true";

      const guide = createNode("div", "food-catch-guide");
      guide.textContent = "먹을 것만 바구니로 받아줘!";

      basketElement = createNode("div", "food-basket");
      basketElement.dataset.kind = "basket";
      basketElement.dataset.label = "바구니";
      basketElement.setAttribute("aria-label", "바구니");
      basketElement.append(createSvgIcon("basket", "basket-icon"));

      fieldElement.append(guide, basketElement);
      stageElement.append(fieldElement);
      updateBasketPosition();
      spawnTimer = config.spawnIntervalMs;
      spawnOpeningWave();
    },
    update(deltaMs) {
      if (!stageElement || !fieldElement) return;

      spawnTimer -= deltaMs;
      while (spawnTimer <= 0 && goodSpawned < MAX_FOOD) {
        spawnItem(true);
        if (shouldSpawnDecoy()) spawnItem(false);
        spawnTimer += config.spawnIntervalMs;
      }

      const bounds = getBounds();
      for (const item of [...items]) {
        item.y += item.speed * deltaMs;
        item.element.style.transform = `translate(${item.x}px, ${item.y}px)`;

        if (!item.resolved && item.y >= bounds.catchLineY) {
          item.resolved = true;
          if (isCaught(item, bounds)) {
            if (item.good) {
              score += 1;
              item.element.dataset.itemState = "caught";
              item.element.classList.add("is-caught");
            } else {
              item.element.dataset.itemState = "bumped";
              item.element.classList.add("is-decoy");
              basketElement?.classList.add("is-bumped");
              timers.push(window.setTimeout(() => basketElement?.classList.remove("is-bumped"), 240));
            }
          } else {
            item.element.dataset.itemState = "missed";
            item.element.classList.add("is-missed");
          }
        }

        if (item.y > bounds.height + 60 || item.element.classList.contains("is-caught")) {
          removeItem(item);
        }
      }
    },
    handleInput(event) {
      if (event.type !== "pointerdown" && event.type !== "pointermove") return;
      basketXRatio = clamp(event.x / Math.max(1, event.width), 0.08, 0.92);
      updateBasketPosition();
    },
    finish() {
      return { score, maxScore: MAX_FOOD };
    },
    destroy() {
      for (const timer of timers) window.clearTimeout(timer);
      for (const item of [...items]) removeItem(item);
      stageElement?.classList.remove("food-catch-stage");
      stageElement = null;
      fieldElement = null;
      basketElement = null;
    },
    getProgress() {
      const activeFood = items.some((item) => item.good && !item.resolved);
      const done = score >= MAX_FOOD || (goodSpawned >= MAX_FOOD && !activeFood);
      return { score, maxScore: MAX_FOOD, done };
    }
  };

  function spawnOpeningWave() {
    spawnItem(true);
    if (shouldSpawnDecoy()) spawnItem(false);
  }

  function spawnItem(good) {
    if (!fieldElement || !stageElement) return;
    const bounds = getBounds();
    const element = createNode("div", `falling-item ${good ? "is-food" : "is-decoy"}`);
    const visuals = good ? FOOD_ITEMS : DECOY_ITEMS;
    const visual = visuals[itemId % visuals.length];
    element.dataset.kind = good ? "food" : "decoy";
    element.dataset.label = visual.label;
    element.dataset.itemState = "falling";
    element.dataset.itemId = String(itemId);
    element.setAttribute("aria-label", good ? `먹이 ${visual.label}` : `장난 요소 ${visual.label}`);
    element.append(createSvgIcon(visual.icon, "falling-icon"));

    const x = Math.round(28 + seededRatio(itemId + (good ? 0 : 17)) * Math.max(40, bounds.width - 88));
    const item = {
      id: itemId,
      good,
      x,
      y: -48,
      speed: good ? config.foodSpeed + seededRatio(itemId + 3) * 0.02 : config.decoySpeed,
      resolved: false,
      element
    };
    itemId += 1;
    if (good) goodSpawned += 1;
    else decoySpawned += 1;
    element.style.transform = `translate(${item.x}px, ${item.y}px)`;
    fieldElement.append(element);
    items.push(item);
  }

  function updateBasketPosition() {
    if (!basketElement || !stageElement) return;
    const width = stageElement.clientWidth || 320;
    basketElement.style.left = `${Math.round(width * basketXRatio)}px`;
  }

  function getBounds() {
    const width = stageElement?.clientWidth || 320;
    const height = stageElement?.clientHeight || 320;
    return {
      width,
      height,
      basketX: width * basketXRatio,
      basketWidth: Math.min(156, Math.max(116, width * 0.4)),
      catchLineY: height - 82
    };
  }

  function isCaught(item, bounds) {
    const itemCenter = item.x + 24;
    return Math.abs(itemCenter - bounds.basketX) <= bounds.basketWidth / 2 + 28;
  }

  function shouldSpawnDecoy() {
    if (decoySpawned >= config.decoyCount) return false;
    const interval = Math.max(2, Math.floor(MAX_FOOD / config.decoyCount));
    const remainingFood = MAX_FOOD - goodSpawned;
    const remainingDecoys = config.decoyCount - decoySpawned;
    return remainingFood <= remainingDecoys || goodSpawned % interval === 0;
  }

  function removeItem(item) {
    const index = items.indexOf(item);
    if (index >= 0) items.splice(index, 1);
    item.element.remove();
  }
}

function createNode(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function seededRatio(seed) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}
