export const MINIGAMES = [
  {
    id: "foodCatch",
    name: "냠냠 먹이 받기",
    instruction: "바구니로 먹이를 받아 봐!",
    visualHint: "맛있는 것만 쏙 받아 줘!",
    sourceAction: "feed",
    primaryStat: "hunger",
    primaryStatLabel: "배부름",
    trait: "gourmet",
    durationSec: 20
  },
  {
    id: "starFollow",
    name: "통통 별 따라가기",
    instruction: "반짝이는 순서대로 눌러 봐!",
    visualHint: "빛난 별을 잘 보고 기억해 둬!",
    sourceAction: "play",
    primaryStat: "happiness",
    primaryStatLabel: "즐거움",
    trait: "play",
    durationSec: 20
  },
  {
    id: "bubbleWash",
    name: "뽀득뽀득 거품 씻기",
    instruction: "거품을 문질러서 없애 봐!",
    visualHint: "거품 위를 쓱쓱 문질러 줘!",
    sourceAction: "wash",
    primaryStat: "cleanliness",
    primaryStatLabel: "깨끗함",
    trait: "clean",
    durationSec: 15
  },
  {
    id: "blanketSet",
    name: "포근포근 이불 덮기",
    instruction: "물건들을 포근한 자리로 옮겨 줘!",
    visualHint: "가까이 놓으면 착 붙어요.",
    sourceAction: "sleep",
    primaryStat: "energy",
    primaryStatLabel: "기운",
    trait: "sleep",
    durationSec: 15
  },
  {
    id: "memoryCards",
    name: "알록달록 기억 카드",
    instruction: "같은 그림 두 장을 찾아 봐!",
    visualHint: "카드 두 장을 차례로 열어 봐!",
    sourceAction: "play",
    primaryStat: "curiosity",
    primaryStatLabel: "호기심",
    trait: "wisdom",
    durationSec: 25
  },
  {
    id: "cloudJump",
    name: "두둥실 구름 점프",
    instruction: "초록빛 칸일 때 눌러!",
    visualHint: "초록 구간이 보이면 점프해!",
    sourceAction: "play",
    primaryStat: "happiness",
    primaryStatLabel: "즐거움",
    trait: "rhythm",
    durationSec: 20
  },
  {
    id: "seedCare",
    name: "반짝 씨앗 돌보기",
    instruction: "씨앗, 흙, 물 순서를 맞혀 봐!",
    visualHint: "보이는 순서대로 천천히 눌러 줘!",
    sourceAction: "feed",
    primaryStat: "affection",
    primaryStatLabel: "친밀함",
    trait: "care",
    durationSec: 25
  },
  {
    id: "clueFind",
    name: "비밀 발자국 찾기",
    instruction: "숨어 있는 단서를 찾아 봐!",
    visualHint: "반짝이는 흔적을 눌러 봐!",
    sourceAction: "explore",
    primaryStat: "curiosity",
    primaryStatLabel: "호기심",
    trait: "rare",
    durationSec: 30
  }
];

export function getMinigameById(id) {
  return MINIGAMES.find((game) => game.id === id);
}

export function getRecommendedMinigame(run) {
  const stats = run?.stats ?? {};
  if ((stats.hunger ?? 100) < 40) return getMinigameById("foodCatch");
  if ((stats.happiness ?? 100) < 40) return getMinigameById("starFollow");
  if ((stats.cleanliness ?? 100) < 40) return getMinigameById("bubbleWash");
  if ((stats.energy ?? 100) < 40) return getMinigameById("blanketSet");
  if ((stats.curiosity ?? 100) < 30) return getMinigameById("memoryCards");
  return getMinigameById("seedCare");
}
