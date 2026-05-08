import { createSvgIcon, getMinigameDifficulty } from "./minigameArt.js";

const CLUE_SETS = [
  [
    { id: "leaf", icon: "foodLeaf", label: "잎사귀 조각", x: 22, y: 34 },
    { id: "spark", icon: "sparkle", label: "반짝 단서", x: 74, y: 29 },
    { id: "paw", icon: "paw", label: "발자국", x: 47, y: 53 },
    { id: "feather", icon: "feather", label: "깃털", x: 28, y: 76 },
    { id: "stone", icon: "stone", label: "돌멩이", x: 70, y: 72 },
    { id: "seed", icon: "seed", label: "씨앗", x: 52, y: 82 }
  ],
  [
    { id: "spark", icon: "sparkle", label: "반짝 단서", x: 28, y: 31 },
    { id: "paw", icon: "paw", label: "발자국", x: 72, y: 36 },
    { id: "leaf", icon: "foodLeaf", label: "잎사귀 조각", x: 42, y: 62 },
    { id: "stone", icon: "stone", label: "돌멩이", x: 22, y: 75 },
    { id: "feather", icon: "feather", label: "깃털", x: 76, y: 73 },
    { id: "water", icon: "water", label: "물방울", x: 56, y: 48 }
  ]
];

const DIFFICULTY = {
  easy: { clueCount: 5, hitRadius: 34 },
  normal: { clueCount: 5, hitRadius: 30 },
  advanced: { clueCount: 6, hitRadius: 28 }
};

export function createClueFindGame(context = {}) {
  const config = DIFFICULTY[getMinigameDifficulty(context)] ?? DIFFICULTY.easy;
  let stageElement = null;
  let fieldElement = null;
  let messageElement = null;
  let score = 0;
  const clues = pickClueSet(context, config.clueCount).map((clue) => ({ ...clue, found: false, element: null }));

  return {
    id: "clueFind",
    setup(nextStageElement) {
      stageElement = nextStageElement;
      stageElement.replaceChildren();
      stageElement.classList.add("clue-find-stage");

      fieldElement = createNode("div", "clue-find-field");
      fieldElement.dataset.playfield = "true";
      messageElement = createNode("div", "clue-find-message");
      messageElement.textContent = "반짝이는 단서를 천천히 찾아봐!";
      fieldElement.append(messageElement);

      for (const clue of clues) {
        const clueElement = createNode("button", "hidden-clue");
        clueElement.type = "button";
        clueElement.dataset.clueId = clue.id;
        clueElement.dataset.clueLabel = clue.label;
        clueElement.dataset.clueFound = "false";
        clueElement.setAttribute("aria-label", clue.label);
        clueElement.style.left = `${clue.x}%`;
        clueElement.style.top = `${clue.y}%`;
        const glow = createNode("span", "hidden-clue__glow");
        glow.setAttribute("aria-hidden", "true");
        clueElement.append(glow, createSvgIcon(clue.icon, "clue-icon"));
        clue.element = clueElement;
        fieldElement.append(clueElement);
      }

      stageElement.append(fieldElement);
    },
    update() {},
    handleInput(event) {
      if (event.type !== "pointerdown") return;

      const clue = findClue(event);
      if (!clue || clue.found) {
        setMessage("여긴 아닌가 봐. 다른 곳도 살펴보자!");
        return;
      }

      clue.found = true;
      clue.element?.classList.add("is-found");
      if (clue.element) {
        clue.element.dataset.clueFound = "true";
        clue.element.setAttribute("aria-label", `${clue.label} 찾음`);
      }
      score += 1;
      setMessage(score >= clues.length ? "비밀 단서를 모두 찾았어!" : `${clue.label}을 찾았어!`);
    },
    finish() {
      return { score, maxScore: clues.length };
    },
    destroy() {
      stageElement?.classList.remove("clue-find-stage");
      stageElement = null;
      fieldElement = null;
      messageElement = null;
    },
    getProgress() {
      return { score, maxScore: clues.length, done: score >= clues.length };
    }
  };

  function findClue(event) {
    return clues.find((clue) => {
      if (clue.found) return false;
      const x = event.width * (clue.x / 100);
      const y = event.height * (clue.y / 100);
      return Math.hypot(event.x - x, event.y - y) <= config.hitRadius;
    });
  }

  function setMessage(text) {
    if (messageElement) messageElement.textContent = text;
  }
}

function pickClueSet(context, clueCount) {
  const played = context?.run?.minigames?.playedTotal ?? 0;
  return CLUE_SETS[played % CLUE_SETS.length].slice(0, clueCount);
}

function createNode(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}
