import { SCREENS } from "../config.js";
import { renderEggSelectScreen } from "../ui/screens/eggSelectScreen.js";
import { renderCareScreen } from "../ui/screens/careScreen.js";
import { renderHatchResultScreen } from "../ui/screens/hatchResultScreen.js";
import { renderEvolveResultScreen } from "../ui/screens/evolveResultScreen.js";
import { renderCollectionScreen } from "../ui/screens/collectionScreen.js";
import { renderMinigameScreen } from "../ui/screens/minigameScreen.js";

const SCREEN_RENDERERS = {
  [SCREENS.eggSelect]: renderEggSelectScreen,
  [SCREENS.care]: renderCareScreen,
  [SCREENS.hatchResult]: renderHatchResultScreen,
  [SCREENS.evolveResult]: renderEvolveResultScreen,
  [SCREENS.collection]: renderCollectionScreen,
  [SCREENS.minigame]: renderMinigameScreen
};

export function createRouter({ root, context }) {
  let current = { screen: null, params: {} };

  function navigate(screen, params = {}) {
    const renderer = SCREEN_RENDERERS[screen];
    if (!renderer) {
      throw new Error(`Unknown screen: ${screen}`);
    }
    current = { screen, params };
    root.replaceChildren(renderer({ context, router, params }));
  }

  function refresh() {
    if (current.screen) {
      navigate(current.screen, current.params);
    }
  }

  const router = {
    navigate,
    refresh,
    getCurrent: () => current
  };

  return router;
}
