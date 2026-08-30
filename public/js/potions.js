// Herb-based Herblore potions used for training, sourced from the OSRS Wiki
// (https://oldschool.runescape.wiki/w/Herblore). `xp` is the total XP for one
// full cycle: grimy herb -> clean herb -> + vial of water -> unfinished potion
// -> + secondary -> finished potion.
//
// Potions that require another *finished* potion as an ingredient (Sanfew
// serum, Divine potions, Extended potions, Anti-venom(+), Super combat
// potion, Guthix balance, Extreme energy, Stamina potion, Forgotten brew,
// Super antifire potion, etc.) are intentionally left out - they don't fit
// this simple herb+secondary material model.
//
// NOTE: quantities and exact secondary items were compiled via an automated
// wiki lookup and should be spot-checked before relying on them for real
// training decisions.
const POTIONS = [
  { level: 3, name: 'Attack potion', herb: 'Guam leaf', secondary: 'Eye of newt', xp: 25 },
  { level: 5, name: 'Antipoison', herb: 'Marrentill', secondary: 'Unicorn horn dust', xp: 37.5 },
  { level: 12, name: 'Strength potion', herb: 'Tarromin', secondary: 'Limpwurt root', xp: 50 },
  { level: 22, name: 'Restore potion', herb: 'Harralander', secondary: "Red spiders' eggs", xp: 62.5 },
  { level: 26, name: 'Energy potion', herb: 'Harralander', secondary: 'Chocolate dust', xp: 67.5 },
  { level: 30, name: 'Defence potion', herb: 'Ranarr weed', secondary: 'White berries', xp: 75 },
  { level: 34, name: 'Agility potion', herb: 'Toadflax', secondary: "Toad's legs", xp: 80 },
  { level: 38, name: 'Prayer potion', herb: 'Ranarr weed', secondary: 'Snape grass', xp: 87.5 },
  { level: 45, name: 'Super attack', herb: 'Irit leaf', secondary: 'Eye of newt', xp: 100 },
  { level: 48, name: 'Superantipoison', herb: 'Irit leaf', secondary: 'Unicorn horn dust', xp: 106.3 },
  { level: 50, name: 'Fishing potion', herb: 'Avantoe', secondary: 'Snape grass', xp: 112.5 },
  { level: 52, name: 'Super energy', herb: 'Avantoe', secondary: 'Mort myre fungus', xp: 117.5 },
  { level: 53, name: 'Hunter potion', herb: 'Avantoe', secondary: 'Kebbit teeth dust', xp: 120 },
  { level: 55, name: 'Super strength', herb: 'Kwuarm', secondary: 'Limpwurt root', xp: 125 },
  { level: 60, name: 'Weapon poison', herb: 'Kwuarm', secondary: 'Dragon scale dust', xp: 137.5, potionPriceName: 'Weapon poison' },
  { level: 63, name: 'Super restore', herb: 'Snapdragon', secondary: "Red spiders' eggs", xp: 142.5 },
  { level: 66, name: 'Super defence', herb: 'Cadantine', secondary: 'White berries', xp: 150 },
  { level: 68, name: 'Antidote+', herb: 'Toadflax', secondary: 'Yew roots', xp: 155 },
  { level: 69, name: 'Antifire potion', herb: 'Lantadyme', secondary: 'Dragon scale dust', xp: 157.5 },
  { level: 72, name: 'Ranging potion', herb: 'Dwarf weed', secondary: 'Wine of Zamorak', xp: 162.5 },
  { level: 73, name: 'Weapon poison+', herb: 'Cactus spine', secondary: "Red spiders' eggs", xp: 190, potionPriceName: 'Weapon poison(+)' },
  { level: 76, name: 'Magic potion', herb: 'Lantadyme', secondary: 'Potato cactus', xp: 172.5 },
  { level: 78, name: 'Zamorak brew', herb: 'Torstol', secondary: 'Jangerberries', xp: 175 },
  { level: 79, name: 'Antidote++', herb: 'Irit leaf', secondary: 'Magic roots', xp: 177.5 },
  { level: 81, name: 'Saradomin brew', herb: 'Toadflax', secondary: 'Crushed nest', xp: 180 },
  { level: 81, name: 'Surge potion', herb: 'Torstol', secondary: 'Demonic tallow', xp: 185 },
  { level: 82, name: 'Weapon poison++', herb: 'Cave nightshade', secondary: 'Poison ivy berries', xp: 190, potionPriceName: 'Weapon poison(++)' },
  { level: 85, name: 'Ancient brew', herb: 'Dwarf weed', secondary: 'Nihil dust', xp: 190 },
  { level: 88, name: 'Menaphite remedy', herb: 'Dwarf weed', secondary: 'Lily of the Sands', xp: 200 },
  { level: 89, name: 'Armadyl brew', herb: 'Umbral coral', secondary: 'Rainbow crab paste', xp: 205 },
];
