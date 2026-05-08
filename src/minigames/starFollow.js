import { createSvgIcon, getMinigameDifficulty } from "./minigameArt.js";

const STAR_POSITIONS = [
  { x: 18, y: 42 },
  { x: 50, y: 34 },
  { x: 82, y: 42 },
  { x: 28, y: 66 },
  { x: 72, y: 66 },
  { x: 15, y: 78 },
  { x: 85, y: 78 }
];

const DIFFICULTY = {
  easy: { startCount: 3, maxCount: 5, showMs: 650 },
  normal: { startCount: 3, maxCount: 6, showMs: 520 },
  advanced: { startCount: 4, maxCount: 7, showMs: 390 }
};

export function createStarFollowGame(context = {}) {
  const config = DIFFICULTY[getMinigameDifficulty(context)] ?? DIFFICULTY.easy;
  const roundSequences = createRoundSequences(config);
  let stageElement = null;
  let fieldElement = null;
  let messageElement = null;
  let score = 0;
  let roundIndex = 0;
  let inputIndex = 0;
  let showing = false;
  const buttons = [];
  const timers = [];

  return {
    id: "starFollow",
    setup(nextStageElement) {
      stageElement = nextStageElement;
      stageElement.replaceChildren();
      stageElement.classList.add("star-follow-stage");

      fieldElement = createNode("div", "star-field");
      fieldElement.dataset.playfield = "true";

      messageElement = createNode("div", "star-message");
      fieldElement.append(messageElement);

      STAR_POSITIONS.slice(0, config.maxCount).forEach((position, index) => {
        const button = createNode("button", "star-button");
        button.type = "button";
        button.dataset.starIndex = String(index);
        button.dataset.starLabel = `별 ${index + 1}`;
        button.dataset.starState = "idle";
        button.setAttribute("aria-label", `별 ${index + 1}`);
        button.append(createSvgIcon("star", "star-icon"));
        button.style.left = `${position.x}%`;
        button.style.top = `${position.y}%`;
        buttons.push(button);
        fieldElement.append(button);
      });

      stageElement.append(fieldElement);
      requestAnimationFrame(() => startRound());
    },
    update() {},
    handleInput(event) {
      if (event.type !== "pointerdown" || showing || score >= roundSequences.length) return;
      const button = event.target instanceof Element ? event.target.closest("[data-star-index]") : null;
      if (!button) return;

      const selectedIndex = Number(button.dataset.starIndex);
      const sequence = roundSequences[roundIndex];
      if (selectedIndex === sequence[inputIndex]) {
        flashButton(selectedIndex, "is-tapped");
        inputIndex += 1;
        setMessage("맞았어! 다음 별도 따라가 보자.");
        if (inputIndex >= sequence.length) {
          score += 1;
          roundIndex += 1;
          inputIndex = 0;
          if (score >= roundSequences.length) {
            setMessage("별 순서를 모두 기억했어!");
          } else {
            showing = true;
            setMessage("좋아! 다음 순서를 보여줄게.");
            timers.push(window.setTimeout(startRound, 650));
          }
        }
        return;
      }

      inputIndex = 0;
      showing = true;
      setMessage("괜찮아. 같은 라운드를 다시 보여줄게.");
      timers.push(window.setTimeout(startRound, 650));
    },
    finish() {
      return { score, maxScore: roundSequences.length };
    },
    destroy() {
      resetRoundTimers();
      stageElement?.classList.remove("star-follow-stage");
      stageElement = null;
      fieldElement = null;
      messageElement = null;
      buttons.length = 0;
    },
    getProgress() {
      return { score, maxScore: roundSequences.length, done: score >= roundSequences.length };
    }
  };

  function startRound() {
    if (!stageElement || score >= roundSequences.length) return;
    resetRoundTimers();
    showing = true;
    inputIndex = 0;
    setMessage("빛나는 순서를 잘 기억해 봐.");
    const sequence = roundSequences[roundIndex];

    sequence.forEach((starIndex, order) => {
      timers.push(window.setTimeout(() => flashButton(starIndex, "is-showing"), 260 + order * config.showMs));
    });
    timers.push(window.setTimeout(() => {
      showing = false;
      setMessage("이제 본 순서대로 눌러줘!");
    }, config.showMs * sequence.length + 420));
  }

  function flashButton(index, className) {
    const button = buttons[index];
    if (!button) return;
    button.classList.add(className);
    button.dataset.starState = className === "is-showing" ? "showing" : "tapped";
    timers.push(window.setTimeout(() => {
      button.classList.remove(className);
      button.dataset.starState = "idle";
    }, className === "is-showing" ? 420 : 300));
  }

  function resetRoundTimers() {
    for (const timer of timers) window.clearTimeout(timer);
    timers.length = 0;
    for (const button of buttons) {
      button.classList.remove("is-showing", "is-tapped");
      button.dataset.starState = "idle";
    }
  }

  function setMessage(text) {
    if (messageElement) messageElement.textContent = text;
  }
}

function createRoundSequences(config) {
  return Array.from({ length: 4 }, (_, round) => {
    const count = Math.min(config.maxCount, config.startCount + round);
    return Array.from({ length: count }, (__, step) => (step * 2 + round) % config.maxCount);
  });
}

function createNode(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}
