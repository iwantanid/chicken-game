export const SPRITE_KIND_REGISTRY = {
  egg: {
    frameWidth: 256,
    frameHeight: 256,
    defaultMotion: "idle",
    motions: {
      idle: 4,
      hatch: 6
    }
  },
  child: {
    frameWidth: 320,
    frameHeight: 320,
    defaultMotion: "idle",
    motions: {
      idle: 4,
      happy: 4,
      eat: 4,
      play: 4,
      wash: 4,
      sleep: 4,
      sad: 4
    }
  },
  adult: {
    frameWidth: 360,
    frameHeight: 360,
    defaultMotion: "idle",
    motions: {
      idle: 4,
      happy: 4,
      sleep: 4
    }
  }
};

export const SPRITE_FRAMES = Object.fromEntries(
  Object.entries(SPRITE_KIND_REGISTRY).map(([kind, definition]) => [
    kind,
    {
      size: definition.frameWidth,
      ...definition.motions
    }
  ])
);

export function getSpriteKindDefinition(kind) {
  return SPRITE_KIND_REGISTRY[kind] ?? SPRITE_KIND_REGISTRY.child;
}

export function getFrameCount(kind, motion) {
  const definition = getSpriteKindDefinition(kind);
  return definition.motions[motion] ?? definition.motions[definition.defaultMotion] ?? 4;
}

export function getFrameSize(kind) {
  return getSpriteKindDefinition(kind).frameWidth;
}

export function getFrameDimensions(kind) {
  const definition = getSpriteKindDefinition(kind);
  return {
    width: definition.frameWidth,
    height: definition.frameHeight
  };
}

export function getSpriteSheetMetrics(kind, motion) {
  const definition = getSpriteKindDefinition(kind);
  const frameCount = getFrameCount(kind, motion);
  return {
    kind,
    motion: definition.motions[motion] ? motion : definition.defaultMotion,
    frameCount,
    frameWidth: definition.frameWidth,
    frameHeight: definition.frameHeight,
    sheetWidth: definition.frameWidth * frameCount,
    sheetHeight: definition.frameHeight
  };
}

export function getFrameBackgroundPosition(kind, motion, frameIndex) {
  const metrics = getSpriteSheetMetrics(kind, motion);
  const safeIndex = Math.max(0, Math.min(frameIndex, metrics.frameCount - 1));
  const x = -(safeIndex * metrics.frameWidth);
  return {
    x,
    y: 0,
    css: `${x}px 0px`
  };
}

export function getSpriteCssVars(kind, motion) {
  const metrics = getSpriteSheetMetrics(kind, motion);
  return {
    "--sprite-frame-width": `${metrics.frameWidth}px`,
    "--sprite-frame-height": `${metrics.frameHeight}px`,
    "--sprite-sheet-width": `${metrics.sheetWidth}px`,
    "--sprite-frame-count": metrics.frameCount,
    "--sprite-steps": `steps(${metrics.frameCount})`
  };
}
