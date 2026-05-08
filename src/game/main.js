import * as Phaser from "../../node_modules/phaser/dist/phaser.esm.js";
import {
  STICKER_DEFS,
  applyProgressEvent,
  clearNewStickerFlags,
  createDefaultProgressState,
  deriveEvolutionPreview,
  describeEvolutionPreviewResult,
  getPromiseGoalTitle,
  getPromiseStatus,
  getStickerAlbumSummary,
  getStickerDefinition,
  normalizeProgressState,
  refreshDailyPromise,
  startRunState
} from "./progression.js";

const WIDTH = 390;
const HEIGHT = 844;
const STORAGE_KEY = "chicken-game-save-v3-phaser";

const statLabels = {
  hunger: "배부름",
  happiness: "즐거움",
  cleanliness: "깨끗함",
  energy: "기운",
  curiosity: "호기심",
  affection: "친밀함"
};

const eggs = [
  { id: "egg_leaf", name: "초록잎 알", theme: "leaf", tint: 0x8fcf4f, file: "assets/png/eggs/egg_leaf.png" },
  { id: "egg_drop", name: "물방울 알", theme: "drop", tint: 0x5bbde8, file: "assets/png/eggs/egg_drop.png" },
  { id: "egg_spark", name: "반짝별 알", theme: "spark", tint: 0xf5c84c, file: "assets/png/eggs/egg_spark.png" },
  { id: "egg_flame", name: "불꽃 알", theme: "flame", tint: 0xf08b42, file: "assets/png/eggs/egg_flame.png" },
  { id: "egg_cloud", name: "구름 알", theme: "cloud", tint: 0x9ed7ee, file: "assets/png/eggs/egg_cloud.png" },
  { id: "egg_moon", name: "달빛 알", theme: "moon", tint: 0x6e95d8, file: "assets/png/eggs/egg_moon.png" },
  { id: "egg_stone", name: "조약돌 알", theme: "stone", tint: 0xa4b098, file: "assets/png/eggs/egg_stone.png" },
  { id: "egg_berry", name: "열매 알", theme: "berry", tint: 0xe06d92, file: "assets/png/eggs/egg_berry.png" }
];

const minigames = [
  { id: "foodCatch", name: "냠냠 먹이 받기", short: "먹이", icon: "minigame_food_catch", field: "playfield_food_catch", stat: "hunger", goal: 12 },
  { id: "bubbleWash", name: "뽀득뽀득 거품 씻기", short: "거품", icon: "minigame_bubble_wash", field: "playfield_bubble_wash", stat: "cleanliness", goal: 6 },
  { id: "blanketSet", name: "포근포근 이불 덮기", short: "이불", icon: "minigame_blanket_set", field: "playfield_blanket_set", stat: "energy", goal: 5 },
  { id: "starFollow", name: "통통 별 따라가기", short: "별길", icon: "minigame_star_follow", field: "playfield_star_follow", stat: "happiness", goal: 5 },
  { id: "memoryCards", name: "알록달록 기억 카드", short: "기억", icon: "minigame_memory_cards", field: "playfield_memory_cards", stat: "curiosity", goal: 4 },
  { id: "cloudJump", name: "두둥실 구름 점프", short: "구름", icon: "minigame_cloud_jump", field: "playfield_cloud_jump", stat: "happiness", goal: 8 },
  { id: "seedCare", name: "반짝 씨앗 돌보기", short: "씨앗", icon: "minigame_seed_care", field: "playfield_seed_care", stat: "affection", goal: 3 },
  { id: "clueFind", name: "비밀 발자국 찾기", short: "단서", icon: "minigame_clue_find", field: "playfield_clue_find", stat: "curiosity", goal: 5 }
];

const minigameBadgeSkins = [
  "miniBadgeGreen",
  "miniBadgeAqua",
  "miniBadgeYellow",
  "miniBadgePeach",
  "miniBadgeSky",
  "miniBadgeLavender",
  "miniBadgeMint",
  "miniBadgePink"
];

const alphaBoundsCache = new Map();
const CARE_EFFECT_TIME_SCALE = 1.3;

const careReactionBaseLines = {
  feed: [
    "냠냠, 더 반짝나!",
    "한입에 힘이 났어!",
    "배가 통통 웃어!",
    "맛있는 냄새 최고!",
    "또 먹고 싶어!",
    "꼬르륵 끝!",
    "작은 힘이 솟아!",
    "입가가 반짝!",
    "고마워, 든든해!",
    "맛있어서 방긋!",
    "오늘도 냠냠 성공!",
    "배부른 춤 출래!"
  ],
  play: [
    "우와, 더 놀자!",
    "통통 뛰면 신나!",
    "별처럼 슝!",
    "웃음이 톡톡!",
    "나 잡아 봐!",
    "마음이 팔짝!",
    "빙글빙글 좋아!",
    "재미가 반짝!",
    "한 번 더 뛰자!",
    "신나는 소리!",
    "기분이 쑥쑥!",
    "놀이왕 됐어!"
  ],
  wash: [
    "뽀득뽀득 좋아!",
    "거품이 포근해!",
    "반짝 얼굴 완성!",
    "깨끗해서 상쾌해!",
    "물방울이 간질!",
    "반짝 냄새 솔솔!",
    "먼지가 안녕!",
    "샤워 후 방긋!",
    "보송보송해!",
    "깨끗한 춤 출래!",
    "반짝반짝 나야!",
    "거품 친구 안녕!"
  ],
  sleep: [
    "포근해서 좋아!",
    "꿈길로 살금!",
    "졸린 눈 반짝!",
    "이불 속이 최고!",
    "조용히 쉬어 볼래!",
    "꿈에서 만나!",
    "에너지가 차곡!",
    "잠깐 눈 감을게!",
    "달빛이 토닥!",
    "포근포근 충전!",
    "좋은 꿈 꿀래!",
    "스르르 행복해!"
  ]
};

const careThemeLines = {
  leaf: {
    feed: ["잎사귀 간식 최고!", "초록 힘이 쑥!", "새싹 배가 방긋!"],
    play: ["잎이 팔랑팔랑!", "바람 타고 슝!", "초록 춤 시작!"],
    wash: ["잎맥까지 반짝!", "새싹 샤워 끝!", "초록빛이 맑아!"],
    sleep: ["잎담요가 포근!", "숲꿈 꾸러 갈래!", "새싹이 쉬는 중!"]
  },
  drop: {
    feed: ["물방울이 꿀꺽!", "촉촉 힘 충전!", "파란 배가 통통!"],
    play: ["물방울 통통!", "첨벙 놀이 좋아!", "파도처럼 슝!"],
    wash: ["물결처럼 맑아!", "방울방울 반짝!", "촉촉하게 깨끗!"],
    sleep: ["잔물결 꿈꿀래!", "물방울 코오!", "촉촉 이불 좋아!"]
  },
  spark: {
    feed: ["별가루 맛있어!", "반짝 힘이 톡!", "별빛 배가 든든!"],
    play: ["별똥별처럼 슝!", "반짝 놀이 시작!", "별길을 뛰어!"],
    wash: ["별빛까지 반짝!", "먼지 별 안녕!", "반짝반짝 완성!"],
    sleep: ["별꿈 꾸러 갈래!", "달빛 이불 좋아!", "반짝 잠이 와!"]
  },
  flame: {
    feed: ["따끈 힘이 활활!", "불꽃 간식 냠!", "마음이 따뜻해!"],
    play: ["불꽃처럼 폴짝!", "따끈따끈 신나!", "활활 웃음꽃!"],
    wash: ["따뜻하게 뽀득!", "불꽃도 깨끗!", "반짝 열기 솔솔!"],
    sleep: ["따뜻한 꿈 속으로!", "불씨가 쉬는 중!", "포근하게 사르르!"]
  },
  cloud: {
    feed: ["구름 간식 둥실!", "폭신 배가 통통!", "하늘맛 냠냠!"],
    play: ["구름 위로 폴짝!", "둥실둥실 좋아!", "하늘 산책 가자!"],
    wash: ["구름이 새하얘!", "보송보송 둥실!", "하늘빛이 맑아!"],
    sleep: ["폭신 꿈 꾸러!", "구름 이불 최고!", "둥실 코오!"]
  },
  moon: {
    feed: ["달빛 간식 냠!", "밤하늘 힘 충전!", "달배가 든든!"],
    play: ["달토끼처럼 폴짝!", "달빛 놀이 반짝!", "밤하늘을 슝!"],
    wash: ["달빛처럼 맑아!", "은빛 샤워 끝!", "반짝 달얼굴!"],
    sleep: ["달꿈 꾸러 갈래!", "은빛 이불 포근!", "조용히 코오!"]
  },
  stone: {
    feed: ["돌멩이 힘 꽉!", "단단하게 냠냠!", "배가 든든 바위!"],
    play: ["데굴데굴 신나!", "작은 바위 폴짝!", "단단 춤 시작!"],
    wash: ["조약돌 반짝!", "먼지 쓱싹 끝!", "매끈매끈 좋아!"],
    sleep: ["바위처럼 푹!", "조용히 단잠!", "따뜻한 돌잠!"]
  },
  berry: {
    feed: ["열매 간식 냠!", "달콤 힘이 팡!", "상큼 배가 방긋!"],
    play: ["열매처럼 통통!", "달콤 놀이 좋아!", "상큼하게 폴짝!"],
    wash: ["열매빛 반짝!", "상큼하게 뽀득!", "달콤 향기 솔솔!"],
    sleep: ["열매꿈 꾸러!", "달콤 이불 좋아!", "상큼하게 코오!"]
  }
};

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgressState();
    return normalizeProgressState(JSON.parse(raw));
  } catch {
    return createDefaultProgressState();
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getAdultCollectionEntries(collection) {
  if (Array.isArray(collection)) {
    return [...new Set(collection.filter((entry) => typeof entry === "string" && entry.length > 0))];
  }
  if (collection && typeof collection === "object" && Array.isArray(collection.discoveredAdults)) {
    return [...new Set(collection.discoveredAdults.filter((entry) => typeof entry === "string" && entry.length > 0))];
  }
  return [];
}

class AudioSystem {
  constructor() {
    this.context = null;
    this.master = null;
    this.bgmStarted = false;
  }

  ensure() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.18;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") this.context.resume();
    this.startBgm();
    return this.context;
  }

  startBgm() {
    if (!this.context || this.bgmStarted) return;
    this.bgmStarted = true;
    const notes = [392, 523.25, 587.33, 523.25, 440, 523.25, 659.25, 587.33];
    let step = 0;
    const playNote = () => {
      if (!this.context) return;
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = step % 2 ? "sine" : "triangle";
      osc.frequency.value = notes[step % notes.length];
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.025, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(gain).connect(this.master);
      osc.start(now);
      osc.stop(now + 1.18);
      step += 1;
      window.setTimeout(playNote, 900);
    };
    playNote();
  }

  tone(freq, duration = 0.12, type = "sine", volume = 0.12, delay = 0) {
    const context = this.ensure();
    if (!context || !this.master) return;
    const now = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  play(name) {
    const patterns = {
      tap: [[520, 0.07, "triangle", 0.08]],
      select: [[440, 0.08, "sine", 0.1], [660, 0.1, "sine", 0.08, 0.06]],
      care: [[523, 0.08, "triangle", 0.1], [784, 0.11, "sine", 0.08, 0.07]],
      pop: [[740, 0.07, "sine", 0.08]],
      success: [[523, 0.08, "triangle", 0.1], [659, 0.09, "triangle", 0.09, 0.07], [784, 0.14, "sine", 0.08, 0.14]],
      hatch: [[392, 0.12, "triangle", 0.1], [523, 0.14, "triangle", 0.09, 0.1], [784, 0.22, "sine", 0.08, 0.22]],
      evolve: [[330, 0.12, "triangle", 0.1], [494, 0.14, "triangle", 0.09, 0.1], [659, 0.16, "sine", 0.08, 0.2], [880, 0.25, "sine", 0.07, 0.32]]
    };
    (patterns[name] ?? patterns.tap).forEach(([freq, duration, type, volume, delay = 0]) => this.tone(freq, duration, type, volume, delay));
  }
}

const audio = new AudioSystem();

function getEgg(id) {
  return eggs.find((egg) => egg.id === id) ?? eggs[0];
}

function childKey(run) {
  const egg = getEgg(run.eggId);
  const style = run.actions.play + run.actions.happiness > run.actions.feed + run.actions.cleanliness ? "play" : "care";
  return `${egg.theme}_child_${style}`;
}

function adultKey(run) {
  const egg = getEgg(run.eggId);
  const style = run.childStyle ?? "care";
  const avg = (run.stats.hunger + run.stats.happiness + run.stats.cleanliness + run.stats.energy) / 4;
  const result = avg > 78 ? (style === "play" ? "wild" : "lovely") : avg > 45 ? "balanced" : "neglect";
  return `${egg.theme}_${style}_adult_${result}`;
}

function careTheme(run) {
  return getEgg(run.eggId).theme;
}

function pickCareReaction(run, action) {
  const theme = careTheme(run);
  const baseLines = careReactionBaseLines[action] ?? [];
  const themeLines = careThemeLines[theme]?.[action] ?? [];
  const pool = [...themeLines, ...baseLines].filter((line) => line.length <= 18);
  if (!pool.length) return "";
  return Phaser.Utils.Array.GetRandom(pool);
}

function newRun(eggId) {
  return {
    eggId,
    stage: "egg",
    stats: { hunger: 72, happiness: 68, cleanliness: 70, energy: 74 },
    actions: { feed: 0, play: 0, wash: 0, sleep: 0, happiness: 0, cleanliness: 0 },
    progress: 0,
    childStyle: "care",
    message: "처음 만났어! 다정하게 돌봐 주자.",
    evolutionPreview: null
  };
}

function samePreview(a, b) {
  return (a?.family ?? "") === (b?.family ?? "") && (a?.text ?? "") === (b?.text ?? "");
}

function buildRewardMessage(baseMessage, goalIds = [], stickerIds = []) {
  const fragments = [];
  if (goalIds.length) {
    fragments.push(`${getPromiseGoalTitle(goalIds[0])} 약속 도장 완료!`);
  }
  if (stickerIds.length) {
    fragments.push(`${getStickerDefinition(stickerIds[0])?.title ?? "새 스티커"} 스티커를 받았어!`);
  }
  return fragments.length ? fragments.join(" ") : baseMessage;
}

class BaseScene extends Phaser.Scene {
  get state() {
    return this.registry.get("state");
  }

  set state(value) {
    this.registry.set("state", value);
    saveState(value);
  }

  fitImage(image, width, height) {
    image.setDisplaySize(width, height);
    image.setData("baseScaleX", image.scaleX);
    image.setData("baseScaleY", image.scaleY);
    return image;
  }

  getCollectionTextureKey(key) {
    if (!key.includes("_adult_")) return key;
    const cutoutKey = `${key}__collectionCutout`;
    if (this.textures.exists(cutoutKey)) return cutoutKey;

    const texture = this.textures.get(key);
    const source = texture?.getSourceImage?.();
    if (!source) return key;
    const width = source.naturalWidth ?? source.width ?? 1;
    const height = source.naturalHeight ?? source.height ?? 1;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(source, 0, 0, width, height);
    const imageData = context.getImageData(0, 0, width, height);
    const data = imageData.data;

    const samples = [
      [0, 0],
      [width - 1, 0],
      [0, height - 1],
      [width - 1, height - 1]
    ];
    const bg = samples.reduce((sum, [x, y]) => {
      const offset = (y * width + x) * 4;
      sum.r += data[offset];
      sum.g += data[offset + 1];
      sum.b += data[offset + 2];
      return sum;
    }, { r: 0, g: 0, b: 0 });
    bg.r /= samples.length;
    bg.g /= samples.length;
    bg.b /= samples.length;

    const looksLikeEdgePaper = (x, y) => {
      const offset = (y * width + x) * 4;
      const alpha = data[offset + 3];
      if (alpha < 24) return true;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const dr = r - bg.r;
      const dg = g - bg.g;
      const db = b - bg.b;
      const dist = dr * dr + dg * dg + db * db;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      return dist < 44 * 44 || (r > 236 && g > 232 && b > 220 && max - min < 38);
    };

    const visited = new Uint8Array(width * height);
    const queue = [];
    const enqueue = (x, y) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return;
      const index = y * width + x;
      if (visited[index] || !looksLikeEdgePaper(x, y)) return;
      visited[index] = 1;
      queue.push(index);
    };
    for (let x = 0; x < width; x += 1) {
      enqueue(x, 0);
      enqueue(x, height - 1);
    }
    for (let y = 0; y < height; y += 1) {
      enqueue(0, y);
      enqueue(width - 1, y);
    }

    while (queue.length) {
      const index = queue.shift();
      const x = index % width;
      const y = Math.floor(index / width);
      data[index * 4 + 3] = 0;
      enqueue(x + 1, y);
      enqueue(x - 1, y);
      enqueue(x, y + 1);
      enqueue(x, y - 1);
    }

    context.putImageData(imageData, 0, 0);
    this.textures.addCanvas(cutoutKey, canvas);
    return cutoutKey;
  }

  getAlphaBounds(key, padding = 8) {
    const cacheKey = `${key}:${padding}`;
    if (alphaBoundsCache.has(cacheKey)) return alphaBoundsCache.get(cacheKey);
    const texture = this.textures.get(key);
    const source = texture?.getSourceImage?.();
    if (!source) {
      const fallback = { x: 0, y: 0, width: 1, height: 1 };
      alphaBoundsCache.set(cacheKey, fallback);
      return fallback;
    }
    const width = source.naturalWidth ?? source.width ?? 1;
    const height = source.naturalHeight ?? source.height ?? 1;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(source, 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height).data;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (data[(y * width + x) * 4 + 3] > 18) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    let result = maxX >= 0 ? {
      x: Math.max(0, minX - padding),
      y: Math.max(0, minY - padding),
      width: Math.min(width, maxX + padding + 1) - Math.max(0, minX - padding),
      height: Math.min(height, maxY + padding + 1) - Math.max(0, minY - padding)
    } : { x: 0, y: 0, width, height };
    if (key.includes("_adult_")) {
      const centerX = result.x + result.width / 2;
      const centerY = result.y + result.height / 2;
      const minWidth = Math.floor(width * 0.42);
      const minHeight = Math.floor(height * 0.50);
      if (result.width < minWidth) {
        result.x = Math.max(0, Math.round(centerX - minWidth / 2));
        result.width = Math.min(width - result.x, minWidth);
      }
      if (result.height < minHeight) {
        result.y = Math.max(0, Math.round(centerY - minHeight / 2));
        result.height = Math.min(height - result.y, minHeight);
      }
    }
    alphaBoundsCache.set(cacheKey, result);
    return result;
  }

  addTrimmedImage(x, y, key, targetWidth, targetHeight, padding = 8) {
    const bounds = this.getAlphaBounds(key, padding);
    const texture = this.textures.get(key);
    const source = texture?.getSourceImage?.();
    const sourceWidth = source?.naturalWidth ?? source?.width ?? bounds.width;
    const sourceHeight = source?.naturalHeight ?? source?.height ?? bounds.height;
    const scale = Math.min(targetWidth / bounds.width, targetHeight / bounds.height);
    const alphaCenterX = bounds.x + bounds.width / 2;
    const alphaCenterY = bounds.y + bounds.height / 2;
    const offsetX = (alphaCenterX - sourceWidth / 2) * scale;
    const offsetY = (alphaCenterY - sourceHeight / 2) * scale;
    const image = this.add.image(x - offsetX, y - offsetY, key);
    image.setDisplaySize(sourceWidth * scale, sourceHeight * scale);
    image.setData("baseScaleX", image.scaleX);
    image.setData("baseScaleY", image.scaleY);
    return image;
  }

  addCharacterImage(x, y, key, width, height) {
    const isCloud = key.includes("cloud");
    const isAdult = key.includes("_adult_");
    if (isCloud) {
      this.add.ellipse(x, y + height * 0.34, width * (isAdult ? 0.58 : 0.72), height * 0.16, 0x5dbed8, isAdult ? 0.14 : 0.28);
    }
    if (isAdult) {
      const support = this.fitImage(this.add.image(x, y + 3, key), width * 1.08, height * 1.08);
      support.setTint(isCloud ? 0xc8f2ff : 0xfff3cf);
      support.setAlpha(isCloud ? 0.28 : 0.36);
    } else if (isCloud) {
      const back = this.fitImage(this.add.image(x, y + 2, key), width * 1.05, height * 1.05);
      back.setTint(0x79cfe8);
      back.setAlpha(0.42);
    }
    const image = this.fitImage(this.add.image(x, y, key), width, height);
    image.setAlpha(1);
    if (key.includes("cloud")) image.setTint(0xffffff);
    return image;
  }

  addCollectionThumbnail(x, y, key) {
    const isAdult = key.includes("_adult_");
    const isCloud = key.includes("cloud");
    const thumbKey = this.getCollectionTextureKey(key);
    const targetWidth = isAdult ? (isCloud ? 94 : 96) : 72;
    const targetHeight = isAdult ? 86 : 72;
    if (isAdult) {
      this.add.ellipse(x, y + 32, isCloud ? 54 : 58, 13, isCloud ? 0x8bd8ec : 0x8fcf4f, isCloud ? 0.12 : 0.14).setDepth(3);
      const support = this.addTrimmedImage(x, y - 2, thumbKey, targetWidth * 1.02, targetHeight * 1.02, 3).setDepth(3);
      support.setTint(isCloud ? 0xd7f7ff : 0xfff4d6);
      support.setAlpha(isCloud ? 0.08 : 0.12);
    }
    const image = this.addTrimmedImage(x, y - (isAdult ? 2 : 1), thumbKey, targetWidth, targetHeight, 3);
    image.setAlpha(1);
    image.setDepth(4);
    return image;
  }

  playSound(name) {
    audio.play(name);
  }

  setImageScale(image, factor) {
    const baseScaleX = image.getData("baseScaleX") ?? image.scaleX;
    const baseScaleY = image.getData("baseScaleY") ?? image.scaleY;
    image.setScale(baseScaleX * factor, baseScaleY * factor);
  }

  pulseImage(image, factor = 1.08, duration = 120, onComplete) {
    const baseScaleX = image.getData("baseScaleX") ?? image.scaleX;
    const baseScaleY = image.getData("baseScaleY") ?? image.scaleY;
    this.tweens.add({
      targets: image,
      scaleX: baseScaleX * factor,
      scaleY: baseScaleY * factor,
      duration,
      yoyo: true,
      onComplete
    });
  }

  addPaperBackground(key = "bgEgg") {
    this.fitImage(this.add.image(WIDTH / 2, HEIGHT / 2, key), WIDTH, HEIGHT);
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0xfff8df, 0.12);
  }

  addNameplate(title, y = 58) {
    this.fitImage(this.add.image(WIDTH / 2, y, "panelWood"), 302, 58);
    this.add.text(WIDTH / 2, y - 2, title, {
      fontFamily: "Arial",
      fontSize: "26px",
      fontStyle: "bold",
      color: "#fffaf0",
      stroke: "#8b5a24",
      strokeThickness: 3
    }).setOrigin(0.5);
  }

  addButton(x, y, w, h, label, texture, onClick, fontSize = 20) {
    const button = this.fitImage(this.add.image(x, y, texture), w, h).setInteractive({ useHandCursor: true });
    const text = this.add.text(x, y - 1, label, {
      fontFamily: "Arial",
      fontSize: `${fontSize}px`,
      fontStyle: "bold",
      color: "#fff8dc",
      stroke: "#755222",
      strokeThickness: 3,
      align: "center"
    }).setOrigin(0.5);

    button.on("pointerover", () => {
      this.setImageScale(button, 1.015);
      button.setAlpha(0.96);
    });
    button.on("pointerout", () => {
      this.setImageScale(button, 1);
      button.setAlpha(1);
    });
    button.on("pointerdown", () => {
      this.playSound("tap");
      const baseScaleX = button.getData("baseScaleX") ?? button.scaleX;
      const baseScaleY = button.getData("baseScaleY") ?? button.scaleY;
      this.tweens.add({
        targets: button,
        scaleX: baseScaleX * 0.98,
        scaleY: baseScaleY * 0.98,
        duration: 70,
        yoyo: true
      });
      this.tweens.add({ targets: text, scale: 0.97, duration: 70, yoyo: true });
      onClick?.();
    });
    return { button, text };
  }

  addSmallText(x, y, label, size = 18, color = "#604527") {
    return this.add.text(x, y, label, {
      fontFamily: "Arial",
      fontSize: `${size}px`,
      fontStyle: "bold",
      color,
      align: "center",
      wordWrap: { width: 320 }
    }).setOrigin(0.5);
  }

  addStickerBadge(x, y, sticker, options = {}) {
    const size = options.size ?? 50;
    const label = options.label ?? false;
    this.add.circle(x, y + 2, size / 2 + 3, 0x6e5130, 0.22);
    this.add.circle(x, y, size / 2, sticker.fill ?? 0xffd966, 0.98).setStrokeStyle(3, 0xffffff, 0.94);
    this.add.text(x, y - 1, sticker.short ?? "반짝", {
      fontFamily: "Arial",
      fontSize: `${Math.max(10, Math.floor(size * 0.24))}px`,
      fontStyle: "bold",
      color: "#5a3d21",
      align: "center",
      fixedWidth: size - 8
    }).setOrigin(0.5);
    if (label) {
      this.add.text(x, y + size / 2 + 11, sticker.title, {
        fontFamily: "Arial",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#6a5131",
        align: "center",
        fixedWidth: 84
      }).setOrigin(0.5);
    }
  }

  addGradientWordArt(x, y, label, options = {}) {
    const {
      fontFamily = '"Jua", "Arial", sans-serif',
      fontSize = 36,
      paddingX = 24,
      paddingY = 18,
      stroke = "#ffffff",
      strokeThickness = 8,
      shadowColor = "rgba(76, 52, 26, 0.42)",
      shadowBlur = 14,
      shadowOffsetY = 10,
      colors = ["#ffffff", "#dff5a6"],
      angle = Math.PI / 2
    } = options;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    context.font = `bold ${fontSize}px ${fontFamily}`;
    const metrics = context.measureText(label);
    const width = Math.ceil(metrics.width + paddingX * 2);
    const height = Math.ceil(fontSize + paddingY * 2 + strokeThickness * 2);
    canvas.width = width;
    canvas.height = height;

    const drawContext = canvas.getContext("2d");
    drawContext.font = `bold ${fontSize}px ${fontFamily}`;
    drawContext.textAlign = "center";
    drawContext.textBaseline = "middle";
    drawContext.lineJoin = "round";
    drawContext.lineCap = "round";
    drawContext.shadowColor = shadowColor;
    drawContext.shadowBlur = shadowBlur;
    drawContext.shadowOffsetY = shadowOffsetY;

    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const gradientX = Math.cos(angle) * halfWidth;
    const gradientY = Math.sin(angle) * halfHeight;
    const gradient = drawContext.createLinearGradient(
      halfWidth - gradientX,
      halfHeight - gradientY,
      halfWidth + gradientX,
      halfHeight + gradientY
    );
    colors.forEach((color, index) => {
      gradient.addColorStop(colors.length === 1 ? 1 : index / (colors.length - 1), color);
    });

    drawContext.strokeStyle = stroke;
    drawContext.lineWidth = strokeThickness;
    drawContext.strokeText(label, halfWidth, halfHeight);
    drawContext.fillStyle = gradient;
    drawContext.fillText(label, halfWidth, halfHeight);

    const textureKey = `wordart_${this.scene.key}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.textures.addCanvas(textureKey, canvas);
    const image = this.add.image(x, y, textureKey);
    image.setData("baseScaleX", image.scaleX);
    image.setData("baseScaleY", image.scaleY);
    return image;
  }
}

class BootScene extends BaseScene {
  constructor() {
    super("BootScene");
  }

  preload() {
    this.load.image("bgEgg", "assets/backgrounds/egg_select_bg_ai.png");
    this.load.image("bgRoom", "assets/backgrounds/room_storybook_day.png");
    this.load.image("bgAlbum", "assets/backgrounds/collection_album_bg_ai.png");
    this.load.image("panelWood", "assets/ui/panels/wood_nameplate_ai.png");
    this.load.image("panelPaper", "assets/ui/panels/paper_panel_ai.png");
    this.load.image("panelDock", "assets/ui/panels/action_dock_ai.png");
    this.load.image("statusPanel", "assets/ui/panels/status_panel.png");
    this.load.image("speechHeart", "assets/ui/panels/speech_heart.png");
    this.load.image("buttonYellow", "assets/ui/panels/button_yellow_ai.png");
    this.load.image("buttonGreen", "assets/ui/panels/button_green_ai.png");
    this.load.image("buttonOrange", "assets/ui/panels/button_orange_ai.png");
    this.load.image("buttonAqua", "assets/ui/panels/button_aqua_ai.png");
    this.load.image("miniBadge", "assets/ui/panels/minigame_badge_ai.png");
    this.load.image("miniBadgeGreen", "assets/ui/panels/minigame_badge_green_ai.png");
    this.load.image("miniBadgeAqua", "assets/ui/panels/minigame_badge_aqua_ai.png");
    this.load.image("miniBadgeYellow", "assets/ui/panels/minigame_badge_yellow_ai.png");
    this.load.image("miniBadgePeach", "assets/ui/panels/minigame_badge_peach_ai.png");
    this.load.image("miniBadgeSky", "assets/ui/panels/minigame_badge_sky_ai.png");
    this.load.image("miniBadgeLavender", "assets/ui/panels/minigame_badge_lavender_ai.png");
    this.load.image("miniBadgeMint", "assets/ui/panels/minigame_badge_mint_ai.png");
    this.load.image("miniBadgePink", "assets/ui/panels/minigame_badge_pink_ai.png");
    this.load.image("guideSparkle", "assets/ui/tutorial/guide_sparkle.png");
    this.load.image("guideArrow", "assets/ui/tutorial/guide_arrow.png");
    this.load.image("hatchGlow", "assets/ui/effects/hatch_glow.png");
    this.load.image("evolveGlow", "assets/ui/effects/evolve_glow.png");
    this.load.image("newDex", "assets/ui/effects/new_dex_badge.png");
    this.load.image("happyFx", "assets/ui/status-effects/happy_spark.png");
    this.load.image("hungryFx", "assets/ui/status-effects/hungry_bubble.png");
    this.load.image("cleanFx", "assets/ui/status-effects/clean_sparkle.png");
    this.load.image("sleepFx", "assets/ui/status-effects/sleepy_zzz.png");

    eggs.forEach((egg) => this.load.image(egg.id, egg.file));
    minigames.forEach((game) => {
      this.load.image(game.icon, `assets/ui/minigames/${game.icon}.png`);
      this.load.image(game.field, `assets/ui/minigames/${game.field}_ai.png`);
    });

    const childStyles = ["care", "play"];
    eggs.forEach((egg) => {
      childStyles.forEach((style) => this.load.image(`${egg.theme}_child_${style}`, `assets/png/children/${egg.theme}_child_${style}.png`));
      ["care", "play"].forEach((style) => {
        ["lovely", "wild", "balanced", "neglect"].forEach((result) => {
          this.load.image(`${egg.theme}_${style}_adult_${result}`, `assets/png/adults/${egg.theme}_${style}_adult_${result}.png`);
        });
      });
    });
  }

  create() {
    this.state = refreshDailyPromise(loadState(), Date.now());
    const startSplash = () => this.scene.start("SplashScene");
    if (document.fonts?.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200))
      ]).finally(startSplash);
      return;
    }
    startSplash();
  }
}

class SplashScene extends BaseScene {
  constructor() {
    super("SplashScene");
  }

  create() {
    const nextScene = this.state.run ? "CareScene" : "EggSelectScene";
    this.addPaperBackground("bgEgg");
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0xf5fff0, 0.24);
    this.add.circle(76, 118, 46, 0xbce99b, 0.36);
    this.add.circle(320, 162, 58, 0x8fe3d1, 0.26);
    this.add.circle(58, 706, 40, 0xffd89d, 0.2);
    this.add.circle(336, 734, 52, 0xcab7ff, 0.22);
    this.add.rectangle(WIDTH / 2, 374, 336, 98, 0xfffcf2, 0.54).setStrokeStyle(3, 0xffffff, 0.62);
    this.add.rectangle(WIDTH / 2, 502, 344, 108, 0xfffcf4, 0.5).setStrokeStyle(3, 0xffffff, 0.58);

    const glowA = this.fitImage(this.add.image(WIDTH / 2, 210, "hatchGlow"), 250, 190).setAlpha(0.58);
    const glowB = this.fitImage(this.add.image(WIDTH / 2, 210, "happyFx"), 120, 120).setAlpha(0.84);
    const egg = this.addCharacterImage(WIDTH / 2, 244, "egg_leaf", 150, 150);
    const quoteLeft = this.add.text(44, 372, '"', {
      fontFamily: '"Hi Melody", "Gaegu", cursive',
      fontSize: "54px",
      fontStyle: "bold",
      color: "#4f982f",
      stroke: "#fffdf4",
      strokeThickness: 6
    }).setOrigin(0.5).setAlpha(0);
    const quoteRight = this.add.text(346, 372, '"', {
      fontFamily: '"Hi Melody", "Gaegu", cursive',
      fontSize: "54px",
      fontStyle: "bold",
      color: "#4f982f",
      stroke: "#fffdf4",
      strokeThickness: 6
    }).setOrigin(0.5).setAlpha(0);

    const anna = this.addGradientWordArt(95, 372, "안나", {
      fontFamily: '"Hi Melody", "Gaegu", cursive',
      fontSize: 40,
      stroke: "#fffdf8",
      strokeThickness: 10,
      shadowColor: "rgba(164, 54, 98, 0.48)",
      shadowBlur: 16,
      shadowOffsetY: 11,
      colors: ["#fff1a6", "#ff7fb4", "#eb4f8f"],
      angle: Math.PI / 2.8
    }).setAlpha(0);
    const yubin = this.addGradientWordArt(195, 372, "유빈", {
      fontFamily: '"Hi Melody", "Gaegu", cursive',
      fontSize: 40,
      stroke: "#fffdf8",
      strokeThickness: 10,
      shadowColor: "rgba(45, 121, 152, 0.46)",
      shadowBlur: 16,
      shadowOffsetY: 11,
      colors: ["#f4ffff", "#66dcff", "#25aed8"],
      angle: Math.PI / 2.3
    }).setAlpha(0);
    const ujin = this.addGradientWordArt(295, 372, "우진", {
      fontFamily: '"Hi Melody", "Gaegu", cursive',
      fontSize: 40,
      stroke: "#fffdf8",
      strokeThickness: 10,
      shadowColor: "rgba(72, 132, 45, 0.46)",
      shadowBlur: 16,
      shadowOffsetY: 11,
      colors: ["#fff8a9", "#9ceb62", "#59be37"],
      angle: Math.PI / 2.6
    }).setAlpha(0);

    const forText = this.add.text(WIDTH / 2, 434, "이를 위한", {
      fontFamily: '"Jua", "Arial", sans-serif',
      fontSize: "24px",
      color: "#6b5334",
      stroke: "#fff8e4",
      strokeThickness: 4,
      align: "center"
    }).setOrigin(0.5).setAlpha(0);

    const title = this.addGradientWordArt(WIDTH / 2, 500, "초록이 키우기 게임", {
      fontFamily: '"Jua", "Arial", sans-serif',
      fontSize: 38,
      stroke: "#fffef8",
      strokeThickness: 11,
      shadowColor: "rgba(66, 118, 36, 0.48)",
      shadowBlur: 18,
      shadowOffsetY: 12,
      colors: ["#fffde6", "#c6f16a", "#68c537"],
      angle: Math.PI / 2
    }).setAlpha(0);

    const subtitle = this.add.text(WIDTH / 2, 564, "함께 돌보고 함께 웃는 작은 초록 친구", {
      fontFamily: '"Gaegu", "Arial", sans-serif',
      fontSize: "22px",
      fontStyle: "bold",
      color: "#6d5a3d",
      stroke: "#fff7df",
      strokeThickness: 3,
      align: "center"
    }).setOrigin(0.5).setAlpha(0);

    const sparkles = [
      this.fitImage(this.add.image(84, 296, "guideSparkle"), 26, 26).setAlpha(0),
      this.fitImage(this.add.image(304, 324, "guideSparkle"), 20, 20).setAlpha(0),
      this.fitImage(this.add.image(118, 622, "speechHeart"), 30, 30).setAlpha(0),
      this.fitImage(this.add.image(298, 610, "guideSparkle"), 24, 24).setAlpha(0)
    ];

    const fadeNodes = [quoteLeft, quoteRight, anna, yubin, ujin, forText, title, subtitle, ...sparkles];
    fadeNodes.forEach((node, index) => {
      this.tweens.add({
        targets: node,
        alpha: 1,
        y: node.y - 8,
        duration: 850,
        delay: 260 + index * 120,
        ease: "Sine.out"
      });
    });

    this.tweens.add({
      targets: [glowA, glowB, egg],
      y: "-=12",
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: "Sine.inOut"
    });
    [anna, yubin, ujin].forEach((nameNode, index) => {
      this.tweens.add({
        targets: nameNode,
        scale: 1.08,
        angle: index === 1 ? 0 : index === 0 ? -2 : 2,
        duration: 1100 + index * 120,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut"
      });
    });
    this.tweens.add({
      targets: title,
      scale: 1.04,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: "Sine.inOut"
    });
    sparkles.forEach((spark, index) => {
      this.tweens.add({
        targets: spark,
        angle: 360,
        scale: 1.18,
        duration: 1800 + index * 160,
        repeat: -1,
        yoyo: true,
        ease: "Sine.inOut"
      });
    });

    this.time.delayedCall(4200, () => {
      this.cameras.main.fadeOut(800, 248, 255, 236);
    });
    this.time.delayedCall(5000, () => {
      this.scene.start(nextScene);
    });
  }
}

class EggSelectScene extends BaseScene {
  constructor() {
    super("EggSelectScene");
  }

  create() {
    this.addPaperBackground("bgEgg");
    this.addNameplate("알 선택");
    this.addSmallText(WIDTH / 2, 112, "마음에 드는 알을 골라 새 친구를 만나 봐!", 17);

    eggs.forEach((egg, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = 105 + col * 180;
      const y = 190 + row * 134;
      const panel = this.fitImage(this.add.image(x, y, "panelPaper"), 154, 116).setInteractive({ useHandCursor: true });
      this.add.circle(x - 48, y - 34, 9, egg.tint, 0.36);
      this.add.circle(x + 48, y + 32, 7, egg.tint, 0.28);
      const img = this.addCharacterImage(x, y - 16, egg.id, 74, 74);
      this.add.text(x, y + 43, egg.name, {
        fontFamily: "Arial",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#5b4327"
      }).setOrigin(0.5);

      panel.on("pointerdown", () => {
        this.playSound("select");
        const state = startRunState(this.state, egg.id, newRun, Date.now());
        this.state = state;
        this.pulseImage(img, 1.14, 150, () => this.scene.start("CareScene"));
      });
    });

    this.addButton(WIDTH / 2, 772, 246, 62, "도감 보기", "buttonYellow", () => this.scene.start("CollectionScene"), 20);
  }
}

class CareScene extends BaseScene {
  constructor() {
    super("CareScene");
    this.actionLocked = false;
  }

  create() {
    if (!this.state.run) {
      this.scene.start("EggSelectScene");
      return;
    }
    this.actionLocked = false;

    let state = refreshDailyPromise(this.state, Date.now());
    if (state.run?.stage === "child") {
      const preview = deriveEvolutionPreview(state.run);
      if (!samePreview(preview, state.run.evolutionPreview)) {
        state.run.evolutionPreview = preview;
      }
    }
    if (state !== this.state || state.run !== this.state.run) {
      this.state = state;
    }

    const run = state.run;
    const egg = getEgg(run.eggId);
    const promiseStatus = getPromiseStatus(state.dailyPromise);
    this.addPaperBackground("bgRoom");
    this.add.rectangle(WIDTH / 2, 390, 296, 270, 0xfff7df, 0.38).setStrokeStyle(2, 0xffffff, 0.45);
    this.addNameplate(run.stage === "egg" ? egg.name : "초록 친구");

    this.add.rectangle(WIDTH / 2, 136, 334, 82, 0xfff5d8, 0.32).setStrokeStyle(2, 0xffffff, 0.36);
    this.fitImage(this.add.image(WIDTH / 2, 138, "statusPanel"), 334, 82).setAlpha(0.98);
    this.addStats(run);
    this.addPromiseStrip(promiseStatus);
    this.addCareNavigation();

    const charKey = run.stage === "egg" ? egg.id : childKey(run);
    const glow = this.fitImage(this.add.image(WIDTH / 2, 342, run.stage === "egg" ? "hatchGlow" : "happyFx"), 210, 160).setAlpha(0.5);
    const character = this.addCharacterImage(WIDTH / 2, 372, charKey, run.stage === "egg" ? 160 : 210, run.stage === "egg" ? 160 : 210);
    this.tweens.add({ targets: [character, glow], y: "-=8", duration: 1500, yoyo: true, repeat: -1, ease: "Sine.inOut" });

    this.addMoodEffect(run);
    this.addSpeech(run);
    this.addActions(run, character);
    this.addMinigames();
  }

  addPromiseStrip(promiseStatus) {
    this.fitImage(this.add.image(WIDTH / 2, 194, "panelPaper"), 330, 46).setAlpha(0.95);
    this.add.text(62, 192, promiseStatus.title, {
      fontFamily: "Arial",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#5d4327"
    }).setOrigin(0, 0.5);
    promiseStatus.goals.forEach((goal, index) => {
      const x = 203 + index * 59;
      const fill = goal.completed ? 0xb9eb93 : 0xfff5dd;
      const stroke = goal.completed ? 0x67b55f : 0xd4b07a;
      this.add.rectangle(x, 192, 54, 24, fill, 0.98).setStrokeStyle(2, stroke, 0.96);
      this.add.text(x, 192, goal.completed ? "완료" : goal.title, {
        fontFamily: "Arial",
        fontSize: "10px",
        fontStyle: "bold",
        color: goal.completed ? "#2f6d2c" : "#7a5d35",
        fixedWidth: 48,
        align: "center"
      }).setOrigin(0.5);
    });
  }

  addCareNavigation() {
    const restart = this.addButton(88, 238, 88, 36, "처음", "buttonAqua", () => {
      const state = this.state;
      state.run = null;
      this.state = state;
      this.scene.start("EggSelectScene");
    }, 14);
    const collection = this.addButton(302, 238, 88, 36, "도감", "buttonGreen", () => this.scene.start("CollectionScene"), 14);
    [restart.button, restart.text, collection.button, collection.text].forEach((node) => node.setDepth(12));
  }

  addStats(run) {
    const keys = ["hunger", "happiness", "cleanliness", "energy"];
    const barWidth = 70;
    keys.forEach((key, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const labelX = col === 0 ? 64 : 214;
      const barX = col === 0 ? 109 : 259;
      const y = 124 + row * 34;
      this.add.text(labelX, y - 1, statLabels[key], {
        fontFamily: "Arial",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#5d4327",
        stroke: "#fff7df",
        strokeThickness: 2,
        fixedWidth: 54,
        align: "center"
      }).setOrigin(0.5);
      const fillWidth = Math.round(barWidth * clamp(run.stats[key]) / 100);
      this.add.rectangle(barX, y, barWidth, 11, 0xfff3dc, 0.96).setOrigin(0, 0.5).setStrokeStyle(1, 0xffffff, 0.72);
      this.add.rectangle(barX, y, fillWidth, 11, key === "hunger" ? 0x93df55 : key === "happiness" ? 0xffd34f : key === "cleanliness" ? 0x66dff0 : 0xa9baff, 0.98).setOrigin(0, 0.5);
    });
  }

  addMoodEffect(run) {
    let key = "happyFx";
    if (run.stats.hunger < 35) key = "hungryFx";
    else if (run.stats.energy < 35) key = "sleepFx";
    else if (run.stats.cleanliness > 75) key = "cleanFx";
    const fx = this.fitImage(this.add.image(278, 270, key), 70, 70).setAlpha(0.95);
    this.tweens.add({ targets: fx, y: "-=12", alpha: 0.68, duration: 900, yoyo: true, repeat: -1 });
  }

  addSpeech(run) {
    const text = run.stage === "egg"
      ? `부화까지 ${Math.max(0, 6 - run.progress)}번만 더 돌봐 주자!`
      : `성장까지 ${Math.max(0, 10 - run.progress)}번 더 함께하자!`;
    const bodyText = run.stage === "child" && run.evolutionPreview
      ? `${run.evolutionPreview.text}\n${run.message}\n${text}`
      : `${run.message}\n${text}`;
    const panelHeight = run.stage === "child" && run.evolutionPreview ? 106 : 86;
    const textY = run.stage === "child" && run.evolutionPreview ? 516 : 510;
    const fontSize = run.stage === "child" && run.evolutionPreview ? "15px" : "17px";
    this.fitImage(this.add.image(WIDTH / 2, 512, "panelPaper"), 336, panelHeight).setAlpha(0.96);
    this.fitImage(this.add.image(65, 482, "speechHeart"), 42, 42).setAlpha(0.92);
    this.fitImage(this.add.image(321, 483, "guideSparkle"), 34, 34).setAlpha(0.85);
    this.add.text(WIDTH / 2, textY, bodyText, {
      fontFamily: "Arial",
      fontSize,
      fontStyle: "bold",
      color: "#5c4428",
      align: "center",
      lineSpacing: 6,
      wordWrap: { width: 282 }
    }).setOrigin(0.5);
  }

  emitCareFloat(node, options = {}) {
    const {
      x = node.x,
      y = node.y - 36,
      alpha = 0,
      duration = 620,
      delay = 0,
      scale = 1.16,
      angle = 0,
      ease = "Sine.out"
    } = options;
    node.setDepth(18);
    this.tweens.add({
      targets: node,
      x,
      y,
      alpha,
      scaleX: scale,
      scaleY: scale,
      angle,
      ease,
      duration: Math.round(duration * CARE_EFFECT_TIME_SCALE),
      delay: Math.round(delay * 1.1),
      onComplete: () => node.destroy()
    });
  }

  emitCareBurst(originX, originY, pieces = [], options = {}) {
    const {
      radius = 58,
      duration = 560,
      delayStep = 26,
      rise = 16
    } = options;
    pieces.forEach((piece, index) => {
      const angle = Phaser.Math.DegToRad((360 / Math.max(1, pieces.length)) * index + Phaser.Math.Between(-14, 14));
      const distance = radius + Phaser.Math.Between(-8, 10);
      const targetX = originX + Math.cos(angle) * distance;
      const targetY = originY + Math.sin(angle) * (distance * 0.72) - rise;
      this.emitCareFloat(piece, {
        x: targetX,
        y: targetY,
        duration: duration + index * 24,
        delay: index * delayStep,
        scale: (piece.scaleX || 1) * 1.12,
        angle: Phaser.Math.Between(-36, 36),
        ease: "Cubic.out"
      });
    });
  }

  showCareReactionBubble(message, character) {
    if (!message) return;
    const x = WIDTH / 2;
    const y = Math.max(260, character.y - 128);
    const panel = this.fitImage(this.add.image(x, y, "panelPaper"), 250, 54).setAlpha(0).setDepth(19);
    const text = this.add.text(x, y - 1, message, {
      fontFamily: "Arial",
      fontSize: "16px",
      fontStyle: "bold",
      color: "#5c4428",
      align: "center",
      wordWrap: { width: 214 }
    }).setOrigin(0.5).setAlpha(0).setDepth(20);
    this.tweens.add({
      targets: [panel, text],
      alpha: 1,
      y: "-=8",
      duration: 220,
      ease: "Sine.out"
    });
    this.tweens.add({
      targets: [panel, text],
      alpha: 0,
      y: "-=10",
      duration: 420,
      delay: 1280,
      ease: "Sine.in",
      onComplete: () => {
        panel.destroy();
        text.destroy();
      }
    });
  }

  emitCareActionEffect(action, originX, originY, character, message = "") {
    const charX = character.x;
    const charY = character.y - 16;
    this.time.delayedCall(360, () => this.showCareReactionBubble(message, character));
    const pulse = this.add.circle(charX, charY + 14, 24, 0xffffff, 0.24).setDepth(17);
    const ring = this.add.circle(charX, charY + 10, 34, 0xfff7d7, 0.2).setStrokeStyle(4, 0xffffff, 0.72).setDepth(17);
    this.tweens.add({
      targets: pulse,
      scaleX: 2.8,
      scaleY: 2.3,
      alpha: 0,
      duration: 560,
      onComplete: () => pulse.destroy()
    });
    this.tweens.add({
      targets: ring,
      scaleX: 1.8,
      scaleY: 1.5,
      alpha: 0,
      duration: 680,
      onComplete: () => ring.destroy()
    });
    this.tweens.add({
      targets: character,
      angle: 3,
      duration: 180,
      yoyo: true,
      repeat: 1,
      ease: "Sine.inOut"
    });

    if (action === "feed") {
      const fx = this.fitImage(this.add.image(originX + 8, originY - 18, "hungryFx"), 32, 32).setAlpha(0.94);
      this.emitCareFloat(fx, { x: charX - 40, y: charY - 24, duration: 620, scale: 1.28, angle: 14, ease: "Back.out" });
      [
        [0xffcf70, -22, -44, 9],
        [0xff9f6f, 8, -58, 8],
        [0x9ddb68, 28, -34, 7],
        [0xffd97f, 48, -54, 6],
        [0xffb07a, -44, -22, 6]
      ].forEach(([fill, dx, dy, radius], index) => {
        const snack = this.add.circle(originX + Phaser.Math.Between(-8, 8), originY - 10, 9 - index, fill, 0.96)
          .setStrokeStyle(2, 0xffffff, 0.84);
        snack.setRadius(radius);
        this.emitCareFloat(snack, { x: charX + dx, y: charY + dy, duration: 520 + index * 40, delay: index * 34, scale: 0.86, ease: "Cubic.out" });
      });
      const crumbs = Array.from({ length: 6 }, () =>
        this.add.star(originX + Phaser.Math.Between(-6, 6), originY - 8, 5, 4, 8, Phaser.Utils.Array.GetRandom([0xfff0a8, 0xffcf88, 0xffffff]), 0.94)
          .setStrokeStyle(1, 0xffffff, 0.76)
          .setDepth(18)
      );
      this.emitCareBurst(charX + 2, charY - 36, crumbs, { radius: 56, duration: 600, delayStep: 22, rise: 18 });
      const text = this.add.text(charX + 58, charY - 32, "냠!", {
        fontFamily: "Arial",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#8c6122",
        stroke: "#fff7dc",
        strokeThickness: 4
      }).setOrigin(0.5).setAlpha(0.96).setDepth(18);
      this.emitCareFloat(text, { x: charX + 82, y: charY - 72, duration: 560, scale: 1.18, ease: "Back.out" });
      return;
    }

    if (action === "play") {
      const fx = this.fitImage(this.add.image(originX, originY - 16, "happyFx"), 36, 36).setAlpha(0.94);
      this.emitCareFloat(fx, { x: charX + 2, y: charY - 42, duration: 620, scale: 1.28, angle: -10, ease: "Back.out" });
      [
        [-44, -30, 0xffd86d],
        [32, -56, 0xffa3a8],
        [-8, -70, 0x9fe7ff],
        [48, -10, 0xb6ec7a],
        [-60, -60, 0xffc58e],
        [66, -42, 0xd2b6ff]
      ].forEach(([dx, dy, fill], index) => {
        const star = this.add.star(charX, charY - 4, 5, 6, 13, fill, 0.96).setStrokeStyle(2, 0xffffff, 0.82).setDepth(18);
        this.emitCareFloat(star, {
          x: charX + dx,
          y: charY + dy,
          duration: 520 + index * 36,
          delay: index * 22,
          scale: 1.34,
          angle: Phaser.Math.Between(-28, 28)
        });
      });
      const confetti = Array.from({ length: 8 }, (_item, index) =>
        this.add.rectangle(charX, charY - 12, index % 2 === 0 ? 12 : 9, 5, Phaser.Utils.Array.GetRandom([0xffdf70, 0xff9bb2, 0x9fe7ff, 0xb8ef83]), 0.96)
          .setStrokeStyle(1, 0xffffff, 0.7)
          .setDepth(18)
      );
      this.emitCareBurst(charX, charY - 26, confetti, { radius: 72, duration: 660, delayStep: 18, rise: 24 });
      const text = this.add.text(charX, charY - 70, "와!", {
        fontFamily: "Arial",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#a55d23",
        stroke: "#fff7dc",
        strokeThickness: 4
      }).setOrigin(0.5).setAlpha(0.96).setDepth(18);
      this.emitCareFloat(text, { x: charX + 12, y: charY - 108, duration: 560, scale: 1.2, ease: "Back.out" });
      return;
    }

    if (action === "wash") {
      const fx = this.fitImage(this.add.image(originX, originY - 16, "cleanFx"), 36, 36).setAlpha(0.94);
      this.emitCareFloat(fx, { x: charX + 36, y: charY - 30, duration: 620, scale: 1.3, angle: 12, ease: "Back.out" });
      [
        [-34, -34, 10],
        [14, -60, 8],
        [46, -18, 9],
        [-4, -10, 7],
        [-56, -54, 7],
        [58, -52, 6]
      ].forEach(([dx, dy, radius], index) => {
        const bubble = this.add.circle(originX + Phaser.Math.Between(-6, 6), originY - 8, radius, 0x8beaff, 0.72)
          .setStrokeStyle(2, 0xffffff, 0.86);
        this.emitCareFloat(bubble, { x: charX + dx, y: charY + dy, duration: 540 + index * 34, delay: index * 24, scale: 0.86, ease: "Cubic.out" });
      });
      const sparkle = this.fitImage(this.add.image(charX - 42, charY - 14, "guideSparkle"), 22, 22).setAlpha(0.94);
      this.emitCareFloat(sparkle, { x: charX - 56, y: charY - 46, duration: 520, scale: 1.34, angle: 30, ease: "Back.out" });
      const miniSparkles = Array.from({ length: 7 }, () =>
        this.fitImage(this.add.image(charX, charY - 18, "guideSparkle"), Phaser.Math.Between(10, 16), Phaser.Math.Between(10, 16)).setAlpha(0.92)
      );
      this.emitCareBurst(charX + 4, charY - 24, miniSparkles, { radius: 66, duration: 620, delayStep: 20, rise: 18 });
      return;
    }

    const fx = this.fitImage(this.add.image(originX, originY - 18, "sleepFx"), 38, 38).setAlpha(0.94);
    this.emitCareFloat(fx, { x: charX + 44, y: charY - 36, duration: 660, scale: 1.24, angle: -8, ease: "Back.out" });
    [
      [charX + 30, charY - 38, "z"],
      [charX + 50, charY - 60, "Z"],
      [charX + 72, charY - 78, "z"],
      [charX + 90, charY - 96, "Z"]
    ].forEach(([x, y, label], index) => {
      const z = this.add.text(x, y, label, {
        fontFamily: "Arial",
        fontSize: `${20 + index * 4}px`,
        fontStyle: "bold",
        color: "#7b71c9",
        stroke: "#fbf8ff",
        strokeThickness: 4
      }).setOrigin(0.5).setAlpha(0.92).setDepth(18);
      this.emitCareFloat(z, {
        x: x + 10,
        y: y - 28 - index * 10,
        duration: 600 + index * 48,
        delay: index * 28,
        scale: 1.12
      });
    });
    const moonDust = Array.from({ length: 6 }, () =>
      this.add.circle(charX + Phaser.Math.Between(-10, 10), charY - 18, Phaser.Math.Between(4, 7), Phaser.Utils.Array.GetRandom([0xd5c4ff, 0xbdb3ff, 0xffffff]), 0.88)
        .setDepth(18)
    );
    this.emitCareBurst(charX + 18, charY - 18, moonDust, { radius: 54, duration: 700, delayStep: 18, rise: 20 });
  }

  addActions(run, character) {
    const actions = [
      ["feed", "먹이", "buttonGreen", "hunger", "배가 든든해졌어!"],
      ["play", "놀이", "buttonOrange", "happiness", "신나게 뛰어!"],
      ["wash", "씻기", "buttonAqua", "cleanliness", "반짝반짝 깨끗해!"],
      ["sleep", "재우기", "buttonYellow", "energy", "포근하게 쉬었어!"]
    ];
    this.fitImage(this.add.image(WIDTH / 2, 612, "panelDock"), 348, 88);
    actions.forEach(([action, label, texture, stat, message], index) => {
      const x = 71 + index * 82;
      this.addButton(x, 612, 70, 50, label, texture, () => {
        if (this.actionLocked) return;
        this.actionLocked = true;
        this.playSound("care");
        const state = this.state;
        const next = state.run;
        next.stats[stat] = clamp(next.stats[stat] + 14);
        next.actions[action] += 1;
        if (action === "play") next.actions.happiness += 1;
        if (action === "wash") next.actions.cleanliness += 1;
        next.progress += 1;
        const reactionMessage = pickCareReaction(next, action) || message;
        next.message = reactionMessage;
        next.evolutionPreview = deriveEvolutionPreview(next);

        const careProgress = applyProgressEvent(state, { type: "care_action", actionKey: action }, Date.now());
        state.dailyPromise = careProgress.state.dailyPromise;
        state.stickers = careProgress.state.stickers;
        next.message = buildRewardMessage(next.message, careProgress.unlockedGoalIds, careProgress.earnedStickerIds);

        this.emitCareActionEffect(action, x, 612, character, reactionMessage);
        this.pulseImage(character, 1.07, 120);
        if (next.stage === "egg" && next.progress >= 6) {
          next.stage = "child";
          next.childStyle = next.actions.play > next.actions.feed ? "play" : "care";
          next.progress = 0;
          next.evolutionPreview = deriveEvolutionPreview(next);
          const hatchProgress = applyProgressEvent(state, { type: "hatch_result" }, Date.now());
          state.stickers = hatchProgress.state.stickers;
          state.dailyPromise = hatchProgress.state.dailyPromise;
          this.state = state;
          this.time.delayedCall(1350, () => {
            this.scene.start("ResultScene", {
              type: "hatch",
              earnedStickerIds: [...new Set([...careProgress.earnedStickerIds, ...hatchProgress.earnedStickerIds])]
            });
          });
          return;
        }
        if (next.stage === "child" && next.progress >= 10) {
          const preview = next.evolutionPreview ?? deriveEvolutionPreview(next);
          const adult = adultKey(next);
          const collectedAdults = getAdultCollectionEntries(state.collection);
          const isNewAdult = !collectedAdults.includes(adult);
          state.collection = [...new Set([...collectedAdults, adult])];
          const evolveProgress = applyProgressEvent(state, { type: "evolve_result", isNewAdult }, Date.now());
          state.stickers = evolveProgress.state.stickers;
          state.dailyPromise = evolveProgress.state.dailyPromise;
          state.run = null;
          this.state = state;
          this.time.delayedCall(1350, () => {
            this.scene.start("ResultScene", {
              type: "evolve",
              adult,
              preview,
              earnedStickerIds: [...new Set([...careProgress.earnedStickerIds, ...evolveProgress.earnedStickerIds])]
            });
          });
          return;
        }
        this.state = state;
        this.time.delayedCall(1500, () => this.scene.restart());
      }, 15);
    });
  }

  addMinigames() {
    this.fitImage(this.add.image(WIDTH / 2, 742, "panelPaper"), 344, 136).setAlpha(0.96);
    this.add.text(WIDTH / 2, 686, "작은 놀이", {
      fontFamily: "Arial",
      fontSize: "17px",
      fontStyle: "bold",
      color: "#614628"
    }).setOrigin(0.5);
    const columns = [84, 158, 232, 306];
    minigames.forEach((game, index) => {
      const x = columns[index % 4];
      const y = 726 + Math.floor(index / 4) * 40;
      const tag = this.fitImage(this.add.image(x, y, minigameBadgeSkins[index] ?? "miniBadge"), 70, 36)
        .setInteractive({ useHandCursor: true });
      const icon = this.fitImage(this.add.image(x - 20, y, game.icon), 19, 19).setAlpha(0.98);
      this.add.text(x + 9, y, game.short, {
        fontFamily: "Arial",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#553d25",
        stroke: "#fff8df",
        strokeThickness: 2,
        align: "center",
        fixedWidth: 34
      }).setOrigin(0.5);
      const startGame = () => {
        this.playSound("select");
        this.scene.start("MinigameScene", { id: game.id });
      };
      tag.on("pointerover", () => {
        this.setImageScale(tag, 1.04);
        this.setImageScale(icon, 1.08);
        tag.setAlpha(1);
      });
      tag.on("pointerout", () => {
        this.setImageScale(tag, 1);
        this.setImageScale(icon, 1);
        tag.setAlpha(0.98);
      });
      tag.on("pointerdown", startGame);
    });
  }
}

class MinigameScene extends BaseScene {
  constructor() {
    super("MinigameScene");
  }

  create(data) {
    const game = minigames.find((item) => item.id === data.id) ?? minigames[0];
    this.score = 0;
    this.goal = this.goalFor(game.id);
    this.gameData = game;
    this.finished = false;
    this.rewardApplied = false;
    this.playLocked = false;
    this.gameplayNodes = [];
    this.cleanupFns = [];
    this.fieldRect = new Phaser.Geom.Rectangle(WIDTH / 2 - 171, 134, 342, 420);
    this.timeLimitMs = this.timeLimitFor(game.id) * 1000;
    this.timeLeftMs = this.timeLimitMs;
    this.resultDialog = null;
    this.runtimeUpdate = null;
    this.openCards = [];
    this.sequenceIndex = 0;
    this.seedStep = 0;
    this.input.dragDistanceThreshold = 4;
    this.input.dragTimeThreshold = 40;
    this.input.removeAllListeners("pointerdown");
    this.input.removeAllListeners("pointermove");

    this.addPaperBackground("bgRoom");
    this.fitImage(this.add.image(WIDTH / 2, 344, game.field), 342, 420);
    this.addNameplate(game.name);
    this.fitImage(this.add.image(WIDTH / 2, 110, "panelPaper"), 338, 68).setAlpha(0.94);
    this.fitImage(this.add.image(60, 110, "guideArrow"), 28, 28).setAlpha(0.82);
    this.helpText = this.addSmallText(WIDTH / 2 + 10, 101, this.helpFor(game.id), 16);
    this.hintText = this.addSmallText(WIDTH / 2 + 10, 121, this.hintFor(game.id), 12, "#856541");
    this.fitImage(this.add.image(WIDTH / 2, 638, "panelPaper"), 314, 64).setAlpha(0.94);
    this.scoreText = this.add.text(120, 625, "", {
      fontFamily: "Arial",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#6a4b24",
      align: "center",
      fixedWidth: 110
    }).setOrigin(0.5, 0);
    this.timeText = this.add.text(270, 625, "", {
      fontFamily: "Arial",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#6a4b24",
      align: "center",
      fixedWidth: 110
    }).setOrigin(0.5, 0);
    this.addButton(92, 780, 126, 54, "그만하기", "buttonYellow", () => this.scene.start("CareScene"), 18);

    const builder = this[`build_${game.id}`];
    if (typeof builder === "function") {
      builder.call(this);
    } else {
      this.buildTapTargets();
    }

    this.updateHud();
    this.clockEvent = this.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        if (this.playLocked) return;
        this.timeLeftMs = Math.max(0, this.timeLeftMs - 100);
        this.updateHud();
        if (this.timeLeftMs <= 0) this.finish();
      }
    });

    this.events.once("shutdown", () => this.cleanupMinigame());
    this.events.once("destroy", () => this.cleanupMinigame());
  }

  update(_time, delta) {
    if (this.playLocked) return;
    this.runtimeUpdate?.(delta);
  }

  cleanupMinigame() {
    if (this.clockEvent) {
      this.clockEvent.remove(false);
      this.clockEvent = null;
    }
    this.cleanupFns.forEach((cleanup) => cleanup?.());
    this.cleanupFns = [];
  }

  registerCleanup(cleanup) {
    this.cleanupFns.push(cleanup);
    return cleanup;
  }

  registerGameplayNode(node) {
    this.gameplayNodes.push(node);
    return node;
  }

  timeLimitFor(id) {
    return {
      foodCatch: 20,
      bubbleWash: 15,
      blanketSet: 15,
      starFollow: 20,
      memoryCards: 25,
      cloudJump: 20,
      seedCare: 25,
      clueFind: 30
    }[id] ?? 20;
  }

  goalFor(id) {
    return {
      foodCatch: 12,
      bubbleWash: 6,
      blanketSet: 5,
      starFollow: 4,
      memoryCards: 4,
      cloudJump: 8,
      seedCare: 3,
      clueFind: 5
    }[id] ?? (this.gameData?.goal ?? 5);
  }

  helpFor(id) {
    return {
      foodCatch: "맛있는 먹이를 바구니로 받아 봐!",
      bubbleWash: "거품을 문질러서 보송보송 씻겨 줘!",
      blanketSet: "침대에 포근한 잠자리를 준비해 줘!",
      starFollow: "반짝이는 순서를 보고 그대로 눌러 봐!",
      memoryCards: "같은 그림 두 장을 찾아 짝을 맞춰 봐!",
      cloudJump: "초록빛 구간일 때 점프 버튼을 눌러 봐!",
      seedCare: "씨앗을 순서대로 돌봐서 새싹을 깨워 봐!",
      clueFind: "숨어 있는 발자국 단서를 찾아 봐!"
    }[id] ?? "놀이를 즐겨 보자!";
  }

  hintFor(id) {
    return {
      foodCatch: "좌우로 움직이며 좋은 먹이만 받아요.",
      bubbleWash: "손가락으로 쓱쓱 문지르면 거품이 사라져요.",
      blanketSet: "빛나는 자리에 포근한 물건을 올려 놔요.",
      starFollow: "반짝이는 별이 멈춘 뒤 같은 순서로 톡 눌러요.",
      memoryCards: "카드를 두 장씩 열어 같은 그림을 찾아요.",
      cloudJump: "초록 구간이 넓게 보일 때 눌러도 괜찮아요.",
      seedCare: "씨앗, 흙, 물, 햇빛 순서를 천천히 맞춰요.",
      clueFind: "은은하게 반짝이는 발자국을 찾아 톡 눌러요."
    }[id] ?? "";
  }

  updateHud() {
    this.scoreText?.setText(`점수\n${this.score} / ${this.goal}`);
    this.timeText?.setText(`남은 시간\n${Math.max(0, Math.ceil(this.timeLeftMs / 1000))}초`);
  }

  setHelpText(text) {
    this.helpText?.setText(text);
  }

  rewardForGrade(grade) {
    return {
      S: { statBonus: 18, praise: "완벽해! 정말 멋진 솜씨야." },
      A: { statBonus: 14, praise: "아주 좋아! 씩씩하게 잘했어." },
      B: { statBonus: 10, praise: "좋았어! 한 번 더 하면 더 멋질 거야." },
      C: { statBonus: 6, praise: "참여해 줘서 고마워! 함께 놀아서 즐거웠어." }
    }[grade] ?? { statBonus: 6, praise: "함께 놀아서 즐거웠어." };
  }

  gradeForScore(id, score) {
    const table = {
      foodCatch: { S: 11, A: 8, B: 5 },
      bubbleWash: { S: 6, A: 5, B: 3 },
      blanketSet: { S: 5, A: 4, B: 3 },
      starFollow: { S: 4, A: 3, B: 2 },
      memoryCards: { S: 4, A: 3, B: 2 },
      cloudJump: { S: 7, A: 5, B: 3 },
      seedCare: { S: 3, A: 2, B: 1 },
      clueFind: { S: 5, A: 4, B: 3 }
    }[id] ?? { S: this.goal, A: Math.ceil(this.goal * 0.7), B: Math.ceil(this.goal * 0.4) };
    if (score >= table.S) return "S";
    if (score >= table.A) return "A";
    if (score >= table.B) return "B";
    return "C";
  }

  addScore(amount = 1, message = "") {
    if (this.playLocked) return;
    const nextScore = Math.min(this.goal, this.score + amount);
    if (nextScore === this.score) return;
    this.score = nextScore;
    this.playSound("pop");
    if (message) this.setHelpText(message);
    this.updateHud();
    this.fitImage(this.add.image(195, 344, "guideSparkle"), 34, 34).setAlpha(0.82);
    if (this.score >= this.goal) this.finish();
  }

  shakeNode(node) {
    if (!node) return;
    this.tweens.add({
      targets: node,
      x: node.x + 8,
      duration: 60,
      yoyo: true,
      repeat: 2
    });
  }

  buildTapTargets() {
    this.setHelpText("이 놀이는 지금 다시 다듬고 있어.");
    this.hintText?.setText("조금 뒤에 다시 찾아와 줘!");
  }

  finish() {
    if (this.playLocked || this.resultDialog) return;
    this.playLocked = true;
    this.finished = true;
    this.clockEvent?.remove(false);
    this.gameplayNodes.forEach((node) => node.disableInteractive?.());
    this.playSound("success");
    this.showResultDialog();
  }

  applyMinigameReward() {
    if (this.rewardApplied) return;
    this.rewardApplied = true;
    const state = this.state;
    const grade = this.gradeForScore(this.gameData.id, this.score);
    const reward = this.rewardForGrade(grade);
    if (state.run) {
      const run = state.run;
      run.stats[this.gameData.stat] = clamp(run.stats[this.gameData.stat] + reward.statBonus);
      run.progress += run.stage === "child" ? 1 : 0;
      run.message = `${this.gameData.name} 놀이를 마쳤어! ${statLabels[this.gameData.stat]}이 좋아졌어.`;
      run.evolutionPreview = deriveEvolutionPreview(run);
      const progress = applyProgressEvent(state, { type: "minigame_complete" }, Date.now());
      state.dailyPromise = progress.state.dailyPromise;
      state.stickers = progress.state.stickers;
      run.message = buildRewardMessage(run.message, progress.unlockedGoalIds, progress.earnedStickerIds);
      this.state = state;
    }
  }

  showResultDialog() {
    const grade = this.gradeForScore(this.gameData.id, this.score);
    const reward = this.rewardForGrade(grade);
    const statName = statLabels[this.gameData.stat] ?? "기분";
    const overlay = this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x2d2117, 0.48).setDepth(40);
    const panel = this.fitImage(this.add.image(WIDTH / 2, 430, "panelPaper"), 326, 268).setDepth(41);
    const sparkA = this.fitImage(this.add.image(122, 328, "guideSparkle"), 32, 32).setDepth(42);
    const sparkB = this.fitImage(this.add.image(270, 324, "guideSparkle"), 26, 26).setDepth(42);
    const title = this.add.text(WIDTH / 2, 348, `${grade} 등급`, {
      fontFamily: "Arial",
      fontSize: "32px",
      fontStyle: "bold",
      color: "#6a4b24",
      stroke: "#fff5d7",
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(42);
    const praise = this.add.text(WIDTH / 2, 390, reward.praise, {
      fontFamily: "Arial",
      fontSize: "17px",
      fontStyle: "bold",
      color: "#614628",
      align: "center",
      wordWrap: { width: 260 }
    }).setOrigin(0.5).setDepth(42);
    const summary = this.add.text(WIDTH / 2, 446, `점수 ${this.score} / ${this.goal}\n${statName}이 ${reward.statBonus}만큼 좋아져!`, {
      fontFamily: "Arial",
      fontSize: "18px",
      fontStyle: "bold",
      color: "#5d4327",
      align: "center",
      lineSpacing: 8
    }).setOrigin(0.5).setDepth(42);
    const nextLine = this.add.text(WIDTH / 2, 512, "확인을 누르면 돌보기 화면으로 돌아가요.\n재도전을 누르면 같은 놀이를 다시 시작해요.", {
      fontFamily: "Arial",
      fontSize: "13px",
      fontStyle: "bold",
      color: "#856541",
      align: "center",
      lineSpacing: 6
    }).setOrigin(0.5).setDepth(42);
    const retry = this.addButton(138, 588, 124, 50, "재도전", "buttonGreen", () => {
      this.scene.restart({ id: this.gameData.id });
    }, 18);
    const confirm = this.addButton(252, 588, 124, 50, "확인", "buttonOrange", () => {
      this.applyMinigameReward();
      this.scene.start("CareScene");
    }, 18);
    [retry.button, retry.text, confirm.button, confirm.text].forEach((node) => node.setDepth(42));
    this.tweens.add({ targets: [sparkA, sparkB], angle: 360, duration: 2200, repeat: -1 });
    this.resultDialog = { overlay, panel, sparkA, sparkB, title, praise, summary, nextLine };
  }

  build_foodCatch() {
    const basket = this.add.container(WIDTH / 2, 542);
    const shadow = this.add.ellipse(0, 12, 128, 26, 0x6a4a25, 0.14);
    const bowl = this.add.ellipse(0, 4, 118, 34, 0x8ec957, 1).setStrokeStyle(4, 0xffffff, 0.86);
    const rim = this.add.ellipse(0, -5, 124, 22, 0xdff4b2, 0.96).setStrokeStyle(2, 0xffffff, 0.78);
    const sparkle = this.fitImage(this.add.image(-34, -12, "guideSparkle"), 18, 18).setAlpha(0.65);
    basket.add([shadow, bowl, rim, sparkle]);
    basket.setSize(128, 56);
    basket.setDepth(12);
    this.basket = basket;

    const moveBasket = (x) => {
      if (this.playLocked) return;
      basket.x = Phaser.Math.Clamp(x, 78, WIDTH - 78);
    };
    const onDown = (pointer) => {
      if (pointer.y >= 180) moveBasket(pointer.x);
    };
    const onMove = (pointer) => {
      if (!pointer.isDown || this.playLocked) return;
      moveBasket(pointer.x);
    };
    this.input.on("pointerdown", onDown);
    this.input.on("pointermove", onMove);
    this.registerCleanup(() => {
      this.input.off("pointerdown", onDown);
      this.input.off("pointermove", onMove);
    });

    this.foodItems = [];
    this.foodSpawned = 0;
    this.prankSpawned = 0;
    const spawnItem = () => {
      if (this.playLocked) return;
      const canFood = this.foodSpawned < this.goal;
      const canPrank = this.prankSpawned < 4;
      if (!canFood && !canPrank) return;
      const spawnFood = canFood && (!canPrank || Math.random() < 0.76);
      const x = Phaser.Math.Between(72, WIDTH - 72);
      const y = 154;
      const item = spawnFood ? this.createFoodPiece(x, y) : this.createPrankPiece(x, y);
      item.setData("kind", spawnFood ? "food" : "prank");
      item.setData("speed", Phaser.Math.FloatBetween(135, 190) + (spawnFood ? 0 : 24));
      item.setData("spin", Phaser.Math.FloatBetween(-48, 48));
      this.foodItems.push(item);
      if (spawnFood) this.foodSpawned += 1;
      else this.prankSpawned += 1;
      if (this.foodSpawned >= this.goal && this.prankSpawned >= 4) this.foodSpawner?.remove(false);
    };
    this.foodSpawner = this.time.addEvent({ delay: 720, loop: true, callback: spawnItem });
    spawnItem();
    this.registerCleanup(() => this.foodSpawner?.remove(false));

    this.runtimeUpdate = (delta) => {
      for (let index = this.foodItems.length - 1; index >= 0; index -= 1) {
        const item = this.foodItems[index];
        item.y += item.getData("speed") * (delta / 1000);
        item.angle += item.getData("spin") * (delta / 1000);
        const caught = Math.abs(item.x - basket.x) < 58 && Math.abs(item.y - basket.y) < 28;
        if (caught) {
          this.foodItems.splice(index, 1);
          if (item.getData("kind") === "food") {
            this.addScore(1, "냠냠! 맛있는 먹이를 잘 받았어.");
          } else {
            this.setHelpText("앗, 장난감이네! 괜찮아. 다음 먹이를 받아 보자.");
            this.shakeNode(basket);
          }
          this.tweens.add({
            targets: item,
            scale: 1.2,
            alpha: 0,
            duration: 180,
            onComplete: () => item.destroy()
          });
          continue;
        }
        if (item.y > 592) {
          this.foodItems.splice(index, 1);
          item.destroy();
        }
      }
    };
  }

  createFoodPiece(x, y) {
    const base = this.add.container(x, y);
    const bun = this.add.ellipse(0, 4, 34, 22, 0xf6cb7d, 1).setStrokeStyle(2, 0xffffff, 0.8);
    const filling = this.add.ellipse(0, -1, 26, 10, 0xff8d74, 0.96);
    const leaf = this.add.ellipse(-5, -6, 12, 8, 0x7ccf62, 0.95).setAngle(-18);
    const shine = this.add.circle(8, -7, 4, 0xffffff, 0.72);
    base.add([bun, filling, leaf, shine]);
    base.setDepth(10);
    return base;
  }

  createPrankPiece(x, y) {
    const base = this.add.container(x, y);
    const star = this.add.star(0, 0, 5, 9, 18, 0x8bc8ff, 0.96).setStrokeStyle(2, 0xffffff, 0.82);
    const center = this.add.circle(0, 0, 4, 0xf9f1ff, 0.9);
    base.add([star, center]);
    base.setDepth(10);
    return base;
  }

  build_bubbleWash() {
    const spotLayouts = [
      [[82, 184, 30], [182, 170, 24], [286, 204, 28], [112, 304, 26], [240, 320, 34], [190, 430, 30]],
      [[98, 196, 28], [214, 172, 24], [294, 238, 26], [100, 332, 30], [232, 308, 30], [188, 432, 32]],
      [[72, 214, 28], [176, 176, 26], [282, 196, 30], [126, 312, 24], [250, 352, 32], [184, 438, 28]]
    ];
    const spots = Phaser.Utils.Array.GetRandom(spotLayouts);
    this.bubbles = spots.map(([x, y, radius], index) => this.createBubbleCluster(x, y, radius, index));
    const scrubAt = (pointer) => {
      if (this.playLocked) return;
      this.bubbles.forEach((bubble) => {
        if (bubble.getData("cleared")) return;
        const radius = bubble.getData("radius");
        const recent = bubble.getData("lastScrubAt") ?? 0;
        if (Phaser.Math.Distance.Between(pointer.x, pointer.y, bubble.x, bubble.y) <= radius + 18 && this.time.now - recent > 65) {
          bubble.setData("lastScrubAt", this.time.now);
          const nextHp = bubble.getData("hp") - 1;
          bubble.setData("hp", nextHp);
          bubble.setAlpha(Phaser.Math.Clamp(0.35 + nextHp * 0.18, 0.25, 1));
          bubble.setScale(Phaser.Math.Clamp(0.62 + nextHp * 0.12, 0.5, 1.1));
          if (nextHp <= 0) {
            bubble.setData("cleared", true);
            this.tweens.add({
              targets: bubble,
              scale: 1.22,
              alpha: 0,
              duration: 180,
              onComplete: () => bubble.destroy()
            });
            this.addScore(1, "보글보글 거품이 사라졌어!");
          }
        }
      });
    };
    const onDown = (pointer) => scrubAt(pointer);
    const onMove = (pointer) => {
      if (pointer.isDown) scrubAt(pointer);
    };
    this.input.on("pointerdown", onDown);
    this.input.on("pointermove", onMove);
    this.registerCleanup(() => {
      this.input.off("pointerdown", onDown);
      this.input.off("pointermove", onMove);
    });
  }

  createBubbleCluster(x, y, radius, index) {
    const bubble = this.add.container(x, y);
    const core = this.add.circle(0, 0, radius, 0xcff4ff, 0.74).setStrokeStyle(3, 0xffffff, 0.98);
    const sideA = this.add.circle(-radius * 0.55, radius * 0.1, radius * 0.42, 0xe8fbff, 0.62).setStrokeStyle(2, 0xffffff, 0.9);
    const sideB = this.add.circle(radius * 0.48, -radius * 0.18, radius * 0.34, 0xe8fbff, 0.58).setStrokeStyle(2, 0xffffff, 0.88);
    const shine = this.add.circle(-radius * 0.22, -radius * 0.24, Math.max(5, radius * 0.18), 0xffffff, 0.72);
    bubble.add([core, sideA, sideB, shine]);
    bubble.setDepth(10);
    bubble.setData("hp", 3);
    bubble.setData("radius", radius);
    this.tweens.add({
      targets: bubble,
      y: y - 6,
      duration: 820 + index * 90,
      yoyo: true,
      repeat: -1
    });
    return bubble;
  }

  build_blanketSet() {
    this.add.ellipse(WIDTH / 2, 404, 244, 138, 0xd8efc4, 0.64).setStrokeStyle(4, 0xffffff, 0.82);
    this.add.ellipse(WIDTH / 2, 404, 196, 108, 0xfdf5e7, 0.86).setStrokeStyle(3, 0xd7c6a6, 0.75);
    this.add.ellipse(152, 362, 74, 34, 0xf4f6ff, 0.95).setStrokeStyle(2, 0xffffff, 0.9);
    this.add.ellipse(236, 362, 74, 34, 0xf4f6ff, 0.95).setStrokeStyle(2, 0xffffff, 0.9);
    const targetLayouts = [
      {
        pillow: { x: 147, y: 362 },
        blanket: { x: 195, y: 418 },
        plush: { x: 270, y: 412 },
        star: { x: 126, y: 462 },
        moon: { x: 282, y: 462 }
      },
      {
        pillow: { x: 238, y: 360 },
        blanket: { x: 195, y: 420 },
        plush: { x: 124, y: 414 },
        star: { x: 284, y: 462 },
        moon: { x: 120, y: 458 }
      },
      {
        pillow: { x: 152, y: 356 },
        blanket: { x: 198, y: 424 },
        plush: { x: 258, y: 446 },
        star: { x: 122, y: 420 },
        moon: { x: 284, y: 378 }
      }
    ];
    this.blanketTargets = Phaser.Utils.Objects.DeepCopy(Phaser.Utils.Array.GetRandom(targetLayouts));
    Object.values(this.blanketTargets).forEach((target) => {
      const glow = this.add.circle(target.x, target.y, 28, 0xfff2a8, 0.22).setStrokeStyle(3, 0xffffff, 0.55);
      const hint = this.add.circle(target.x, target.y, 18, 0xfff5b9, 0.34).setStrokeStyle(2, 0xffffff, 0.55);
      this.tweens.add({ targets: glow, alpha: 0.58, scale: 1.22, duration: 720, repeat: -1, yoyo: true });
      this.tweens.add({ targets: hint, alpha: 0.64, scale: 1.18, duration: 640, repeat: -1, yoyo: true });
    });

    const items = Phaser.Utils.Array.Shuffle([
      ["pillow", 82, 196],
      ["blanket", 198, 184],
      ["plush", 308, 206],
      ["star", 108, 518],
      ["moon", 292, 520]
    ]);
    items.forEach(([kind, homeX, homeY]) => {
      const item = this.createBlanketItem(kind, homeX, homeY);
      item.setData("homeX", homeX);
      item.setData("homeY", homeY);
      item.setData("kind", kind);
      item.setDepth(14);
      const handle = this.add.rectangle(homeX, homeY, 92, 92, 0xffffff, 0.001)
        .setDepth(15)
        .setInteractive({ useHandCursor: true });
      handle.setData("item", item);
      this.input.setDraggable(handle);
      this.registerGameplayNode(handle);
      handle.on("dragstart", () => {
        if (this.playLocked || item.getData("placed")) return;
        item.setDepth(20);
        handle.setDepth(21);
      });
      handle.on("drag", (_pointer, dragX, dragY) => {
        if (this.playLocked || item.getData("placed")) return;
        const nextX = Phaser.Math.Clamp(dragX, this.fieldRect.left + 24, this.fieldRect.right - 24);
        const nextY = Phaser.Math.Clamp(dragY, this.fieldRect.top + 24, this.fieldRect.bottom - 16);
        item.setPosition(nextX, nextY);
        handle.setPosition(nextX, nextY);
      });
      handle.on("dragend", () => {
        if (this.playLocked || item.getData("placed")) return;
        const target = this.blanketTargets[kind];
        if (Phaser.Math.Distance.Between(item.x, item.y, target.x, target.y) <= 70) {
          item.setData("placed", true);
          handle.disableInteractive();
          this.tweens.add({
            targets: [item, handle],
            x: target.x,
            y: target.y,
            duration: 160,
            onComplete: () => this.addScore(1, "포근한 잠자리가 준비됐어!")
          });
        } else {
          this.tweens.add({
            targets: [item, handle],
            x: item.getData("homeX"),
            y: item.getData("homeY"),
            duration: 180
          });
        }
      });
    });
  }

  createBlanketItem(kind, x, y) {
    const item = this.add.container(x, y);
    if (kind === "pillow") {
      item.add([
        this.add.ellipse(0, 0, 58, 38, 0xf7f9ff, 1).setStrokeStyle(3, 0xffffff, 0.95),
        this.add.ellipse(0, 0, 42, 24, 0xdfe8ff, 0.86)
      ]);
    } else if (kind === "blanket") {
      item.add([
        this.add.rectangle(0, 4, 64, 52, 0xf5cc67, 1).setStrokeStyle(3, 0xffffff, 0.9),
        this.add.star(-14, -4, 5, 5, 10, 0xfff4bf, 0.92),
        this.add.star(12, 8, 5, 4, 8, 0xfff4bf, 0.92)
      ]);
    } else if (kind === "plush") {
      item.add([
        this.add.circle(0, 8, 18, 0xf0b8c3, 1).setStrokeStyle(2, 0xffffff, 0.88),
        this.add.circle(0, -12, 14, 0xf0b8c3, 1).setStrokeStyle(2, 0xffffff, 0.88),
        this.add.ellipse(-8, -26, 10, 20, 0xf0b8c3, 1).setAngle(-14),
        this.add.ellipse(8, -26, 10, 20, 0xf0b8c3, 1).setAngle(14),
        this.add.circle(-4, -14, 2, 0x5d4327, 1),
        this.add.circle(4, -14, 2, 0x5d4327, 1)
      ]);
    } else if (kind === "star") {
      item.add([
        this.add.star(0, 0, 5, 10, 22, 0xffdd67, 1).setStrokeStyle(2, 0xffffff, 0.88),
        this.add.circle(0, 0, 4, 0xfff5d8, 0.9)
      ]);
    } else {
      item.add([
        this.add.arc(0, 0, 22, 40, 320, false, 0xbfd4ff, 1).setStrokeStyle(3, 0xffffff, 0.88),
        this.add.circle(8, -12, 4, 0xffffff, 0.78)
      ]);
    }
    return item;
  }

  build_starFollow() {
    const layouts = [
      [[195, 190], [104, 274], [286, 274], [122, 420], [268, 420]],
      [[195, 186], [90, 288], [300, 286], [138, 406], [252, 418]],
      [[194, 212], [110, 300], [284, 248], [126, 430], [276, 390]]
    ];
    const spots = Phaser.Utils.Array.GetRandom(layouts);
    this.starNodes = spots.map(([x, y], index) => this.createStarNode(x, y, index));
    this.starOrder = Phaser.Utils.Array.Shuffle([0, 1, 2, 3, 4]);
    this.roundLength = 3;
    this.sequenceInputIndex = 0;
    this.sequenceShowing = true;
    this.currentSequence = [];
    this.playStarRound();
  }

  createStarNode(x, y, index) {
    const halo = this.add.circle(0, 0, 28, 0xfff0b3, 0.18);
    const star = this.add.star(0, 0, 5, 14, 30, 0xffe17a, 0.98).setStrokeStyle(3, 0xffffff, 0.92);
    const spark = this.fitImage(this.add.image(0, -36, "guideSparkle"), 16, 16).setAlpha(0.26);
    const node = this.add.container(x, y, [halo, star, spark]);
    node.setSize(72, 72);
    node.setInteractive(new Phaser.Geom.Circle(0, 0, 36), Phaser.Geom.Circle.Contains);
    node.setData("index", index);
    node.setData("halo", halo);
    node.setData("spark", spark);
    node.setDepth(10);
    const hit = this.add.circle(x, y, 42, 0xffffff, 0.001).setDepth(11).setInteractive({ useHandCursor: true });
    this.registerGameplayNode(hit);
    hit.on("pointerdown", () => {
      if (this.playLocked || this.sequenceShowing) return;
      const expected = this.currentSequence[this.sequenceInputIndex];
      if (index !== expected) {
        this.setHelpText("괜찮아. 반짝이는 순서를 다시 보여줄게.");
        this.sequenceShowing = true;
        this.time.delayedCall(480, () => this.playStarRound());
        return;
      }
      this.flashStar(node, false);
      this.sequenceInputIndex += 1;
      if (this.sequenceInputIndex >= this.currentSequence.length) {
        this.addScore(1, "반짝반짝! 순서를 잘 따라왔어.");
        if (!this.playLocked) {
          this.roundLength = Math.min(5, 3 + this.score);
          this.time.delayedCall(520, () => this.playStarRound());
        }
      }
    });
    return node;
  }

  flashStar(node, keepGlow) {
    const halo = node.getData("halo");
    const spark = node.getData("spark");
    this.tweens.add({
      targets: [node],
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 180,
      yoyo: true
    });
    this.tweens.add({
      targets: halo,
      alpha: keepGlow ? 0.6 : 0.46,
      scale: 1.4,
      duration: 220,
      yoyo: true
    });
    this.tweens.add({
      targets: spark,
      alpha: 0.95,
      y: spark.y - 10,
      duration: 220,
      yoyo: true
    });
  }

  playStarRound() {
    if (this.playLocked) return;
    this.sequenceShowing = true;
    this.sequenceInputIndex = 0;
    this.currentSequence = this.starOrder.slice(0, this.roundLength);
    this.setHelpText("반짝이는 별을 먼저 보고 기억해 둬!");
    this.starNodes.forEach((node) => {
      node.setScale(1);
      node.getData("halo").setAlpha(0.18);
      node.getData("spark").setAlpha(0.26).setY(-36);
    });
    this.currentSequence.forEach((starIndex, orderIndex) => {
      this.time.delayedCall(420 + orderIndex * 420, () => {
        this.flashStar(this.starNodes[starIndex], true);
      });
    });
    this.time.delayedCall(420 + this.currentSequence.length * 420, () => {
      this.sequenceShowing = false;
      this.setHelpText("이제 같은 순서로 별을 차례로 눌러 줘!");
    });
  }

  build_memoryCards() {
    this.add.rectangle(WIDTH / 2, 330, 304, 286, 0xfff4d7, 0.54).setStrokeStyle(3, 0xffffff, 0.76);
    this.openCards = [];
    this.memoryBusy = false;
    const faceKeys = Phaser.Utils.Array.Shuffle([
      "hungryFx",
      "guideSparkle",
      "sleepFx",
      "happyFx",
      "hungryFx",
      "guideSparkle",
      "sleepFx",
      "happyFx"
    ]);
    faceKeys.forEach((faceKey, index) => {
      const x = 82 + (index % 4) * 75 + Phaser.Math.Between(-4, 4);
      const y = 236 + Math.floor(index / 4) * 126 + Phaser.Math.Between(-4, 4);
      const card = this.createMemoryCard(x, y, faceKey);
      const hit = this.add.rectangle(x, y, 88, 108, 0xffffff, 0.001).setDepth(11).setInteractive({ useHandCursor: true });
      hit.setData("card", card);
      this.registerGameplayNode(hit);
      hit.on("pointerdown", () => {
        if (this.playLocked || this.memoryBusy || card.getData("matched") || card.getData("open")) return;
        this.flipMemoryCard(card, true);
        this.openCards.push(card);
        if (this.openCards.length === 2) {
          const [a, b] = this.openCards;
          this.memoryBusy = true;
          const matched = a.getData("faceKey") === b.getData("faceKey");
          this.time.delayedCall(420, () => {
            if (matched) {
              a.setData("matched", true);
              b.setData("matched", true);
              this.addScore(1, "짝을 찾았어! 기억력이 반짝이네.");
            } else {
              this.flipMemoryCard(a, false);
              this.flipMemoryCard(b, false);
              this.setHelpText("괜찮아. 다른 그림을 다시 찾아보자.");
            }
            this.openCards = [];
            this.memoryBusy = false;
          });
        }
      });
    });
  }

  createMemoryCard(x, y, faceKey) {
    const panel = this.add.rectangle(0, 0, 80, 96, 0xfffbef, 1).setStrokeStyle(4, 0xd2b26d, 0.96);
    const backSpark = this.fitImage(this.add.image(0, 0, "guideSparkle"), 28, 28).setAlpha(0.72);
    const faceGlow = this.add.circle(0, 0, 30, 0xffffff, 0.22).setVisible(false);
    const face = this.fitImage(this.add.image(0, 0, faceKey), 68, 68).setVisible(false);
    face.setTint(0xffffff);
    face.setAlpha(1);
    const card = this.add.container(x, y, [panel, backSpark, faceGlow, face]);
    card.setSize(80, 96);
    card.setData("backSpark", backSpark);
    card.setData("faceGlow", faceGlow);
    card.setData("face", face);
    card.setData("faceKey", faceKey);
    return card;
  }

  flipMemoryCard(card, showFace) {
    card.setData("open", showFace);
    const backSpark = card.getData("backSpark");
    const faceGlow = card.getData("faceGlow");
    const face = card.getData("face");
    this.tweens.add({
      targets: card,
      scaleX: 0.08,
      duration: 110,
      onComplete: () => {
        backSpark.setVisible(!showFace);
        faceGlow.setVisible(showFace);
        face.setVisible(showFace);
        this.tweens.add({ targets: card, scaleX: 1, duration: 110 });
      }
    });
  }

  build_cloudJump() {
    this.jumpZoneCenter = WIDTH / 2;
    this.jumpWindowWidth = 108;
    this.jumpBaseWindowWidth = 108;
    this.jumpAttempts = 0;
    this.add.rectangle(WIDTH / 2, 304, 248, 36, 0xc7ebff, 0.84).setStrokeStyle(3, 0xffffff, 0.9);
    this.jumpZone = this.add.rectangle(this.jumpZoneCenter, 304, this.jumpWindowWidth, 36, 0x92d36e, 0.96).setStrokeStyle(2, 0xffffff, 0.88);
    this.jumpMarker = this.add.container(84, 304);
    this.jumpMarker.add([
      this.add.ellipse(0, 0, 38, 24, 0xffffff, 0.96).setStrokeStyle(2, 0xcfeeff, 0.9),
      this.add.circle(-10, 0, 10, 0xffffff, 0.98),
      this.add.circle(8, -2, 12, 0xffffff, 0.98)
    ]);
    this.jumpMarker.setDepth(10);
    this.jumpTween = this.tweens.add({
      targets: this.jumpMarker,
      x: 306,
      duration: 1200,
      repeat: -1,
      yoyo: true,
      ease: "Sine.inOut"
    });
    this.registerCleanup(() => this.jumpTween?.remove());
    this.add.rectangle(WIDTH / 2, 468, 238, 88, 0xfff7df, 0.42);
    const jumpButton = this.addButton(WIDTH / 2, 468, 210, 66, "점프!", "buttonGreen", () => {
      if (this.playLocked) return;
      this.jumpAttempts += 1;
      const diff = Math.abs(this.jumpMarker.x - this.jumpZoneCenter);
      const hit = diff <= this.jumpWindowWidth / 2;
      if (hit) {
        this.addScore(1, "와! 초록 구름 위에 가볍게 착지했어.");
        this.jumpZoneCenter = Phaser.Math.Between(132, 258);
        this.jumpZone.x = this.jumpZoneCenter;
      } else {
        this.setHelpText("조금만 더 기다렸다가 초록빛일 때 눌러 줘!");
      }
      this.jumpWindowWidth = Phaser.Math.Linear(this.jumpBaseWindowWidth, 64, Math.min(1, this.jumpAttempts / this.goal));
      this.jumpZone.setScale(this.jumpWindowWidth / this.jumpBaseWindowWidth, 1);
      this.tweens.add({ targets: this.jumpZone, alpha: 0.4, duration: 90, yoyo: true });
      if (this.jumpAttempts >= this.goal && !this.playLocked) this.finish();
    }, 24);
    this.registerGameplayNode(jumpButton.button);
  }

  build_seedCare() {
    this.seedStep = 0;
    this.seedRound = 0;
    this.seedButtons = [];
    this.seedSequences = Phaser.Utils.Array.Shuffle([
      ["seed", "soil", "water"],
      ["seed", "soil", "water", "sun"],
      ["seed", "water", "soil", "sun"]
    ]);
    this.seedRoundBadge = this.add.text(WIDTH / 2, 176, "1 / 3", {
      fontFamily: "Arial",
      fontSize: "18px",
      fontStyle: "bold",
      color: "#7a5d2f",
      stroke: "#fff8df",
      strokeThickness: 4
    }).setOrigin(0.5);
    this.add.ellipse(WIDTH / 2, 364, 188, 118, 0xd9f1c7, 0.34).setStrokeStyle(3, 0xffffff, 0.46);
    this.add.ellipse(WIDTH / 2, 382, 230, 78, 0xa06e48, 0.16);
    this.seedSprout = this.add.container(WIDTH / 2, 364, [
      this.add.ellipse(0, 18, 74, 28, 0x9c6d45, 0.48),
      this.add.rectangle(0, 14, 68, 20, 0x94633d, 0.9),
      this.add.rectangle(-7, -6, 8, 20, 0x7bc85b, 0.3),
      this.add.ellipse(-14, -16, 18, 10, 0x91d971, 0.3).setAngle(-20),
      this.add.ellipse(2, -20, 18, 10, 0x91d971, 0.3).setAngle(26)
    ]);
    const buttonLayouts = [
      [["seed", 84, 246], ["soil", 194, 228], ["water", 304, 246], ["sun", 194, 494]],
      [["seed", 96, 270], ["soil", 292, 260], ["water", 118, 470], ["sun", 270, 470]],
      [["seed", 90, 246], ["soil", 300, 240], ["water", 286, 470], ["sun", 108, 470]]
    ];
    const steps = Phaser.Utils.Array.GetRandom(buttonLayouts);
    this.seedCurrentHalo = this.add.circle(steps[0][1], steps[0][2], 52, 0xfff0a8, 0.16)
      .setStrokeStyle(3, 0xffffff, 0.4)
      .setDepth(10);
    this.tweens.add({ targets: this.seedCurrentHalo, alpha: 0.42, scale: 1.16, duration: 680, repeat: -1, yoyo: true });
    steps.forEach(([kind, x, y], index) => {
      const button = this.createSeedButton(kind, x, y);
      const hit = this.add.circle(x, y, 44, 0xffffff, 0.001).setDepth(11).setInteractive({ useHandCursor: true });
      button.setData("kind", kind);
      button.setData("hit", hit);
      this.registerGameplayNode(hit);
      hit.on("pointerdown", () => {
        if (this.playLocked) return;
        const sequence = this.seedSequences[Math.min(this.seedRound, this.seedSequences.length - 1)];
        if (kind !== sequence[this.seedStep]) {
          this.resetSeedRound();
          this.setHelpText("순서를 다시 천천히 떠올려 보자.");
          return;
        }
        button.setAlpha(0.42);
        this.seedStep += 1;
        if (this.seedStep >= 2) this.seedSprout.list[2].setAlpha(0.68);
        if (this.seedStep >= 3) {
          this.seedSprout.list[3].setAlpha(0.92);
          this.seedSprout.list[4].setAlpha(0.92);
        }
        const nextKind = sequence[this.seedStep];
        const nextButton = this.seedButtons.find((candidate) => candidate.getData("kind") === nextKind);
        const nextHit = nextButton?.getData("hit");
        if (nextHit && this.seedCurrentHalo) {
          this.seedCurrentHalo.setPosition(nextHit.x, nextHit.y);
        }
        if (this.seedStep >= sequence.length) {
          this.addScore(1, "새싹이 쏙 올라왔어!");
          this.tweens.add({ targets: this.seedSprout, y: this.seedSprout.y - 10, duration: 260, yoyo: true });
          this.time.delayedCall(520, () => {
            this.seedRound += 1;
            if (!this.playLocked) this.resetSeedRound();
          });
        }
      });
      this.seedButtons.push(button);
    });
    this.resetSeedRound();
  }

  createSeedButton(kind, x, y) {
    const button = this.add.container(x, y);
    const base = this.add.circle(0, 0, 38, 0xfff8e5, 0.9).setStrokeStyle(3, 0xffffff, 0.92);
    button.add(base);
    if (kind === "seed") {
      button.add(this.add.ellipse(0, 0, 22, 30, 0xc78f54, 0.98).setAngle(14));
    } else if (kind === "soil") {
      button.add(this.add.rectangle(0, 10, 34, 16, 0x9b6941, 0.96));
      button.add(this.add.ellipse(0, 4, 34, 14, 0xb57a4b, 0.96));
    } else if (kind === "water") {
      button.add(this.add.triangle(0, -2, 0, -20, 14, 8, -14, 8, 0x7ed6ef, 0.98));
      button.add(this.add.circle(0, 8, 11, 0x7ed6ef, 0.98));
    } else {
      button.add(this.add.circle(0, 0, 16, 0xffdd67, 1).setStrokeStyle(2, 0xffffff, 0.86));
      for (let ray = 0; ray < 8; ray += 1) {
        const line = this.add.rectangle(0, -24, 4, 16, 0xffed9c, 0.98);
        line.setAngle(ray * 45);
        button.add(line);
      }
    }
    button.setSize(80, 80);
    return button;
  }

  resetSeedRound() {
    this.seedStep = 0;
    this.seedButtons.forEach((node) => node.setAlpha(1));
    this.seedSprout.list[2].setAlpha(0.3);
    this.seedSprout.list[3].setAlpha(0.3);
    this.seedSprout.list[4].setAlpha(0.3);
    this.seedRoundBadge?.setText(`${Math.min(this.seedRound + 1, 3)} / 3`);
    const sequence = this.seedSequences[Math.min(this.seedRound, this.seedSequences.length - 1)] ?? [];
    const nextKind = sequence[0];
    const nextButton = this.seedButtons.find((button) => button.getData("kind") === nextKind);
    const hit = nextButton?.getData("hit");
    if (hit && this.seedCurrentHalo) {
      this.seedCurrentHalo.setPosition(hit.x, hit.y);
    }
  }

  build_clueFind() {
    const clueLayouts = [
      [[82, 206, 0.24], [304, 222, 0.22], [116, 336, 0.26], [276, 408, 0.22], [196, 512, 0.28]],
      [[102, 222, 0.24], [286, 248, 0.22], [92, 388, 0.26], [292, 432, 0.22], [206, 520, 0.28]],
      [[78, 242, 0.24], [292, 212, 0.22], [140, 346, 0.26], [252, 446, 0.22], [198, 500, 0.28]]
    ];
    const clues = Phaser.Utils.Array.GetRandom(clueLayouts);
    clues.forEach(([x, y, alpha], index) => {
      const clue = this.createFootprint(x, y, alpha);
      clue.setDepth(10);
      clue.setData("found", false);
      const hit = this.add.circle(x, y, 36, 0xffffff, 0.001).setDepth(11).setInteractive({ useHandCursor: true });
      hit.setData("clue", clue);
      this.registerGameplayNode(hit);
      this.tweens.add({
        targets: clue,
        alpha: alpha + 0.18,
        duration: 850 + index * 90,
        repeat: -1,
        yoyo: true
      });
      hit.on("pointerdown", () => {
        if (this.playLocked || clue.getData("found")) return;
        clue.setData("found", true);
        hit.disableInteractive();
        const foundMark = this.add.circle(x, y, 26, 0x9de36f, 0.42).setStrokeStyle(3, 0xffffff, 0.88).setDepth(9);
        this.tweens.add({ targets: foundMark, alpha: 0.74, scale: 1.18, duration: 180 });
        this.tweens.add({
          targets: clue,
          scale: 1.18,
          alpha: 1,
          duration: 170,
          yoyo: true
        });
        this.addScore(1, "반짝! 숨어 있던 단서를 찾았어.");
      });
    });
  }

  createFootprint(x, y, alpha) {
    const clue = this.add.container(x, y);
    clue.add([
      this.add.ellipse(0, 8, 22, 30, 0xffeab0, alpha).setStrokeStyle(2, 0xffffff, alpha + 0.18),
      this.add.circle(-10, -12, 4, 0xffeab0, alpha + 0.06),
      this.add.circle(-2, -18, 4, 0xffeab0, alpha + 0.06),
      this.add.circle(8, -16, 4, 0xffeab0, alpha + 0.06),
      this.fitImage(this.add.image(0, -28, "guideSparkle"), 14, 14).setAlpha(alpha + 0.1)
    ]);
    return clue;
  }
}

class CollectionScene extends BaseScene {

  constructor() {
    super("CollectionScene");
  }

  create(data = {}) {
    let state = refreshDailyPromise(this.state, Date.now());
    const progress = applyProgressEvent(state, { type: "collection_open" }, Date.now());
    state = progress.state;
    this.state = state;
    const creatureCollection = getAdultCollectionEntries(state.collection);
    this.addPaperBackground("bgAlbum");
    this.addNameplate("도감");
    const stickerSummary = getStickerAlbumSummary(state.stickers);
    const currentPage = Math.max(0, Number(data.page ?? 0));
    const totalPages = state.collectionTab === "stickers"
      ? Math.max(1, Math.ceil(STICKER_DEFS.length / 9))
      : Math.max(1, Math.ceil(creatureCollection.length / 9));
    const page = Math.min(currentPage, totalPages - 1);
    const titleText = state.collectionTab === "stickers"
      ? `스티커 ${stickerSummary.ownedCount}/${stickerSummary.total}`
      : `찾은 친구 ${creatureCollection.length}마리`;
    this.fitImage(this.add.image(WIDTH / 2, 116, "panelPaper"), 250, 46);
    this.addSmallText(WIDTH / 2, 116, titleText, 19);
    this.fitImage(this.add.image(WIDTH / 2, 661, "panelPaper"), 118, 40).setAlpha(0.96);
    this.add.text(WIDTH / 2, 661, `페이지 ${page + 1} / ${totalPages}`, {
      fontFamily: "Arial",
      fontSize: "13px",
      fontStyle: "bold",
      color: "#8d6f46"
    }).setOrigin(0.5);

    this.addButton(128, 160, 120, 38, "친구 도감", state.collectionTab === "creatures" ? "buttonGreen" : "buttonYellow", () => {
      const next = { ...this.state, collectionTab: "creatures" };
      this.state = next;
      this.scene.restart({ page: 0 });
    }, 15);
    this.addButton(262, 160, 120, 38, "스티커", state.collectionTab === "stickers" ? "buttonOrange" : "buttonYellow", () => {
      const next = { ...this.state, collectionTab: "stickers" };
      this.state = next;
      this.scene.restart({ page: 0 });
    }, 15);

    if (state.collectionTab === "stickers") {
      this.renderStickerAlbum(state, page);
    } else {
      this.renderCreatureAlbum(state, page);
    }

    const prevDisabled = page <= 0;
    const nextDisabled = page >= totalPages - 1;
    const prev = this.addButton(118, 700, 110, 42, "이전", prevDisabled ? "buttonYellow" : "buttonAqua", () => {
      if (!prevDisabled) this.scene.restart({ page: page - 1 });
    }, 16);
    const next = this.addButton(272, 700, 110, 42, "다음", nextDisabled ? "buttonYellow" : "buttonAqua", () => {
      if (!nextDisabled) this.scene.restart({ page: page + 1 });
    }, 16);
    if (prevDisabled) {
      prev.button.setAlpha(0.72);
      prev.text.setAlpha(0.72);
    }
    if (nextDisabled) {
      next.button.setAlpha(0.72);
      next.text.setAlpha(0.72);
    }

    this.addButton(WIDTH / 2, 752, 210, 54, state.run ? "돌보기" : "알 고르기", "buttonGreen", () => {
      this.scene.start(state.run ? "CareScene" : "EggSelectScene");
    }, 18);
  }

  renderCreatureAlbum(state, page = 0) {
    const slots = getAdultCollectionEntries(state.collection).slice(page * 9, page * 9 + 9);
    const { slotW, slotH, points } = this.getAlbumGridPoints("creatures");
    for (let i = 0; i < 9; i += 1) {
      const { x, y } = points[i];
      const slotPanel = this.fitImage(this.add.image(x, y, "panelPaper"), slotW, slotH);
      slotPanel.setTint(slots[i] ? 0xfff6e8 : 0xf8efdc);
      slotPanel.setAlpha(slots[i] ? 0.96 : 0.74);
      if (slots[i]) {
        this.addCollectionThumbnail(x, y, slots[i]);
        if (i === slots.length - 1) this.fitImage(this.add.image(x + slotW / 2 - 13, y - slotH / 2 + 13, "newDex"), 28, 28).setDepth(6);
      } else {
        this.add.text(x, y - 8, "?", {
          fontFamily: "Arial",
          fontSize: "42px",
          fontStyle: "bold",
          color: "#a69a84"
        }).setOrigin(0.5);
        this.add.text(x, y + 24, "아직 몰라", {
          fontFamily: "Arial",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#8a7b61"
        }).setOrigin(0.5);
      }
    }
  }

  renderStickerAlbum(state, page = 0) {
    const summary = getStickerAlbumSummary(state.stickers);
    this.fitImage(this.add.image(WIDTH / 2, 199, "panelPaper"), 286, 44).setAlpha(0.96);
    this.add.text(WIDTH / 2, 191, summary.text, {
      fontFamily: "Arial",
      fontSize: "13px",
      fontStyle: "bold",
      color: "#65492b",
      align: "center",
      wordWrap: { width: 250 }
    }).setOrigin(0.5);
    this.add.text(WIDTH / 2, 207, "새로 받은 스티커는 반짝 표시가 보여!", {
      fontFamily: "Arial",
      fontSize: "9px",
      fontStyle: "bold",
      color: "#8d6f46"
    }).setOrigin(0.5);

    const ownedSet = new Set(state.stickers.owned);
    const newSet = new Set(state.stickers.newlyEarned);
    const stickers = STICKER_DEFS.slice(page * 9, page * 9 + 9);
    const { slotW, slotH, points } = this.getAlbumGridPoints("stickers");
    for (let index = 0; index < 9; index += 1) {
      const sticker = stickers[index];
      const { x, y } = points[index];
      const slotPanel = this.fitImage(this.add.image(x, y, "panelPaper"), slotW, slotH);
      slotPanel.setTint(ownedSet.has(sticker?.id) ? 0xfff6e8 : 0xf8efdc);
      slotPanel.setAlpha(ownedSet.has(sticker?.id) ? 0.9 : 0.84);
      if (!sticker) {
        continue;
      }
      if (ownedSet.has(sticker.id)) {
        this.addStickerBadge(x, y - 2, sticker, { size: 44, label: false });
        if (newSet.has(sticker.id)) {
          this.fitImage(this.add.image(x + slotW / 2 - 12, y - slotH / 2 + 14, "newDex"), 28, 28);
        }
      } else {
        this.add.text(x, y - 8, "?", {
          fontFamily: "Arial",
          fontSize: "34px",
          fontStyle: "bold",
          color: "#ae9a7f"
        }).setOrigin(0.5);
        this.add.text(x, y + 24, "아직 비밀", {
          fontFamily: "Arial",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#887457"
        }).setOrigin(0.5);
      }
    }
  }

  getAlbumGridPoints(mode) {
    const slotW = mode === "stickers" ? 104 : 112;
    const slotH = mode === "stickers" ? 88 : 96;
    const columns = [74, 195, 316];
    const rows = mode === "stickers" ? [254, 425, 596] : [246, 410, 574];
    const points = [];
    rows.forEach((y) => {
      columns.forEach((x) => {
        points.push({ x, y });
      });
    });
    return { slotW, slotH, points };
  }
}

class ResultScene extends BaseScene {
  constructor() {
    super("ResultScene");
  }

  create(data) {
    const type = data.type ?? "hatch";
    const earnedStickerIds = Array.isArray(data.earnedStickerIds) ? [...new Set(data.earnedStickerIds)] : [];
    const earnedStickers = earnedStickerIds.map((stickerId) => getStickerDefinition(stickerId)).filter(Boolean);
    this.playSound(type === "hatch" ? "hatch" : "evolve");
    this.addPaperBackground(type === "hatch" ? "bgRoom" : "bgAlbum");
    this.addNameplate(type === "hatch" ? "부화했어!" : "성장했어!");

    const glow = this.fitImage(this.add.image(WIDTH / 2, 322, type === "hatch" ? "hatchGlow" : "evolveGlow"), 284, 240).setAlpha(0.85);
    const key = type === "hatch" && this.state.run ? childKey(this.state.run) : data.adult;
    this.addCharacterImage(WIDTH / 2, 330, key, type === "hatch" ? 224 : 258, type === "hatch" ? 224 : 258);
    this.tweens.add({ targets: glow, angle: 360, duration: 6000, repeat: -1 });

    if (type === "evolve") this.fitImage(this.add.image(286, 220, "newDex"), 72, 72);
    this.fitImage(this.add.image(WIDTH / 2, 562, "panelPaper"), 328, earnedStickers.length ? 148 : 124);
    const resultText = type === "hatch"
      ? "작은 친구가 부화했어!\n이제 많이 돌보며 성장시켜 보자!"
      : `도감에 새 친구가 기록됐어!\n${describeEvolutionPreviewResult(data.preview, data.adult)}`;
    this.add.text(WIDTH / 2, earnedStickers.length ? 537 : 552, resultText, {
      fontFamily: "Arial",
      fontSize: type === "evolve" ? "18px" : "20px",
      fontStyle: "bold",
      color: "#5d4327",
      align: "center",
      lineSpacing: 9
    }).setOrigin(0.5);

    if (earnedStickers.length) {
      this.add.text(WIDTH / 2, 600, "이번에 받은 반짝 보상", {
        fontFamily: "Arial",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#8a6a42"
      }).setOrigin(0.5);
      earnedStickers.slice(0, 3).forEach((sticker, index) => {
        const x = WIDTH / 2 + (index - (earnedStickers.length - 1) / 2) * 84;
        this.addStickerBadge(x, 642, sticker, { size: 44, label: true });
      });
    }

    this.addButton(WIDTH / 2, 742, 236, 60, type === "hatch" ? "계속 돌보기" : "알 고르기", "buttonYellow", () => {
      this.state = clearNewStickerFlags(this.state);
      this.scene.start(type === "hatch" ? "CareScene" : "EggSelectScene");
    }, 20);
  }
}

const config = {
  type: Phaser.AUTO,
  parent: "app",
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: "#fff7dc",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  render: {
    pixelArt: false,
    antialias: true
  },
  scene: [BootScene, SplashScene, EggSelectScene, CareScene, MinigameScene, CollectionScene, ResultScene]
};

window.__CHICKEN_GAME__ = new Phaser.Game(config);

