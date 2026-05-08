import { createSvgIcon, getMinigameDifficulty } from "./minigameArt.js";

const STEPS = {
  seed: { id: "seed", label: "씨앗", icon: "seed" },
  soil: { id: "soil", label: "흙", icon: "soil" },
  water: { id: "water", label: "물", icon: "water" },
  sun: { id: "sun", label: "햇빛", icon: "sun" },
  sprout: { id: "sprout", label: "새싹", icon: "sprout" }
};

const ROUND_SEQUENCES = {
  easy: [["seed", "soil", "water"], ["seed", "soil", "water", "sun"], ["seed", "soil", "water", "sun"]],
  normal: [["seed", "soil", "water"], ["seed", "soil", "water", "sun"], ["seed", "soil", "water", "sun", "sprout"]],
  advanced: [["seed", "soil", "water", "sun"], ["seed", "soil", "water", "sun", "sprout"], ["soil", "seed", "water", "sun", "sprout"]]
};

export function createSeedCareGame(context = {}) {
  const roundSequences = ROUND_SEQUENCES[getMinigameDifficulty(context)] ?? ROUND_SEQUENCES.easy;
  let stageElement = null;
  let messageElement = null;
  let sequenceElement = null;
  let optionsElement = null;
  let score = 0;
  let stepIndex = 0;
  let locked = false;
  const stepElements = [];
  const timers = [];

  return {
    id: "seedCare",
    setup(nextStageElement) {
      stageElement = nextStageElement;
      stageElement.replaceChildren();
      stageElement.classList.add("seed-care-stage");

      const field = createNode("div", "seed-care-field");
      field.dataset.playfield = "true";

      messageElement = createNode("div", "seed-care-message");
      messageElement.textContent = "보이는 순서대로 천천히 눌러줘!";

      sequenceElement = createNode("div", "seed-sequence");
      optionsElement = createNode("div", "seed-option-grid");

      field.append(messageElement, sequenceElement, optionsElement);
      stageElement.append(field);
      renderRound();
    },
    update() {},
    handleInput(event) {
      if (event.type !== "pointerdown" || locked || score >= roundSequences.length) return;
      const button = event.target instanceof Element ? event.target.closest("[data-seed-action]") : null;
      if (!button) return;

      const sequence = getCurrentSequence();
      const expected = STEPS[sequence[stepIndex]];
      if (button.dataset.seedAction !== expected.id) {
        button.classList.add("is-soft-wrong");
        button.dataset.seedState = "wrong";
        setMessage(`${expected.label} 차례야. 다시 골라봐!`);
        timers.push(window.setTimeout(() => {
          button.classList.remove("is-soft-wrong");
          if (button.dataset.seedState === "wrong") button.dataset.seedState = "idle";
        }, 340));
        return;
      }

      stepElements[stepIndex]?.classList.add("is-complete");
      if (stepElements[stepIndex]) stepElements[stepIndex].dataset.seedStepState = "done";
      button.classList.add("is-picked");
      button.dataset.seedState = "picked";
      timers.push(window.setTimeout(() => {
        button.classList.remove("is-picked");
        if (button.dataset.seedState === "picked") button.dataset.seedState = "idle";
      }, 260));
      stepIndex += 1;

      if (stepIndex < sequence.length) {
        setMessage(`좋아! 다음은 ${STEPS[sequence[stepIndex]].label}.`);
        refreshSteps();
        return;
      }

      score += 1;
      locked = true;
      setMessage(`새싹이 반짝 자랐어! (${score}/${roundSequences.length})`);
      timers.push(window.setTimeout(() => {
        stepIndex = 0;
        locked = false;
        renderRound();
      }, 760));
    },
    finish() {
      return { score, maxScore: roundSequences.length };
    },
    destroy() {
      for (const timer of timers) window.clearTimeout(timer);
      timers.length = 0;
      stageElement?.classList.remove("seed-care-stage");
      stageElement = null;
      messageElement = null;
      sequenceElement = null;
      optionsElement = null;
      stepElements.length = 0;
    },
    getProgress() {
      return { score, maxScore: roundSequences.length, done: score >= roundSequences.length };
    }
  };

  function renderRound() {
    if (!sequenceElement || !optionsElement) return;
    sequenceElement.replaceChildren();
    optionsElement.replaceChildren();
    stepElements.length = 0;
    const sequence = getCurrentSequence();

    sequence.forEach((stepId, index) => {
      const step = STEPS[stepId];
      const stepNode = createNode("div", "seed-step");
      stepNode.dataset.seedStep = step.id;
      stepNode.dataset.seedStepState = "pending";
      stepNode.setAttribute("aria-label", `${index + 1}번째 ${step.label}`);
      stepNode.append(createSvgIcon(step.icon, "seed-icon"));
      stepElements.push(stepNode);
      sequenceElement.append(stepNode);
    });

    for (const stepId of getOptionOrder(sequence)) {
      const step = STEPS[stepId];
      const button = createNode("button", "seed-option");
      button.type = "button";
      button.dataset.seedAction = step.id;
      button.dataset.seedState = "idle";
      button.setAttribute("aria-label", `${step.label} 선택`);
      button.append(createSvgIcon(step.icon, "seed-icon"));
      optionsElement.append(button);
    }

    refreshSteps();
  }

  function refreshSteps() {
    stepElements.forEach((element, index) => {
      const state = index < stepIndex ? "done" : index === stepIndex && !element.classList.contains("is-complete") ? "current" : "pending";
      element.classList.toggle("is-current", state === "current");
      element.dataset.seedStepState = state;
    });
  }

  function getCurrentSequence() {
    return roundSequences[Math.min(score, roundSequences.length - 1)];
  }

  function getOptionOrder(sequence) {
    return [...new Set([...sequence, "sprout", "sun", "water", "soil", "seed"])].slice(0, 5);
  }

  function setMessage(text) {
    if (messageElement) messageElement.textContent = text;
  }
}

function createNode(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}
