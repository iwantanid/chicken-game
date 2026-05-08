import { createSvgIcon, getMinigameDifficulty } from "./minigameArt.js";

const MAX_JUMPS = 8;
const DIFFICULTY = {
  easy: { speed: 0.00024, zoneWidth: 0.48, amberPadding: 0.12 },
  normal: { speed: 0.00032, zoneWidth: 0.36, amberPadding: 0.1 },
  advanced: { speed: 0.00042, zoneWidth: 0.28, amberPadding: 0.08 }
};
const ZONE_CENTERS = [0.5, 0.38, 0.62, 0.44, 0.56, 0.34, 0.66, 0.5];

export function createCloudJumpGame(context = {}) {
  const config = DIFFICULTY[getMinigameDifficulty(context)] ?? DIFFICULTY.easy;
  let stageElement = null;
  let markerElement = null;
  let zoneElement = null;
  let amberZoneElement = null;
  let messageElement = null;
  let tapArea = null;
  let score = 0;
  let attempts = 0;
  let phase = 0;
  let markerPosition = 0;
  const timers = [];

  return {
    id: "cloudJump",
    setup(nextStageElement) {
      stageElement = nextStageElement;
      stageElement.replaceChildren();
      stageElement.classList.add("cloud-jump-stage");

      const field = createNode("div", "cloud-jump-field");
      field.dataset.playfield = "true";
      messageElement = createNode("div", "cloud-jump-message");
      messageElement.textContent = "초록 구간에 오면 점프 버튼을 눌러!";

      const track = createNode("div", "timing-track");
      amberZoneElement = createNode("div", "timing-zone timing-zone--amber");
      amberZoneElement.setAttribute("aria-hidden", "true");
      zoneElement = createNode("div", "timing-zone");
      zoneElement.dataset.timingZone = "true";
      zoneElement.setAttribute("aria-hidden", "true");

      markerElement = createNode("div", "timing-marker");
      markerElement.dataset.timingMarker = "true";
      markerElement.dataset.markerState = "idle";
      markerElement.setAttribute("aria-label", "구름 친구");
      markerElement.append(createSvgIcon("cloud", "cloud-marker-icon"));
      track.append(amberZoneElement, zoneElement, markerElement);

      tapArea = createNode("button", "cloud-tap-area");
      tapArea.type = "button";
      tapArea.dataset.cloudTapArea = "true";
      tapArea.setAttribute("aria-label", "점프 버튼");
      tapArea.append(
        createSvgIcon("cloud", "cloud-platform-icon"),
        createNode("span", "cloud-tap-area__label")
      );
      tapArea.querySelector(".cloud-tap-area__label").textContent = "점프!";

      field.append(messageElement, track, tapArea);
      stageElement.append(field);
      updateZone();
      updateMarker();
    },
    update(deltaMs) {
      phase = (phase + deltaMs * config.speed) % 2;
      markerPosition = phase <= 1 ? phase : 2 - phase;
      updateMarker();
    },
    handleInput(event) {
      if (event.type !== "pointerdown" || attempts >= MAX_JUMPS) return;
      const target = event.target instanceof Element ? event.target.closest("[data-cloud-tap-area], .timing-track") : null;
      if (!target) return;

      const zone = getCurrentZone();
      const success = markerPosition >= zone.start && markerPosition <= zone.end;
      const okay = !success && markerPosition >= zone.amberStart && markerPosition <= zone.amberEnd;
      attempts += 1;

      tapArea?.classList.add("is-pressed");
      timers.push(window.setTimeout(() => tapArea?.classList.remove("is-pressed"), 260));

      if (success) {
        score += 1;
        stageElement?.classList.add("is-cloud-success");
        setMessage("맞았어! 구름 위로 통통 뛰었어!");
      } else if (okay) {
        stageElement?.classList.add("is-cloud-try");
        setMessage("아깝다! 다음 초록빛을 노려보자.");
      } else {
        stageElement?.classList.add("is-cloud-try");
        setMessage("괜찮아. 다음 구름을 기다려 보자.");
      }

      timers.push(window.setTimeout(() => {
        stageElement?.classList.remove("is-cloud-success", "is-cloud-try");
      }, 320));
      updateZone();
    },
    finish() {
      return { score, maxScore: MAX_JUMPS };
    },
    destroy() {
      for (const timer of timers) window.clearTimeout(timer);
      timers.length = 0;
      stageElement?.classList.remove("cloud-jump-stage", "is-cloud-success", "is-cloud-try");
      stageElement = null;
      markerElement = null;
      zoneElement = null;
      amberZoneElement = null;
      messageElement = null;
      tapArea = null;
    },
    getProgress() {
      return { score, maxScore: MAX_JUMPS, done: attempts >= MAX_JUMPS };
    }
  };

  function updateZone() {
    if (!zoneElement) return;
    const zone = getCurrentZone();
    zoneElement.style.left = `${zone.start * 100}%`;
    zoneElement.style.width = `${(zone.end - zone.start) * 100}%`;
    if (amberZoneElement) {
      amberZoneElement.style.left = `${zone.amberStart * 100}%`;
      amberZoneElement.style.width = `${(zone.amberEnd - zone.amberStart) * 100}%`;
    }
  }

  function updateMarker() {
    if (!markerElement) return;
    markerElement.style.left = `${markerPosition * 100}%`;
  }

  function setMessage(text) {
    if (messageElement) messageElement.textContent = `${text} (${attempts}/${MAX_JUMPS})`;
  }

  function getCurrentZone() {
    const center = ZONE_CENTERS[attempts % ZONE_CENTERS.length];
    const half = config.zoneWidth / 2;
    const start = clamp(center - half, 0.04, 0.92);
    const end = clamp(center + half, 0.08, 0.96);
    return {
      start,
      end,
      amberStart: clamp(start - config.amberPadding, 0, 1),
      amberEnd: clamp(end + config.amberPadding, 0, 1)
    };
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
