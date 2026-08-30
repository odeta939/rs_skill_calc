const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const HERBLORE_INDEX = 16; // 0-based index of Herblore in the hiscores lite CSV

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/hiscores/:username', async (req, res) => {
  const { username } = req.params;

  if (!username || !username.trim()) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const url = `https://secure.runescape.com/m=hiscore_oldschool/index_lite.ws?player=${encodeURIComponent(username)}`;

  let upstream;
  try {
    upstream = await fetch(url);
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach OSRS hiscores' });
  }

  if (upstream.status === 404) {
    return res.status(404).json({ error: 'Player not found' });
  }
  if (!upstream.ok) {
    return res.status(502).json({ error: 'OSRS hiscores returned an error' });
  }

  const text = await upstream.text();
  const lines = text.trim().split('\n');
  const herbloreLine = lines[HERBLORE_INDEX];

  if (!herbloreLine) {
    return res.status(502).json({ error: 'Unexpected hiscores response' });
  }

  const [, level, xp] = herbloreLine.split(',').map(Number);

  if (!Number.isFinite(level) || !Number.isFinite(xp)) {
    return res.status(502).json({ error: 'Unexpected hiscores response' });
  }

  res.json({ level, xp });
});

const PRICE_CACHE_MS = 10 * 60 * 1000;
let priceCache = { at: 0, data: null };

app.get('/api/prices', async (req, res) => {
  const now = Date.now();
  if (priceCache.data && now - priceCache.at < PRICE_CACHE_MS) {
    return res.json(priceCache.data);
  }

  const headers = { 'User-Agent': 'rs-skill-calc herblore planner (personal project)' };

  try {
    const [mappingRes, latestRes] = await Promise.all([
      fetch('https://prices.runescape.wiki/api/v1/osrs/mapping', { headers }),
      fetch('https://prices.runescape.wiki/api/v1/osrs/latest', { headers }),
    ]);

    if (!mappingRes.ok || !latestRes.ok) {
      return res.status(502).json({ error: 'Could not reach the GE price API' });
    }

    const mapping = await mappingRes.json();
    const latest = await latestRes.json();

    const prices = {};
    for (const item of mapping) {
      const priceInfo = latest.data[item.id];
      if (!priceInfo) continue;
      prices[item.name] = {
        high: priceInfo.high ?? null,
        low: priceInfo.low ?? null,
        highTime: priceInfo.highTime ?? null,
        lowTime: priceInfo.lowTime ?? null,
      };
    }

    priceCache = { at: now, data: prices };
    res.json(prices);
  } catch (err) {
    res.status(502).json({ error: 'Could not reach the GE price API' });
  }
});

app.listen(PORT, () => {
  console.log(`Herblore planner running at http://localhost:${PORT}`);
});
