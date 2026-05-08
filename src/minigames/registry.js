import { createBubbleWashGame } from "./bubbleWash.js";
import { createFoodCatchGame } from "./foodCatch.js";
import { createStarFollowGame } from "./starFollow.js";
import { createBlanketSetGame } from "./blanketSet.js";
import { createMemoryCardsGame } from "./memoryCards.js";
import { createCloudJumpGame } from "./cloudJump.js";
import { createSeedCareGame } from "./seedCare.js";
import { createClueFindGame } from "./clueFind.js";

export const MINIGAME_FACTORIES = {
  bubbleWash: createBubbleWashGame,
  foodCatch: createFoodCatchGame,
  starFollow: createStarFollowGame,
  blanketSet: createBlanketSetGame,
  memoryCards: createMemoryCardsGame,
  cloudJump: createCloudJumpGame,
  seedCare: createSeedCareGame,
  clueFind: createClueFindGame
};

export function createMinigameSession(id, context) {
  const factory = MINIGAME_FACTORIES[id];
  if (!factory) return null;
  const session = factory(context);
  return {
    setup: () => {},
    update: () => {},
    handleInput: () => {},
    finish: () => ({ score: 0, maxScore: 1 }),
    destroy: () => {},
    ...session,
    id: session.id ?? id
  };
}
