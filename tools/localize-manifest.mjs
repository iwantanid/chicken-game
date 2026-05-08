import { existsSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const manifestPath = path.join(root, "assets", "manifest.json");

const FRAME_SIZE = Object.freeze({
  egg: 256,
  child: 320,
  adult: 360
});

const THEMES = Object.freeze({
  leaf: "\uC78E\uC0C8",
  drop: "\uBB3C\uBC29\uC6B8",
  spark: "\uBC18\uC9DD",
  flame: "\uBD88\uC528",
  cloud: "\uAD6C\uB984",
  moon: "\uB2EC\uBE5B",
  stone: "\uB3CC\uBA69\uC774",
  berry: "\uC5F4\uB9E4"
});

const PERSONALITIES = Object.freeze({
  care: "\uB2E4\uC815",
  play: "\uD65C\uBC1C",
  sleep: "\uD3EC\uADFC",
  mystery: "\uC2E0\uBE44"
});

const RESULT_TYPES = Object.freeze({
  balanced: "\uADE0\uD615\uD615",
  lovely: "\uC0AC\uB791\uD615",
  wild: "\uBAA8\uD5D8\uD615",
  wise: "\uC9C0\uD61C\uD615",
  sleepy: "\uAFC8\uC7A0\uD615",
  gourmet: "\uBBF8\uC2DD\uD615",
  rare: "\uD76C\uADC0\uD615",
  neglect: "\uD1A0\uB77C\uC9C4\uD615"
});

const UI_LABELS = Object.freeze({
  feed: "\uBA39\uC774",
  play: "\uB180\uAE30",
  wash: "\uC53B\uAE30",
  sleep: "\uC7AC\uC6B0\uAE30",
  snack: "\uAC04\uC2DD",
  pet: "\uC4F0\uB2E4\uB4EC\uAE30",
  dex: "\uB3C4\uAC10",
  settings: "\uC124\uC815",
  status_panel: "\uC0C1\uD0DC \uD328\uB110",
  top_nameplate: "\uC774\uB984\uD45C",
  speech_heart: "\uD558\uD2B8 \uB9D0\uD48D\uC120"
});

const BACKGROUNDS = Object.freeze({
  room_day: {
    name: "\uB0AE\uC758 \uBC29",
    description: "\uBC1D\uC740 \uC2E4\uB0B4 \uBC30\uACBD\uC785\uB2C8\uB2E4."
  },
  room_night: {
    name: "\uBC24\uC758 \uBC29",
    description: "\uBC24 \uBD84\uC704\uAE30\uC758 \uC2E4\uB0B4 \uBC30\uACBD\uC785\uB2C8\uB2E4."
  },
  room_rain: {
    name: "\uBE44 \uC624\uB294 \uBC29",
    description: "\uBE44 \uC624\uB294 \uB0A0\uC758 \uC2E4\uB0B4 \uBC30\uACBD\uC785\uB2C8\uB2E4."
  }
});

const EXTRA_LABELS = Object.freeze({
  pointer_tap: "\uD0ED \uD3EC\uC778\uD130",
  pointer_drag: "\uB4DC\uB798\uADF8 \uD3EC\uC778\uD130",
  guide_arrow: "\uC548\uB0B4 \uD654\uC0B4\uD45C",
  guide_sparkle: "\uC548\uB0B4 \uBC18\uC9DD\uC784",
  hatch_glow: "\uBD80\uD654 \uBE5B",
  hatch_crack_spark: "\uBD80\uD654 \uBC18\uC9DD \uD30C\uD3B8",
  evolve_glow: "\uC9C4\uD654 \uBE5B",
  evolve_stars: "\uC9C4\uD654 \uBCC4\uBE5B",
  new_dex_badge: "\uC0C8 \uB3C4\uAC10 \uBC30\uC9C0",
  hungry_bubble: "\uBC30\uACE0\uD514 \uB9D0\uD48D\uC120",
  happy_spark: "\uAE30\uC068 \uBC18\uC9DD\uC784",
  clean_sparkle: "\uAE68\uB057\uD568 \uBC18\uC9DD\uC784",
  sleepy_zzz: "\uC878\uB9BC \uD45C\uC2DC",
  messy_dust: "\uBA3C\uC9C0 \uD6A8\uACFC",
  minigame_food_catch: "\uBA39\uC774 \uBC1B\uAE30",
  minigame_star_follow: "\uBCC4 \uB530\uB77C\uAC00\uAE30",
  minigame_bubble_wash: "\uAC70\uD488 \uC53B\uAE30",
  minigame_blanket_set: "\uC774\uBD88 \uC815\uB9AC",
  minigame_memory_cards: "\uCE74\uB4DC \uAE30\uC5B5",
  minigame_cloud_jump: "\uAD6C\uB984 \uC810\uD504",
  minigame_seed_care: "\uC528\uC557 \uB3CC\uBD04",
  minigame_clue_find: "\uB2E8\uC11C \uCC3E\uAE30",
  leaf_overlay: "\uC78E\uC0C8 \uC624\uBC84\uB808\uC774",
  water_overlay: "\uBB3C\uACB0 \uC624\uBC84\uB808\uC774",
  spark_overlay: "\uBC18\uC9DD \uC624\uBC84\uB808\uC774",
  sleep_overlay: "\uC7A0 \uC624\uBC84\uB808\uC774",
  rain_overlay: "\uBE44 \uC624\uBC84\uB808\uC774"
});

const KO = Object.freeze({
  manifestDescription: "\uC6D0\uBCF8 \uC2DC\uD2B8\uC5D0\uC11C \uCD94\uCD9C\uD55C \uADF8\uB9BC \uC5D0\uC14B \uB9E4\uB2C8\uD398\uC2A4\uD2B8\uC785\uB2C8\uB2E4.",
  source: "\uC6D0\uBCF8 \uC2DC\uD2B8 \uCD94\uCD9C \uC5D0\uC14B",
  style: "\uB530\uB73B\uD55C \uC190\uADF8\uB9BC\uD48D \uBAA8\uBC14\uC77C \uD3AB \uAC8C\uC784 \uADF8\uB798\uD53D",
  egg: "\uC54C",
  child: "\uC5B4\uB9B0 \uC0DD\uBA85\uCCB4",
  adult: "\uC131\uC778\uCCB4",
  background: "\uBC30\uACBD",
  ui: "\uD654\uBA74 \uC694\uC18C",
  spritesheet: "\uC2A4\uD504\uB77C\uC774\uD2B8\uC2DC\uD2B8",
  eggDescription: "\uACC4\uC5F4\uB85C \uC2DC\uC791\uD558\uB294 \uC54C\uC785\uB2C8\uB2E4.",
  eggHint: "\uB3CC\uBD04 \uAE30\uB85D\uC5D0 \uB530\uB77C \uB2E4\uB978 \uC5B4\uB9B0 \uC0DD\uBA85\uCCB4\uB85C \uBD80\uD654\uD569\uB2C8\uB2E4.",
  childDescription: "\uC131\uD5A5\uC758 \uC5B4\uB9B0 \uC0DD\uBA85\uCCB4\uC785\uB2C8\uB2E4.",
  childHint: "\uC77C\uC0C1 \uAE30\uB85D\uC774 \uC313\uC774\uBA74 \uC131\uC778\uCCB4\uB85C \uC9C4\uD654\uD569\uB2C8\uB2E4.",
  adultDescription: "\uB3CC\uBD04 \uACB0\uACFC\uB85C \uB9CC\uB098\uB294 \uC131\uC778\uCCB4\uC785\uB2C8\uB2E4.",
  adultHint: "\uB3CC\uBD04 \uAE30\uB85D\uC758 \uACB0\uACFC\uC785\uB2C8\uB2E4.",
  buttonIconDescription: "\uBC84\uD2BC\uACFC \uC544\uC774\uCF58\uC785\uB2C8\uB2E4.",
  extraDescription: "\uD654\uBA74\uC5D0 \uB9DB\uC744 \uB354\uD558\uB294 \uBCF4\uC870 \uC5D0\uC14B\uC785\uB2C8\uB2E4.",
  statusPanelDescription: "\uC0C1\uD0DC \uC218\uCE58\uB97C \uB2F4\uB294 \uD328\uB110\uC785\uB2C8\uB2E4.",
  nameplateDescription: "\uC774\uB984\uACFC \uB2E8\uACC4\uB97C \uB2F4\uB294 \uC774\uB984\uD45C\uC785\uB2C8\uB2E4.",
  speechHeartDescription: "\uCE5C\uBC00\uD55C \uBC18\uC751\uC744 \uB2F4\uB294 \uB9D0\uD48D\uC120\uC785\uB2C8\uB2E4.",
  critical: "\uCCAB \uD654\uBA74 \uD544\uC218",
  lazy: "\uC9C0\uC5F0 \uB85C\uB4DC",
  spriteLazy: "\uB3D9\uC791 \uC7AC\uC0DD \uC2DC \uB85C\uB4DC"
});

const MOTIONS = Object.freeze({
  egg: { idle: 4, hatch: 6 },
  child: { idle: 4, happy: 4, eat: 4, play: 4, wash: 4, sleep: 4, sad: 4 },
  adult: { idle: 4, happy: 4, sleep: 4 }
});

const CRITICAL_EGGS = new Set(["egg_leaf", "egg_drop"]);
const CRITICAL_BACKGROUNDS = new Set(["room_day"]);
const CRITICAL_UI = new Set(["feed", "play", "wash", "sleep"]);

function rel(...parts) {
  return path.posix.join("assets", ...parts);
}

function abs(relativePath) {
  return path.join(root, ...relativePath.split("/"));
}

function listFiles(relativeDir) {
  const dir = abs(relativeDir);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

function exists(relativePath) {
  return existsSync(abs(relativePath));
}

function imagePolicy(kind, id) {
  if (kind === "egg" && CRITICAL_EGGS.has(id)) return "critical";
  return "lazy";
}

function backgroundPolicy(id) {
  return CRITICAL_BACKGROUNDS.has(id) ? "critical" : "lazy";
}

function uiPolicy(id) {
  return CRITICAL_UI.has(id) ? "critical" : "lazy";
}

function commonPolicies(loadPolicy) {
  return {
    loadPolicy,
    loadPolicyLabel: loadPolicy === "critical" ? KO.critical : loadPolicy === "sprite-lazy" ? KO.spriteLazy : KO.lazy,
    errorPolicy: "show-placeholder-on-error"
  };
}

function makeEggs() {
  return Object.keys(THEMES).map((theme) => {
    const id = `egg_${theme}`;
    const themeName = THEMES[theme];
    return {
      id,
      theme,
      name: `${themeName} ${KO.egg}`,
      description: `${themeName} ${KO.eggDescription}`,
      hint: KO.eggHint,
      category: KO.egg,
      file: rel("png", "eggs", `${id}.png`),
      ...commonPolicies(imagePolicy("egg", id))
    };
  });
}

function makeChildren() {
  return Object.keys(THEMES).flatMap((theme) =>
    Object.keys(PERSONALITIES).map((personality) => {
      const id = `${theme}_child_${personality}`;
      return {
        id,
        theme,
        personality,
        name: `${THEMES[theme]} ${PERSONALITIES[personality]} ${KO.child}`,
        description: `${THEMES[theme]} ${PERSONALITIES[personality]} ${KO.childDescription}`,
        hint: KO.childHint,
        category: KO.child,
        file: rel("png", "children", `${id}.png`),
        ...commonPolicies(imagePolicy("child", id))
      };
    })
  );
}

function makeAdults() {
  return Object.keys(THEMES).flatMap((theme) =>
    Object.keys(PERSONALITIES).flatMap((personality) =>
      Object.keys(RESULT_TYPES).map((resultType) => {
        const id = `${theme}_${personality}_adult_${resultType}`;
        return {
          id,
          theme,
          personality,
          resultType,
          name: `${THEMES[theme]} ${PERSONALITIES[personality]} ${RESULT_TYPES[resultType]}`,
          description: `${THEMES[theme]} ${PERSONALITIES[personality]} ${RESULT_TYPES[resultType]} ${KO.adultDescription}`,
          hint: KO.adultHint,
          category: KO.adult,
          file: rel("png", "adults", `${id}.png`),
          ...commonPolicies(imagePolicy("adult", id))
        };
      })
    )
  );
}

function makeBackgrounds() {
  return Object.entries(BACKGROUNDS).map(([id, copy]) => ({
    id,
    name: copy.name,
    description: copy.description,
    category: KO.background,
    file: rel("backgrounds", `${id}.png`),
    ...commonPolicies(backgroundPolicy(id))
  }));
}

function makeUi() {
  const actions = ["feed", "play", "wash", "sleep", "snack", "pet", "dex", "settings"].map((id) => ({
    id,
    label: UI_LABELS[id],
    description: `${UI_LABELS[id]} ${KO.buttonIconDescription}`,
    category: KO.ui,
    button: rel("ui", "buttons", `button_${id}.png`),
    icon: rel("ui", "icons", `icon_${id}.png`),
    ...commonPolicies(uiPolicy(id))
  }));

  const panels = [
    ["status_panel", KO.statusPanelDescription],
    ["top_nameplate", KO.nameplateDescription],
    ["speech_heart", KO.speechHeartDescription]
  ]
    .filter(([id]) => exists(rel("ui", "panels", `${id}.png`)))
    .map(([id, description]) => ({
      id,
      label: UI_LABELS[id],
      description,
      category: KO.ui,
      file: rel("ui", "panels", `${id}.png`),
      ...commonPolicies(id === "speech_heart" ? "lazy" : "critical")
    }));

  return [...actions, ...panels];
}

function inferSprite(kind, filename) {
  const base = filename.replace(/\.png$/i, "");
  for (const [motion, frameCount] of Object.entries(MOTIONS[kind])) {
    const suffix = `_${motion}`;
    if (base.endsWith(suffix)) {
      const owner = base.slice(0, -suffix.length);
      const frameSize = FRAME_SIZE[kind];
      return {
        id: base,
        kind,
        owner,
        animation: motion,
        name: `${owner} ${motion} ${KO.spritesheet}`,
        category: KO.spritesheet,
        file: rel("spritesheets", kind === "egg" ? "eggs" : kind === "child" ? "children" : "adults", filename),
        frameWidth: frameSize,
        frameHeight: frameSize,
        frameCount,
        sheetWidth: frameSize * frameCount,
        sheetHeight: frameSize,
        ...commonPolicies("sprite-lazy")
      };
    }
  }
  return null;
}

function makeSpritesheets() {
  return [
    ...listFiles("assets/spritesheets/eggs").map((file) => inferSprite("egg", file)),
    ...listFiles("assets/spritesheets/children").map((file) => inferSprite("child", file)),
    ...listFiles("assets/spritesheets/adults").map((file) => inferSprite("adult", file))
  ].filter(Boolean);
}

function makeSourceSheets() {
  return listFiles("assets/_ai_sheets")
    .filter((file) => file.toLowerCase().endsWith(".png"))
    .map((file) => rel("_ai_sheets", file));
}

function makeAssetMap(ids, folder) {
  return Object.fromEntries(ids.map((id) => [
    id,
    {
      id,
      label: EXTRA_LABELS[id] ?? id,
      description: `${EXTRA_LABELS[id] ?? id} ${KO.extraDescription}`,
      file: rel(...folder.split("/"), `${id}.png`),
      ...commonPolicies("lazy")
    }
  ]));
}

const manifest = {
  version: 1,
  format: "png",
  locale: "ko-KR",
  assetPackVersion: "ko-ai-sheet-pack-2026-04-20",
  sourceSheetVersion: "ai-sheets-2026-04-20",
  generatedAt: new Date().toISOString(),
  description: KO.manifestDescription,
  source: KO.source,
  style: KO.style,
  frameSize: FRAME_SIZE,
  eggs: makeEggs(),
  children: makeChildren(),
  adults: makeAdults(),
  spritesheets: makeSpritesheets(),
  backgrounds: makeBackgrounds(),
  ui: makeUi(),
  tutorial: makeAssetMap(["pointer_tap", "pointer_drag", "guide_arrow", "guide_sparkle"], "ui/tutorial"),
  effects: makeAssetMap(["hatch_glow", "hatch_crack_spark", "evolve_glow", "evolve_stars", "new_dex_badge"], "ui/effects"),
  statusEffects: makeAssetMap(["hungry_bubble", "happy_spark", "clean_sparkle", "sleepy_zzz", "messy_dust"], "ui/status-effects"),
  minigameIcons: makeAssetMap([
    "minigame_food_catch",
    "minigame_star_follow",
    "minigame_bubble_wash",
    "minigame_blanket_set",
    "minigame_memory_cards",
    "minigame_cloud_jump",
    "minigame_seed_care",
    "minigame_clue_find"
  ], "ui/minigames"),
  backgroundOverlays: makeAssetMap(["leaf_overlay", "water_overlay", "spark_overlay", "sleep_overlay", "rain_overlay"], "backgrounds/overlays"),
  sourceSheets: makeSourceSheets()
};

writeFileSync(manifestPath, `${stringifyAsciiJson(manifest)}\n`, "utf8");

console.log(`Localized manifest written: ${path.relative(root, manifestPath)}`);
console.log(`Eggs: ${manifest.eggs.length}, children: ${manifest.children.length}, adults: ${manifest.adults.length}`);
console.log(`Spritesheets: ${manifest.spritesheets.length}, backgrounds: ${manifest.backgrounds.length}, ui: ${manifest.ui.length}`);

function stringifyAsciiJson(value) {
  return JSON.stringify(value, null, 2).replace(/[\u007f-\uffff]/g, (char) => (
    `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`
  ));
}
