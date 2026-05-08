import { CONFIG } from "../config.js";
import { getSpriteCssVars, getSpriteSheetMetrics } from "./spriteRegistry.js";

export const ASSET_STATUS = Object.freeze({
  manifest: "manifest",
  fallback: "fallback",
  missing: "missing"
});

export const ASSET_LOAD_POLICY = Object.freeze({
  critical: "critical",
  lazy: "lazy",
  spriteLazy: "sprite-lazy"
});

export const ASSET_ERROR_POLICY = Object.freeze({
  placeholder: "show-placeholder-on-error"
});

const DEFAULT_FRAME_SIZE = Object.freeze({
  egg: 256,
  child: 320,
  adult: 360
});

const PNG_FOLDERS = Object.freeze({
  egg: "eggs",
  child: "children",
  adult: "adults"
});

const CRITICAL_EGG_IDS = new Set(["egg_leaf", "egg_drop"]);
const CRITICAL_BACKGROUND_IDS = new Set(["room_day", "room_storybook_day"]);
const CRITICAL_UI_IDS = new Set(["feed", "play", "wash", "sleep"]);

export async function createAssetManager() {
  const manifestState = await loadManifest(CONFIG.manifestPath);
  const rawManifest = manifestState.manifest;
  const contentManifest = isUsableContentManifest(rawManifest) ? rawManifest : null;
  const indexes = createManifestIndexes(rawManifest);

  return {
    getManifest: () => contentManifest,
    getRawManifest: () => rawManifest,
    getManifestStatus: () => ({
      path: CONFIG.manifestPath,
      status: manifestState.status,
      error: manifestState.error,
      usableForContent: Boolean(contentManifest)
    }),
    getImage(entity) {
      return describeImage(entity).src;
    },
    describeImage(entity, kind) {
      return describeImage(entity, kind);
    },
    getEggImage(eggId) {
      return describeSingleImage("egg", eggId).src;
    },
    describeEggImage(eggId) {
      return describeSingleImage("egg", eggId);
    },
    getChildImage(childId) {
      return describeSingleImage("child", childId).src;
    },
    describeChildImage(childId) {
      return describeSingleImage("child", childId);
    },
    getAdultImage(adultId) {
      return describeSingleImage("adult", adultId).src;
    },
    describeAdultImage(adultId) {
      return describeSingleImage("adult", adultId);
    },
    getSpriteSheet(entityId, motion = "idle", kind = inferKindFromId(entityId)) {
      return describeSpriteSheet(kind, entityId, motion);
    },
    describeSpriteSheet(kind, entityId, motion = "idle") {
      return describeSpriteSheet(kind, entityId, motion);
    },
    getEggSprite(eggId, motion = "idle") {
      return describeSpriteSheet("egg", eggId, motion).src;
    },
    getChildSprite(childId, motion = "idle") {
      return describeSpriteSheet("child", childId, motion).src;
    },
    getAdultSprite(adultId, motion = "idle") {
      return describeSpriteSheet("adult", adultId, motion).src;
    },
    getBackground(name = "room_day", mood) {
      return describeBackground(name, mood).src;
    },
    describeBackground(name = "room_day", mood) {
      return describeBackground(name, mood);
    },
    getStorybookBackground(mood) {
      return describeStorybookBackground(mood).src;
    },
    describeStorybookBackground(mood) {
      return describeStorybookBackground(mood);
    },
    getAIStorybookBackground(mood) {
      return describeAIStorybookBackground(mood).src;
    },
    describeAIStorybookBackground(mood) {
      return describeAIStorybookBackground(mood);
    },
    getStorybookPanel(panelId) {
      return describeStorybookPanel(panelId).src;
    },
    describeStorybookPanel(panelId) {
      return describeStorybookPanel(panelId);
    },
    getButton(actionKey) {
      return describeButtonImage(actionKey).src;
    },
    getButtonImage(actionKey) {
      return describeButtonImage(actionKey);
    },
    describeButtonImage(actionKey) {
      return describeButtonImage(actionKey);
    },
    getIcon(iconKey) {
      return describeIconImage(iconKey).src;
    },
    getIconImage(iconKey) {
      return describeIconImage(iconKey);
    },
    describeIconImage(iconKey) {
      return describeIconImage(iconKey);
    },
    describeTutorialAsset(id) {
      return describeManifestAsset("tutorial", id, `assets/ui/tutorial/${id}.png`, indexes.tutorial);
    },
    describeEffectAsset(id) {
      return describeManifestAsset("effect", id, `assets/ui/effects/${id}.png`, indexes.effects);
    },
    describeStatusEffect(id) {
      return describeManifestAsset("status-effect", id, `assets/ui/status-effects/${id}.png`, indexes.statusEffects);
    },
    describeMinigameIcon(minigameId) {
      const id = normalizeMinigameIconId(minigameId);
      return describeManifestAsset("minigame-icon", id, `assets/ui/minigames/${id}.png`, indexes.minigameIcons);
    },
    describeMinigamePlayfield(minigameId) {
      const id = normalizeMinigamePlayfieldId(minigameId);
      return createDescriptor({
        kind: "minigame-playfield",
        id,
        src: id ? `assets/ui/minigames/${id}.png` : "",
        status: id ? ASSET_STATUS.fallback : ASSET_STATUS.missing,
        source: id ? "convention" : "",
        placeholder: !id,
        loadPolicy: ASSET_LOAD_POLICY.lazy
      });
    },
    describeBackgroundOverlay(id) {
      return describeManifestAsset("background-overlay", id, `assets/backgrounds/overlays/${id}.png`, indexes.backgroundOverlays);
    },
    getFrameInfo(kind, motion = "idle") {
      return getSpriteSheetMetrics(kind, motion);
    }
  };

  function describeImage(entity, explicitKind) {
    if (!entity?.id && !entity?.file) {
      return createDescriptor({ kind: explicitKind ?? "image", id: "", src: "", status: ASSET_STATUS.missing });
    }

    const kind = explicitKind ?? inferKindFromEntity(entity);
    const id = entity.id ?? "";
    const manifestEntry = indexes.images[kind]?.get(id);
    const src = entity.file ?? manifestEntry?.file ?? inferSingleImagePath(kind, id);
    const declared = Boolean(manifestEntry?.file);
    return createDescriptor({
      kind,
      id,
      src,
      status: declared ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: declared ? "manifest" : entity.file ? "entity" : "convention",
      placeholder: !declared,
      loadPolicy: getImageLoadPolicy(kind, id)
    });
  }

  function describeSingleImage(kind, id) {
    if (!id) {
      return createDescriptor({ kind, id: "", src: "", status: ASSET_STATUS.missing });
    }

    const entry = indexes.images[kind]?.get(id);
    return createDescriptor({
      kind,
      id,
      src: entry?.file ?? inferSingleImagePath(kind, id),
      status: entry?.file ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: entry?.file ? "manifest" : "convention",
      placeholder: !entry?.file,
      loadPolicy: getImageLoadPolicy(kind, id)
    });
  }

  function describeSpriteSheet(kind, entityId, motion = "idle") {
    const safeKind = kind ?? inferKindFromId(entityId);
    const metrics = getSpriteSheetMetrics(safeKind, motion);
    const key = spriteKey(safeKind, entityId, metrics.motion);
    const entry = indexes.spritesheets.get(key) ?? indexes.spritesheetsById.get(`${entityId}_${metrics.motion}`);
    return createDescriptor({
      kind: "spritesheet",
      id: `${entityId}_${metrics.motion}`,
      src: entry?.file ?? inferSpriteSheetPath(safeKind, entityId, metrics.motion),
      status: entry?.file ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: entry?.file ? "manifest" : "convention",
      placeholder: !entry?.file,
      loadPolicy: ASSET_LOAD_POLICY.spriteLazy,
      meta: {
        owner: entityId,
        spriteKind: safeKind,
        motion: metrics.motion,
        frame: metrics,
        cssVars: getSpriteCssVars(safeKind, metrics.motion)
      }
    });
  }

  function describeBackground(name = "room_day", mood) {
    const id = normalizeBackgroundId(name, mood);
    const entry = indexes.backgrounds.get(id);
    return createDescriptor({
      kind: "background",
      id,
      src: entry?.file ?? `assets/backgrounds/${id}.png`,
      status: entry?.file ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: entry?.file ? "manifest" : "convention",
      placeholder: !entry?.file,
      loadPolicy: CRITICAL_BACKGROUND_IDS.has(id) ? ASSET_LOAD_POLICY.critical : ASSET_LOAD_POLICY.lazy
    });
  }

  function describeStorybookBackground(mood) {
    const id = "room_storybook_day";
    const entry = indexes.backgrounds.get(id);
    return createDescriptor({
      kind: "background",
      id,
      src: entry?.file ?? `assets/backgrounds/${id}.png`,
      status: entry?.file ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: entry?.file ? "manifest" : "convention",
      placeholder: !entry?.file,
      loadPolicy: CRITICAL_BACKGROUND_IDS.has(id) ? ASSET_LOAD_POLICY.critical : ASSET_LOAD_POLICY.lazy,
      meta: {
        mood: mood ?? ""
      }
    });
  }

  function describeAIStorybookBackground(mood) {
    return describeStorybookBackground(mood);
  }

  function describeStorybookPanel(panelId) {
    if (!panelId) {
      return createDescriptor({ kind: "panel", id: "", src: "", status: ASSET_STATUS.missing });
    }

    const entry = indexes.ui.get(panelId);
    return createDescriptor({
      kind: "panel",
      id: panelId,
      src: entry?.file ?? `assets/ui/panels/${panelId}.png`,
      status: entry?.file ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: entry?.file ? "manifest" : "convention",
      placeholder: !entry?.file,
      loadPolicy: ASSET_LOAD_POLICY.lazy
    });
  }

  function describeButtonImage(actionKey) {
    if (!actionKey) {
      return createDescriptor({ kind: "button", id: "", src: "", status: ASSET_STATUS.missing });
    }

    const entry = indexes.ui.get(actionKey);
    return createDescriptor({
      kind: "button",
      id: actionKey,
      src: entry?.button ?? `assets/ui/buttons/button_${actionKey}.png`,
      status: entry?.button ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: entry?.button ? "manifest" : "convention",
      placeholder: !entry?.button,
      loadPolicy: CRITICAL_UI_IDS.has(actionKey) ? ASSET_LOAD_POLICY.critical : ASSET_LOAD_POLICY.lazy
    });
  }

  function describeIconImage(iconKey) {
    if (!iconKey) {
      return createDescriptor({ kind: "icon", id: "", src: "", status: ASSET_STATUS.missing });
    }

    const entry = indexes.ui.get(iconKey);
    return createDescriptor({
      kind: "icon",
      id: iconKey,
      src: entry?.icon ?? entry?.file ?? `assets/ui/icons/icon_${iconKey}.png`,
      status: entry?.icon || entry?.file ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: entry?.icon || entry?.file ? "manifest" : "convention",
      placeholder: !entry?.icon && !entry?.file,
      loadPolicy: CRITICAL_UI_IDS.has(iconKey) ? ASSET_LOAD_POLICY.critical : ASSET_LOAD_POLICY.lazy
    });
  }

  function describeManifestAsset(kind, id, fallbackPath, index) {
    if (!id) {
      return createDescriptor({ kind, id: "", src: "", status: ASSET_STATUS.missing });
    }

    const entry = index.get(id);
    const src = getManifestAssetPath(entry) || fallbackPath;
    return createDescriptor({
      kind,
      id,
      src,
      status: entry ? ASSET_STATUS.manifest : ASSET_STATUS.fallback,
      source: entry ? "manifest" : "convention",
      placeholder: !entry,
      loadPolicy: ASSET_LOAD_POLICY.lazy
    });
  }
}

async function loadManifest(path) {
  try {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) {
      return { status: "missing", manifest: null, error: `HTTP ${response.status}` };
    }
    return { status: "loaded", manifest: normalizeManifest(await response.json()), error: "" };
  } catch (error) {
    return { status: "unavailable", manifest: null, error: error instanceof Error ? error.message : String(error) };
  }
}

function normalizeManifest(manifest) {
  if (!manifest || typeof manifest !== "object") return null;
  return {
    version: manifest.version ?? 1,
    format: manifest.format ?? "png",
    locale: manifest.locale ?? "ko-KR",
    assetPackVersion: manifest.assetPackVersion ?? "",
    sourceSheetVersion: manifest.sourceSheetVersion ?? "",
    generatedAt: manifest.generatedAt ?? "",
    description: manifest.description ?? "",
    source: manifest.source ?? "",
    style: manifest.style ?? "",
    frameSize: {
      ...DEFAULT_FRAME_SIZE,
      ...(manifest.frameSize ?? {})
    },
    eggs: Array.isArray(manifest.eggs) ? manifest.eggs : [],
    children: Array.isArray(manifest.children) ? manifest.children : [],
    adults: Array.isArray(manifest.adults) ? manifest.adults : [],
    spritesheets: Array.isArray(manifest.spritesheets) ? manifest.spritesheets : [],
    backgrounds: Array.isArray(manifest.backgrounds) ? manifest.backgrounds : [],
    ui: Array.isArray(manifest.ui) ? manifest.ui : [],
    tutorial: manifest.tutorial ?? {},
    effects: manifest.effects ?? {},
    statusEffects: manifest.statusEffects ?? {},
    minigameIcons: manifest.minigameIcons ?? {},
    backgroundOverlays: manifest.backgroundOverlays ?? {},
    sourceSheets: Array.isArray(manifest.sourceSheets) ? manifest.sourceSheets : [],
    styleReference: manifest.styleReference ?? "",
    notes: manifest.notes ?? ""
  };
}

function isUsableContentManifest(manifest) {
  return Boolean(manifest?.eggs?.length && manifest?.children?.length && manifest?.adults?.length);
}

function createManifestIndexes(manifest) {
  const images = {
    egg: new Map(),
    child: new Map(),
    adult: new Map()
  };
  const spritesheets = new Map();
  const spritesheetsById = new Map();
  const backgrounds = new Map();
  const ui = new Map();
  const tutorial = createAssetGroupIndex(manifest?.tutorial);
  const effects = createAssetGroupIndex(manifest?.effects);
  const statusEffects = createAssetGroupIndex(manifest?.statusEffects);
  const minigameIcons = createAssetGroupIndex(manifest?.minigameIcons);
  const backgroundOverlays = createAssetGroupIndex(manifest?.backgroundOverlays);

  for (const egg of manifest?.eggs ?? []) {
    if (egg?.id) images.egg.set(egg.id, egg);
  }
  for (const child of manifest?.children ?? []) {
    if (child?.id) images.child.set(child.id, child);
  }
  for (const adult of manifest?.adults ?? []) {
    if (adult?.id) images.adult.set(adult.id, adult);
  }
  for (const sheet of manifest?.spritesheets ?? []) {
    if (sheet?.id) spritesheetsById.set(sheet.id, sheet);
    if (sheet?.kind && sheet?.owner && sheet?.animation) {
      spritesheets.set(spriteKey(sheet.kind, sheet.owner, sheet.animation), sheet);
    }
  }
  for (const background of manifest?.backgrounds ?? []) {
    if (background?.id) backgrounds.set(background.id, background);
  }
  for (const item of manifest?.ui ?? []) {
    if (item?.id) ui.set(item.id, item);
  }

  return {
    images,
    spritesheets,
    spritesheetsById,
    backgrounds,
    ui,
    tutorial,
    effects,
    statusEffects,
    minigameIcons,
    backgroundOverlays
  };
}

function createAssetGroupIndex(group) {
  const index = new Map();
  if (Array.isArray(group)) {
    for (const item of group) {
      if (item?.id) index.set(item.id, item);
    }
    return index;
  }

  if (!group || typeof group !== "object") return index;
  for (const [id, value] of Object.entries(group)) {
    if (value && typeof value === "object") {
      index.set(value.id ?? id, { id: value.id ?? id, ...value });
    } else {
      index.set(id, { id, file: String(value) });
    }
  }
  return index;
}

function createDescriptor({
  kind,
  id,
  src,
  status,
  source = "",
  placeholder = false,
  loadPolicy = ASSET_LOAD_POLICY.lazy,
  errorPolicy = ASSET_ERROR_POLICY.placeholder,
  meta = {}
}) {
  const hasPath = Boolean(src);
  return {
    kind,
    id,
    src: src ?? "",
    path: src ?? "",
    status: hasPath ? status : ASSET_STATUS.missing,
    source,
    declaredInManifest: status === ASSET_STATUS.manifest,
    placeholder: placeholder || !hasPath,
    loadPolicy,
    errorPolicy,
    policies: [loadPolicy, errorPolicy],
    ...meta
  };
}

function getImageLoadPolicy(kind, id) {
  if (kind === "egg" && CRITICAL_EGG_IDS.has(id)) return ASSET_LOAD_POLICY.critical;
  return ASSET_LOAD_POLICY.lazy;
}

function inferSingleImagePath(kind, id) {
  const folder = PNG_FOLDERS[kind];
  return folder && id ? `assets/png/${folder}/${id}.png` : "";
}

function inferSpriteSheetPath(kind, entityId, motion) {
  const folder = PNG_FOLDERS[kind];
  return folder && entityId ? `assets/spritesheets/${folder}/${entityId}_${motion}.png` : "";
}

function getManifestAssetPath(entry) {
  return entry?.file ?? entry?.path ?? entry?.src ?? "";
}

function normalizeMinigameIconId(minigameId = "") {
  if (!minigameId) return "";
  if (minigameId.startsWith("minigame_")) return minigameId;
  return `minigame_${minigameId.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase()}`;
}

function normalizeMinigamePlayfieldId(minigameId = "") {
  if (!minigameId) return "";
  if (minigameId.startsWith("playfield_")) return minigameId;
  return `playfield_${minigameId.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase()}_ai`;
}

function inferKindFromEntity(entity) {
  if (entity?.eggId && !entity?.childId) return "child";
  if (entity?.childId || entity?.resultType) return "adult";
  return inferKindFromId(entity?.id);
}

function inferKindFromId(id = "") {
  if (id.startsWith("egg_")) return "egg";
  if (id.includes("_adult_")) return "adult";
  if (id.includes("_child_")) return "child";
  return "child";
}

function normalizeBackgroundId(name, mood) {
  if (mood === "sleepy" || mood === "night") return "room_night";
  if (mood === "rain" || mood === "messy") return "room_rain";
  if (!name) return "room_day";
  return name.startsWith("room_") ? name : `room_${name}`;
}

function spriteKey(kind, owner, animation) {
  return `${kind}:${owner}:${animation}`;
}
