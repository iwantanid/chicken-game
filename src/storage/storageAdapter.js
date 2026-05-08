import { CONFIG } from "../config.js";
import { migrateSave } from "./migrations.js";
import { normalizeSave } from "./schema.js";

export function createStorageAdapter(storageArea = getBrowserStorage()) {
  let memoryValue = null;
  let storageAvailable = Boolean(storageArea);
  let lastError = null;

  function load() {
    const fromMemory = () => (memoryValue ? migrateSave(memoryValue) : null);
    if (!storageAvailable || !storageArea) return fromMemory();

    try {
      const raw = storageArea.getItem(CONFIG.storageKey);
      if (!raw) return fromMemory();
      const parsed = safeParse(raw);
      if (!parsed.ok) {
        lastError = parsed.error;
        return fromMemory();
      }
      const migrated = migrateSave(parsed.value);
      memoryValue = migrated;
      return migrated;
    } catch (error) {
      storageAvailable = false;
      lastError = error;
      return fromMemory();
    }
  }

  function save(data) {
    const payload = normalizeSave({
      ...data,
      version: data?.version ?? 1,
      meta: { ...(data?.meta ?? {}), updatedAt: Date.now() }
    });
    memoryValue = payload;

    if (!storageAvailable || !storageArea) return payload;
    try {
      storageArea.setItem(CONFIG.storageKey, JSON.stringify(payload));
    } catch (error) {
      storageAvailable = false;
      lastError = error;
    }
    return payload;
  }

  function clear() {
    memoryValue = null;
    if (!storageAvailable || !storageArea) return;
    try {
      storageArea.removeItem(CONFIG.storageKey);
    } catch (error) {
      storageAvailable = false;
      lastError = error;
    }
  }

  return {
    load,
    save,
    clear,
    isPersistent: () => storageAvailable,
    getLastError: () => lastError
  };
}

export function safeParse(raw) {
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch (error) {
    return { ok: false, value: null, error };
  }
}

function getBrowserStorage() {
  try {
    return globalThis.window?.localStorage ?? globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
