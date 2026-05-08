export const MOOD_PRIORITY = ["hungry", "sleepy", "messy", "lonely", "happy", "normal"];

export function resolveMood(run) {
  const stats = run.stats;
  if (stats.hunger < 30) return "hungry";
  if (stats.energy < 30) return "sleepy";
  if (stats.cleanliness < 30) return "messy";
  if (stats.happiness < 30) return "lonely";
  if (stats.hunger >= 60 && stats.happiness >= 60 && stats.cleanliness >= 60 && stats.energy >= 60) return "happy";
  return "normal";
}
