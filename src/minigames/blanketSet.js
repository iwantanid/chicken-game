import { createSvgIcon, getMinigameDifficulty } from "./minigameArt.js";

const ITEMS = [
  { id: "blanket", icon: "blanket", label: "이불", startX: 25, startY: 78, targetX: 50, targetY: 61 },
  { id: "pillow", icon: "pillow", label: "베개", startX: 72, startY: 78, targetX: 50, targetY: 39 },
  { id: "star", icon: "cushion", label: "별 쿠션", startX: 50, startY: 86, targetX: 68, targetY: 51 },
  { id: "cloud", icon: "cloud", label: "구름 인형", startX: 25, startY: 88, targetX: 32, targetY: 53 },
  { id: "spark", icon: "sparkle", label: "반짝 장식", startX: 75, startY: 88, targetX: 72, targetY: 37 }
];

const DIFFICULTY = {
  easy: { itemCount: 3, snapRadius: 82 },
  normal: { itemCount: 4, snapRadius: 68 },
  advanced: { itemCount: 5, snapRadius: 52 }
};

export function createBlanketSetGame(context = {}) {
  const config = DIFFICULTY[getMinigameDifficulty(context)] ?? DIFFICULTY.easy;
  let stageElement = null;
  let activeItem = null;
  let score = 0;
  const items = ITEMS.slice(0, config.itemCount).map((item) => ({ ...item, placed: false, element: null, targetElement: null }));

  return {
    id: "blanketSet",
    setup(nextStageElement) {
      stageElement = nextStageElement;
      stageElement.replaceChildren();
      stageElement.classList.add("blanket-set-stage");

      const field = createNode("div", "blanket-field");
      field.dataset.playfield = "true";

      const bed = createNode("div", "sleep-bed");
      bed.dataset.bed = "true";
      bed.setAttribute("aria-label", "잠자리");
      bed.append(createSvgIcon("sleepyCreature", "sleepy-creature-icon"));
      field.append(bed);

      for (const item of items) {
        const target = createNode("div", `blanket-target target-${item.id}`);
        target.dataset.blanketTarget = item.id;
        target.dataset.targetLabel = item.label;
        target.dataset.targetState = "empty";
        target.setAttribute("aria-label", item.label);
        target.append(createSvgIcon(item.icon, "blanket-target-icon"));
        target.style.left = `${item.targetX}%`;
        target.style.top = `${item.targetY}%`;
        item.targetElement = target;
        field.append(target);
      }

      for (const item of items) {
        const element = createNode("button", `blanket-item item-${item.id}`);
        element.type = "button";
        element.dataset.blanketItem = item.id;
        element.dataset.itemLabel = item.label;
        element.dataset.itemState = "idle";
        element.setAttribute("aria-label", item.label);
        element.append(createSvgIcon(item.icon, "blanket-item-icon"));
        element.style.left = `${item.startX}%`;
        element.style.top = `${item.startY}%`;
        item.element = element;
        field.append(element);
      }

      stageElement.append(field);
    },
    update() {},
    handleInput(event) {
      if (event.type === "pointerdown") {
        const element = event.target instanceof Element ? event.target.closest("[data-blanket-item]") : null;
        const item = items.find((candidate) => candidate.id === element?.dataset.blanketItem);
        if (!item || item.placed) return;
        activeItem = item;
        activeItem.element?.classList.add("is-dragging");
        if (activeItem.element) activeItem.element.dataset.itemState = "dragging";
        moveActiveItem(event);
      }

      if (event.type === "pointermove") {
        moveActiveItem(event);
      }

      if (event.type === "pointerup" || event.type === "pointercancel") {
        if (!activeItem) return;
        tryPlaceActiveItem(event);
        activeItem.element?.classList.remove("is-dragging");
        if (activeItem.element && !activeItem.placed) activeItem.element.dataset.itemState = "idle";
        activeItem = null;
      }
    },
    finish() {
      return { score, maxScore: items.length };
    },
    destroy() {
      stageElement?.classList.remove("blanket-set-stage");
      stageElement = null;
      activeItem = null;
    },
    getProgress() {
      return { score, maxScore: items.length, done: score >= items.length };
    }
  };

  function moveActiveItem(event) {
    if (!activeItem?.element || activeItem.placed) return;
    activeItem.element.style.left = `${event.x}px`;
    activeItem.element.style.top = `${event.y}px`;
  }

  function tryPlaceActiveItem(event) {
    if (!stageElement || !activeItem?.targetElement || !activeItem.element) return;
    const targetRect = activeItem.targetElement.getBoundingClientRect();
    const stageRect = stageElement.getBoundingClientRect();
    const targetX = targetRect.left - stageRect.left + targetRect.width / 2;
    const targetY = targetRect.top - stageRect.top + targetRect.height / 2;
    const distance = Math.hypot(event.x - targetX, event.y - targetY);

    if (distance <= config.snapRadius) {
      activeItem.placed = true;
      activeItem.element.style.left = `${targetX}px`;
      activeItem.element.style.top = `${targetY}px`;
      activeItem.element.classList.add("is-placed");
      activeItem.element.dataset.itemState = "placed";
      activeItem.targetElement.classList.add("is-filled");
      activeItem.targetElement.dataset.targetState = "filled";
      score += 1;
    } else {
      activeItem.element.style.left = `${activeItem.startX}%`;
      activeItem.element.style.top = `${activeItem.startY}%`;
    }
  }
}

function createNode(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}
