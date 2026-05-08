export function registerEgg(collection, eggId) {
  return addUnique(ensureCollection(collection), "discoveredEggs", eggId);
}

export function registerChild(collection, childId) {
  return addUnique(ensureCollection(collection), "discoveredChildren", childId);
}

export function registerAdult(collection, adultId) {
  const base = ensureCollection(collection);
  const next = addUnique(base, "discoveredAdults", adultId);
  return {
    ...next,
    completedRuns: base.completedRuns + 1,
    lastAdultId: adultId
  };
}

export function isAdultDiscovered(collection, adultId) {
  return ensureCollection(collection).discoveredAdults.includes(adultId);
}

export function getCollectionCards(collection, content, filter = {}) {
  const normalized = ensureCollection(collection);
  const discovered = new Set(normalized.discoveredAdults);
  const adults = filter.includeExtended ? content.getAllAdults() : content.getAdults();
  return adults.map((adult) => ({
    adult,
    discovered: discovered.has(adult.id),
    hint: adult.hint
  }));
}

function addUnique(collection, key, id) {
  if (typeof id !== "string" || id.length === 0) return collection;
  const current = Array.isArray(collection[key]) ? collection[key] : [];
  if (current.includes(id)) return { ...collection, [key]: current };
  return { ...collection, [key]: [...current, id] };
}

function ensureCollection(collection) {
  const source = collection && typeof collection === "object" ? collection : {};
  return {
    discoveredEggs: Array.isArray(source.discoveredEggs) ? source.discoveredEggs : [],
    discoveredChildren: Array.isArray(source.discoveredChildren) ? source.discoveredChildren : [],
    discoveredAdults: Array.isArray(source.discoveredAdults) ? source.discoveredAdults : [],
    completedRuns: Number.isFinite(Number(source.completedRuns)) ? Math.max(0, Math.floor(Number(source.completedRuns))) : 0,
    lastAdultId: typeof source.lastAdultId === "string" ? source.lastAdultId : null
  };
}
