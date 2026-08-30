// Pure planning logic: walks XP from currentXp to the XP for goalLevel,
// always using whichever unlocked potion scores highest under `scoreFn`
// (defaults to XP per potion - the fastest-XP strategy).
function computePlan(currentXp, goalLevel, potions, options) {
  const scoreFn = (options && options.scoreFn) || ((p) => p.xp);
  const goalXp = xpForLevel(goalLevel);
  if (goalXp <= currentXp) {
    throw new Error('Goal level must be higher than your current level');
  }

  const sorted = [...potions].sort((a, b) => a.level - b.level);
  const startLevel = levelForXp(currentXp);

  // XP thresholds where the set of unlocked potions changes.
  const boundaries = [...new Set(sorted.map((p) => p.level))]
    .filter((level) => level > startLevel && level <= goalLevel)
    .map((level) => xpForLevel(level))
    .sort((a, b) => a - b);

  const rawSteps = [];
  let pointer = currentXp;

  while (pointer < goalXp) {
    const pointerLevel = levelForXp(pointer);
    const unlocked = sorted.filter((p) => p.level <= pointerLevel);

    if (unlocked.length === 0) {
      const next = sorted[0];
      const stepEndXp = Math.min(xpForLevel(next.level), goalXp);
      rawSteps.push({
        potion: null,
        fromLevel: pointerLevel,
        toLevel: levelForXp(stepEndXp),
        potionsNeeded: 0,
        xpGained: stepEndXp - pointer,
        note: `No Herblore potion is trainable below level ${next.level}. Reach it via quests or other XP first.`,
      });
      pointer = stepEndXp;
      continue;
    }

    const best = unlocked.reduce((a, b) => (scoreFn(b) > scoreFn(a) ? b : a));
    const nextBoundary = boundaries.find((b) => b > pointer);
    const stepEndXp = Math.min(nextBoundary ?? goalXp, goalXp);
    const xpNeeded = stepEndXp - pointer;
    const potionsNeeded = Math.ceil(xpNeeded / best.xp);
    const xpGained = potionsNeeded * best.xp;
    const fromLevel = pointerLevel;

    pointer += xpGained;
    const toLevel = levelForXp(Math.min(pointer, goalXp));

    rawSteps.push({ potion: best, fromLevel, toLevel, potionsNeeded, xpGained });
  }

  // Merge consecutive steps that used the same potion.
  const steps = [];
  for (const step of rawSteps) {
    const prev = steps[steps.length - 1];
    if (prev && prev.potion && step.potion && prev.potion.name === step.potion.name) {
      prev.toLevel = step.toLevel;
      prev.potionsNeeded += step.potionsNeeded;
      prev.xpGained += step.xpGained;
    } else {
      steps.push({ ...step });
    }
  }

  const totalsByHerb = {};
  const totalsBySecondary = {};
  let totalPotions = 0;
  let totalXpGained = 0;
  let totalProfit = 0;
  let hasProfitData = false;

  for (const step of steps) {
    if (!step.potion) continue;
    totalPotions += step.potionsNeeded;
    totalXpGained += step.xpGained;
    totalsByHerb[step.potion.herb] = (totalsByHerb[step.potion.herb] || 0) + step.potionsNeeded;
    totalsBySecondary[step.potion.secondary] =
      (totalsBySecondary[step.potion.secondary] || 0) + step.potionsNeeded;

    if (step.potion.profit != null) {
      hasProfitData = true;
      totalProfit += step.potion.profit * step.potionsNeeded;
    }
  }

  return {
    startLevel,
    goalLevel,
    steps,
    totals: {
      totalPotions,
      totalXpGained,
      totalProfit: hasProfitData ? totalProfit : null,
      byHerb: totalsByHerb,
      bySecondary: totalsBySecondary,
    },
  };
}
