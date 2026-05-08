import { SAVE_VERSION, normalizeSave } from "./schema.js";

export function migrateSave(save) {
  if (!save || typeof save !== "object") return normalizeSave(null);
  let next = { ...save, version: Number.isFinite(Number(save.version)) ? Number(save.version) : 0 };

  while (next.version < SAVE_VERSION) {
    next = migrateOne(next);
  }

  return normalizeSave(next);
}

function migrateOne(save) {
  if ((save.version ?? 0) <= 0) {
    return {
      ...save,
      version: 1,
      collection: {
        discoveredEggs: [],
        discoveredChildren: [],
        discoveredAdults: [],
        completedRuns: 0,
        lastAdultId: null,
        ...(save.collection && typeof save.collection === "object" ? save.collection : {})
      }
    };
  }

  return { ...save, version: SAVE_VERSION };
}
