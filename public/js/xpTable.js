// Standard OSRS experience formula.
const XP_BY_LEVEL = [0, 0];
for (let level = 2; level <= 99; level++) {
  let total = 0;
  for (let i = 1; i < level; i++) {
    total += Math.floor(i + 300 * Math.pow(2, i / 7));
  }
  XP_BY_LEVEL.push(Math.floor(total / 4));
}

function xpForLevel(level) {
  return XP_BY_LEVEL[Math.max(1, Math.min(99, level))];
}

function levelForXp(xp) {
  let level = 1;
  for (let i = 1; i <= 99; i++) {
    if (XP_BY_LEVEL[i] <= xp) level = i;
  }
  return level;
}
