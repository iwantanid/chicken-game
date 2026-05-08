import { createSvgIcon, getMinigameDifficulty } from "./minigameArt.js";

const CARD_POOL = [
  { id: "leaf", icon: "foodLeaf", label: "잎사귀" },
  { id: "star", icon: "star", label: "별" },
  { id: "water", icon: "water", label: "물방울" },
  { id: "berry", icon: "foodBerry", label: "열매" },
  { id: "cloud", icon: "cloud", label: "구름" },
  { id: "seed", icon: "seed", label: "씨앗" }
];

const DIFFICULTY = {
  easy: { pairCount: 4 },
  normal: { pairCount: 4 },
  advanced: { pairCount: 6 }
};

export function createMemoryCardsGame(context = {}) {
  const config = DIFFICULTY[getMinigameDifficulty(context)] ?? DIFFICULTY.easy;
  let stageElement = null;
  let messageElement = null;
  let score = 0;
  let lockInput = false;
  const timers = [];
  const cards = createDeck(config.pairCount);

  return {
    id: "memoryCards",
    setup(nextStageElement) {
      stageElement = nextStageElement;
      stageElement.replaceChildren();
      stageElement.classList.add("memory-cards-stage");

      const field = createNode("div", "memory-card-field");
      field.dataset.playfield = "true";

      messageElement = createNode("div", "memory-card-message");
      messageElement.textContent = "카드 두 장을 골라 같은 그림을 찾아봐!";

      const grid = createNode("div", `memory-card-grid pair-count-${config.pairCount}`);
      for (const card of cards) {
        const button = createNode("button", "memory-card");
        button.type = "button";
        button.dataset.cardId = String(card.id);
        button.dataset.cardValue = card.value.id;
        button.dataset.cardState = "closed";
        button.setAttribute("aria-label", "뒤집힌 카드");
        button.append(createSvgIcon("cardBack", "card-icon"));
        card.element = button;
        grid.append(button);
      }

      field.append(messageElement, grid);
      stageElement.append(field);
    },
    update() {},
    handleInput(event) {
      if (event.type !== "pointerdown" || lockInput) return;
      const button = event.target instanceof Element ? event.target.closest("[data-card-id]") : null;
      if (!button) return;

      const card = cards.find((candidate) => candidate.id === Number(button.dataset.cardId));
      if (!card || card.open || card.matched) return;

      openCard(card);
      const opened = cards.filter((candidate) => candidate.open && !candidate.matched);
      if (opened.length < 2) return;

      const [first, second] = opened;
      lockInput = true;
      if (first.value.id === second.value.id) {
        first.matched = true;
        second.matched = true;
        first.element?.classList.add("is-matched");
        second.element?.classList.add("is-matched");
        if (first.element) first.element.dataset.cardState = "matched";
        if (second.element) second.element.dataset.cardState = "matched";
        score += 1;
        setMessage("짝을 찾았어!");
        timers.push(window.setTimeout(() => {
          first.open = false;
          second.open = false;
          lockInput = false;
        }, 260));
      } else {
        setMessage("괜찮아. 잠깐 보여줄게.");
        timers.push(window.setTimeout(() => {
          closeCard(first);
          closeCard(second);
          lockInput = false;
        }, 760));
      }
    },
    finish() {
      return { score, maxScore: config.pairCount };
    },
    destroy() {
      for (const timer of timers) window.clearTimeout(timer);
      timers.length = 0;
      stageElement?.classList.remove("memory-cards-stage");
      stageElement = null;
      messageElement = null;
    },
    getProgress() {
      return { score, maxScore: config.pairCount, done: score >= config.pairCount };
    }
  };

  function openCard(card) {
    card.open = true;
    if (!card.element) return;
    card.element.dataset.cardState = "open";
    card.element.setAttribute("aria-label", `${card.value.label} 카드`);
    card.element.replaceChildren(createSvgIcon(card.value.icon, "card-icon card-icon--face"));
    card.element.classList.add("is-open");
  }

  function closeCard(card) {
    card.open = false;
    if (!card.element || card.matched) return;
    card.element.dataset.cardState = "closed";
    card.element.setAttribute("aria-label", "뒤집힌 카드");
    card.element.replaceChildren(createSvgIcon("cardBack", "card-icon"));
    card.element.classList.remove("is-open");
  }

  function setMessage(text) {
    if (messageElement) messageElement.textContent = text;
  }
}

function createDeck(pairCount) {
  const pairs = CARD_POOL.slice(0, pairCount).flatMap((value) => [{ value }, { value }]);
  return shuffle(pairs).map((card, id) => ({ id, value: card.value, open: false, matched: false, element: null }));
}

function shuffle(items) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = (index * 3 + 1) % (index + 1);
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

function createNode(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}
