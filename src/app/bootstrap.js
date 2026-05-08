import { SCREENS } from "../config.js";
import { createAssetManager } from "../assets/assetManager.js";
import { createContentRepository } from "../data/contentRepository.js";
import { createGameContext, createDefaultSave } from "../systems/gameState.js";
import { applyElapsedTime } from "../systems/timeSystem.js";
import { canEvolve } from "../systems/evolutionSystem.js";
import { canHatch } from "../systems/hatchSystem.js";
import { createStorageAdapter } from "../storage/storageAdapter.js";
import { createRouter } from "./router.js";

export async function bootstrapApp() {
  const root = document.querySelector("#app");
  if (!root) {
    throw new Error("Missing #app root element.");
  }

  const assets = await createAssetManager();
  const content = createContentRepository(assets.getManifest());
  const storage = createStorageAdapter();
  const saved = storage.load() ?? createDefaultSave();
  const context = createGameContext({ assets, content, storage, initialState: saved });

  const currentRun = context.getState().currentRun;
  if (currentRun) {
    context.updateState((state) => ({
      ...state,
      currentRun: applyElapsedTime(currentRun, Date.now())
    }));
  }

  const router = createRouter({ root, context });
  context.setRouter(router);
  router.navigate(resolveInitialScreen(context));
}

function resolveInitialScreen(context) {
  const run = context.getState().currentRun;
  if (!run) return SCREENS.eggSelect;
  if (canHatch(run, Date.now())) return SCREENS.hatchResult;
  if (canEvolve(run, Date.now())) return SCREENS.evolveResult;
  return SCREENS.care;
}
