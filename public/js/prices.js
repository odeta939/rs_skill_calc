// Fetches live GE prices (proxied through /api/prices) and attaches
// cost/revenue/profit estimates to each potion.
//
// Buying is priced at the item's "high" (insta-buy) price, selling at the
// finished potion's "low" (insta-sell) price - a conservative, quick-trade
// estimate rather than an optimistic mid-price one.
async function fetchPrices() {
  const res = await fetch('/api/prices');
  if (!res.ok) {
    throw new Error('Could not load GE prices');
  }
  return res.json();
}

function priceOf(prices, name, field) {
  const entry = prices[name];
  if (!entry || entry[field] == null) return null;
  return entry[field];
}

// A few "herbs" (e.g. Cactus spine, Umbral coral) have no grimy/clean
// distinction and are just sold as-is - fall back to the plain name.
function grimyItemName(herb) {
  return `Grimy ${herb.charAt(0).toLowerCase()}${herb.slice(1)}`;
}

// Resolves the price entry (high/low/highTime/lowTime) actually used for a
// herb, trying the grimy variant first.
function herbPriceEntry(prices, herb) {
  return prices[grimyItemName(herb)] || prices[herb] || null;
}

// A freshly made potion has 3 doses, but potions are traded on the GE as
// 4-dose - selling means decanting first: 4 made (3-dose) potions = 12 doses
// = 3 sellable 4-dose potions. So each made potion is only worth 3/4 of a
// 4-dose potion's price. Overridden potion names (e.g. Weapon poison, which
// has no dose-suffixed GE listing) are assumed to already be the sold form.
const MADE_TO_SOLD_RATIO = 3 / 4;

function withProfit(potions, prices) {
  return potions.map((p) => {
    const herbEntry = herbPriceEntry(prices, p.herb);
    const herbCost = herbEntry && herbEntry.high != null ? herbEntry.high : null;
    const secondaryCost = priceOf(prices, p.secondary, 'high');
    const vialCost = priceOf(prices, 'Vial of water', 'high') ?? 1;
    const isOverride = Boolean(p.potionPriceName);
    const doseRatio = isOverride ? 1 : MADE_TO_SOLD_RATIO;
    const potionPriceName = p.potionPriceName || `${p.name}(4)`;
    const sellPrice = priceOf(prices, potionPriceName, 'low');
    const revenue = sellPrice != null ? sellPrice * doseRatio : null;

    const hasAllPrices = herbCost != null && secondaryCost != null && revenue != null;
    const cost = hasAllPrices ? herbCost + secondaryCost + vialCost : null;
    const profit = hasAllPrices ? revenue - cost : null;

    return { ...p, cost, revenue, profit, sellPrice, doseRatio };
  });
}
