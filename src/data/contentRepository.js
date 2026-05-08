import { CONFIG } from "../config.js";
import { buildFallbackContent, getResultCategoryFor, getSignatureResultType, RESULT_CATEGORY_LABELS } from "./contentSeed.js";

export function createContentRepository(manifest) {
  const content = normalizeContent(manifest);
  const scopeFilter = (item) => CONFIG.contentScope !== "mvp" || item.enabledInMvp !== false;

  const eggs = content.eggs;
  const children = content.children;
  const adults = content.adults;

  return {
    getEggs: () => eggs.filter(scopeFilter),
    getAllEggs: () => eggs,
    getEggById: (id) => eggs.find((egg) => egg.id === id) ?? null,
    getChildrenForEgg: (eggId) => children.filter((child) => child.eggId === eggId && scopeFilter(child)),
    getAllChildrenForEgg: (eggId) => children.filter((child) => child.eggId === eggId),
    getChildById: (id) => children.find((child) => child.id === id) ?? null,
    getAdults: () => adults.filter(scopeFilter),
    getAllAdults: () => adults,
    getAdultById: (id) => adults.find((adult) => adult.id === id) ?? null,
    getAdultsForChild: (childId) => adults.filter((adult) => adult.childId === childId && scopeFilter(adult)),
    getAllAdultsForChild: (childId) => adults.filter((adult) => adult.childId === childId),
    getAdultForResult(childId, resultType) {
      const child = children.find((item) => item.id === childId);
      const candidates = adults.filter((adult) => adult.childId === childId);
      if (candidates.length === 0) return null;

      if (resultType === "signature") {
        const mappedId = child?.adults?.signature;
        const mapped = mappedId ? adults.find((adult) => adult.id === mappedId) : null;
        return mapped ?? candidates.find((adult) => adult.resultType === getSignatureResultType(child?.personality)) ?? candidates[0];
      }

      const mappedId = child?.adults?.[resultType];
      const mapped = mappedId ? adults.find((adult) => adult.id === mappedId) : null;
      return mapped ?? candidates.find((adult) => adult.resultType === resultType) ?? candidates[0];
    }
  };
}

function normalizeContent(manifest) {
  const fallback = buildFallbackContent();
  if (!hasContentArrays(manifest)) return fallback;

  return {
    eggs: mergeContentArray(fallback.eggs, manifest.eggs, normalizeManifestEgg),
    children: mergeContentArray(fallback.children, manifest.children, normalizeManifestChild),
    adults: mergeContentArray(fallback.adults, manifest.adults, normalizeManifestAdult).map(ensureAdultContract)
  };
}

function hasContentArrays(manifest) {
  return Array.isArray(manifest?.eggs) || Array.isArray(manifest?.children) || Array.isArray(manifest?.adults);
}

function mergeContentArray(fallbackItems, manifestItems = [], normalizeItem) {
  const byId = new Map(fallbackItems.map((item) => [item.id, { ...item }]));
  for (const item of manifestItems) {
    if (!item?.id) continue;
    const fallback = byId.get(item.id);
    const normalized = normalizeItem(item);
    byId.set(item.id, preferKoreanContent({ ...(fallback ?? {}), ...normalized }, fallback));
  }
  return [...byId.values()];
}

function preferKoreanContent(item, fallback) {
  if (!fallback) return item;
  return {
    ...item,
    name: fallback.name ?? item.name,
    description: fallback.description ?? item.description,
    hint: fallback.hint ?? item.hint
  };
}

function normalizeManifestEgg(egg) {
  return {
    ...egg,
    children: Array.isArray(egg.children) ? egg.children : undefined
  };
}

function normalizeManifestChild(child) {
  return {
    ...child,
    personality: child.personality ?? child.type
  };
}

function normalizeManifestAdult(adult) {
  return {
    ...adult,
    resultType: adult.resultType ?? adult.type
  };
}

function ensureAdultContract(adult) {
  const resultType = adult.resultType ?? adult.type;
  const personality = adult.personality;
  const resultCategoryKey = normalizeResultCategoryKey(adult.resultCategoryKey ?? adult.resultCategory, personality, resultType);
  return {
    ...adult,
    resultType,
    resultCategoryKey,
    resultCategory: RESULT_CATEGORY_LABELS[resultCategoryKey],
    resultCategoryLabel: RESULT_CATEGORY_LABELS[resultCategoryKey]
  };
}

function normalizeResultCategoryKey(value, personality, resultType) {
  if (value === "balanced" || value === "signature" || value === "neglect" || value === "extended") return value;
  return getResultCategoryFor(personality, resultType);
}
