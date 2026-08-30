const usernameInput = document.getElementById('username');
const lookupBtn = document.getElementById('lookupBtn');
const lookupStatus = document.getElementById('lookupStatus');

const resultCard = document.getElementById('resultCard');
const currentLevelDisplay = document.getElementById('currentLevelDisplay');
const goalLevelSelect = document.getElementById('goalLevel');
const planBtn = document.getElementById('planBtn');
const planStatus = document.getElementById('planStatus');

const summaryCard = document.getElementById('summaryCard');
const summaryText = document.getElementById('summaryText');
const stepsCard = document.getElementById('stepsCard');
const stepsTableBody = document.querySelector('#stepsTable tbody');
const totalsCard = document.getElementById('totalsCard');
const herbTotals = document.getElementById('herbTotals');
const secondaryTotals = document.getElementById('secondaryTotals');
const otherTotals = document.getElementById('otherTotals');

const costCard = document.getElementById('costCard');
const costTableBody = document.getElementById('costTableBody');
const revenueTableBody = document.getElementById('revenueTableBody');
const resetPricesBtn = document.getElementById('resetPricesBtn');
const totalMoneyNeeded = document.getElementById('totalMoneyNeeded');
const totalRevenueText = document.getElementById('totalRevenueText');
const estimatedProfitText = document.getElementById('estimatedProfitText');

let costRows = [];
let revenueRows = [];

const stepsTableHead = document.getElementById('stepsTableHead');

let currentXp = null;
let currentLevel = null;
let pricesPromise = null;

function setStatus(el, message, kind) {
  el.textContent = message;
  el.className = `status ${kind || ''}`.trim();
}

function formatGp(amount) {
  if (amount == null) return 'n/a';
  const rounded = Math.round(amount);
  return `${rounded >= 0 ? '' : '-'}${Math.abs(rounded).toLocaleString()} gp`;
}

function formatAge(unixSeconds) {
  if (!unixSeconds) return 'unknown';
  const diffMs = Date.now() - unixSeconds * 1000;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}


function renderTotalsList(el, entries) {
  el.innerHTML = entries
    .map(([name, qty]) => `<li>${qty.toLocaleString()} x ${name}</li>`)
    .join('');
}

function itemPriceInfoFromEntry(entry) {
  if (!entry || entry.high == null) return null;
  return { price: entry.high, age: formatAge(entry.highTime) };
}

function buildCostRows(plan, prices) {
  const items = [
    ...Object.entries(plan.totals.byHerb).map(([name, qty]) => ({
      name,
      qty,
      entry: herbPriceEntry(prices, name),
    })),
    ...Object.entries(plan.totals.bySecondary).map(([name, qty]) => ({
      name,
      qty,
      entry: prices[name] || null,
    })),
    { name: 'Vial of water', qty: plan.totals.totalPotions, entry: prices['Vial of water'] || null },
  ];

  return items.map((item) => {
    const info = itemPriceInfoFromEntry(item.entry);
    return {
      name: item.name,
      qty: item.qty,
      marketPrice: info ? info.price : null,
      currentPrice: info ? info.price : null,
      age: info ? info.age : 'unknown',
    };
  });
}

function buildRevenueRows(plan) {
  const byPotion = new Map();
  for (const step of plan.steps) {
    if (!step.potion) continue;
    const qtySold = step.potionsNeeded * (step.potion.doseRatio ?? 1);
    const existing = byPotion.get(step.potion.name);
    if (existing) {
      existing.qtyMade += step.potionsNeeded;
      existing.qtySold += qtySold;
    } else {
      byPotion.set(step.potion.name, {
        name: step.potion.name,
        qtyMade: step.potionsNeeded,
        qtySold,
        marketPrice: step.potion.sellPrice,
        currentPrice: step.potion.sellPrice,
      });
    }
  }
  return Array.from(byPotion.values());
}

function renderCostSection(plan, prices) {
  costRows = buildCostRows(plan, prices);
  revenueRows = buildRevenueRows(plan);
  renderCostTable();
  renderRevenueTable();
  recomputeTotals();
  costCard.hidden = false;
}

function renderCostTable() {
  costTableBody.innerHTML = costRows
    .map((row, index) => {
      const priceCell =
        row.marketPrice == null
          ? `<input type="number" min="0" step="1" class="price-input" data-kind="cost" data-index="${index}" placeholder="unknown" />`
          : `<input type="number" min="0" step="1" class="price-input" data-kind="cost" data-index="${index}" value="${row.currentPrice}" />`;
      return `<tr>
        <td>${row.name}</td>
        <td>${row.qty.toLocaleString()}</td>
        <td>${priceCell}</td>
        <td>${row.age}</td>
        <td data-line-total-for="cost-${index}"></td>
      </tr>`;
    })
    .join('');

  costTableBody.querySelectorAll('input[data-kind="cost"]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const index = Number(e.target.dataset.index);
      const value = parseFloat(e.target.value);
      costRows[index].currentPrice = Number.isFinite(value) ? value : null;
      recomputeTotals();
    });
  });
}

function renderRevenueTable() {
  revenueTableBody.innerHTML = revenueRows
    .map((row, index) => {
      const priceCell =
        row.marketPrice == null
          ? `<input type="number" min="0" step="1" class="price-input" data-kind="revenue" data-index="${index}" placeholder="unknown" />`
          : `<input type="number" min="0" step="1" class="price-input" data-kind="revenue" data-index="${index}" value="${row.currentPrice}" />`;
      return `<tr>
        <td>${row.name}</td>
        <td>${row.qtyMade.toLocaleString()}</td>
        <td>${row.qtySold.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
        <td>${priceCell}</td>
        <td data-line-total-for="revenue-${index}"></td>
      </tr>`;
    })
    .join('');

  revenueTableBody.querySelectorAll('input[data-kind="revenue"]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const index = Number(e.target.dataset.index);
      const value = parseFloat(e.target.value);
      revenueRows[index].currentPrice = Number.isFinite(value) ? value : null;
      recomputeTotals();
    });
  });
}

function recomputeTotals() {
  let totalCost = 0;
  let someCostUnknown = false;
  costRows.forEach((row, index) => {
    const cell = costTableBody.querySelector(`[data-line-total-for="cost-${index}"]`);
    if (row.currentPrice == null) {
      someCostUnknown = true;
      if (cell) cell.textContent = 'n/a';
      return;
    }
    const lineTotal = row.currentPrice * row.qty;
    totalCost += lineTotal;
    if (cell) cell.textContent = formatGp(lineTotal);
  });

  let totalRevenue = 0;
  let someRevenueUnknown = false;
  revenueRows.forEach((row, index) => {
    const cell = revenueTableBody.querySelector(`[data-line-total-for="revenue-${index}"]`);
    if (row.currentPrice == null) {
      someRevenueUnknown = true;
      if (cell) cell.textContent = 'n/a';
      return;
    }
    const lineTotal = row.currentPrice * row.qtySold;
    totalRevenue += lineTotal;
    if (cell) cell.textContent = formatGp(lineTotal);
  });

  totalMoneyNeeded.textContent = `Total money needed: ${formatGp(totalCost)}${
    someCostUnknown ? ' (some items unpriced - actual total is higher)' : ''
  }`;
  totalRevenueText.textContent = `Total revenue: ${formatGp(totalRevenue)}${
    someRevenueUnknown ? ' (some potions unpriced - actual revenue is higher)' : ''
  }`;

  const estimatedProfit = totalRevenue - totalCost;
  estimatedProfitText.textContent = `Estimated ${estimatedProfit >= 0 ? 'profit' : 'loss'}: ${formatGp(
    estimatedProfit
  )}${someCostUnknown || someRevenueUnknown ? ' (partial - some prices unavailable)' : ''}`;
}

resetPricesBtn.addEventListener('click', () => {
  costRows.forEach((row) => {
    row.currentPrice = row.marketPrice;
  });
  revenueRows.forEach((row) => {
    row.currentPrice = row.marketPrice;
  });
  renderCostTable();
  renderRevenueTable();
  recomputeTotals();
});

function populateGoalLevels(fromLevel) {
  goalLevelSelect.innerHTML = '';
  for (let level = fromLevel + 1; level <= 99; level++) {
    const opt = document.createElement('option');
    opt.value = level;
    opt.textContent = level;
    goalLevelSelect.appendChild(opt);
  }
}

lookupBtn.addEventListener('click', async () => {
  const username = usernameInput.value.trim();
  if (!username) {
    setStatus(lookupStatus, 'Enter an account name first.', 'error');
    return;
  }

  resultCard.hidden = true;
  summaryCard.hidden = true;
  stepsCard.hidden = true;
  totalsCard.hidden = true;
  costCard.hidden = true;
  setStatus(lookupStatus, 'Looking up...', '');
  lookupBtn.disabled = true;

  try {
    const res = await fetch(`/api/hiscores/${encodeURIComponent(username)}`);
    const data = await res.json();

    if (!res.ok) {
      setStatus(lookupStatus, data.error || 'Lookup failed.', 'error');
      return;
    }

    currentXp = data.xp;
    currentLevel = data.level;

    setStatus(lookupStatus, `Found ${username}.`, 'success');
    currentLevelDisplay.textContent = `Current Herblore level: ${currentLevel} (${currentXp.toLocaleString()} xp)`;
    populateGoalLevels(currentLevel);
    resultCard.hidden = false;
  } catch (err) {
    setStatus(lookupStatus, 'Could not reach the server.', 'error');
  } finally {
    lookupBtn.disabled = false;
  }
});

planBtn.addEventListener('click', async () => {
  if (currentXp === null) return;

  const goalLevel = Number(goalLevelSelect.value);
  const planType = document.querySelector('input[name="planType"]:checked').value;
  setStatus(planStatus, '', '');
  summaryCard.hidden = true;
  stepsCard.hidden = true;
  totalsCard.hidden = true;
  costCard.hidden = true;
  planBtn.disabled = true;

  try {
    setStatus(planStatus, 'Fetching live GE prices...', '');
    if (!pricesPromise) pricesPromise = fetchPrices();
    const prices = await pricesPromise;
    const potionsWithProfit = withProfit(POTIONS, prices);

    const scoreFn =
      planType === 'profit' ? (p) => (p.profit != null ? p.profit : -Infinity) : undefined;

    const plan = computePlan(currentXp, goalLevel, potionsWithProfit, { scoreFn });
    setStatus(planStatus, '', '');
    renderPlan(plan, planType, prices);
  } catch (err) {
    setStatus(planStatus, err.message || 'Could not calculate a plan.', 'error');
  } finally {
    planBtn.disabled = false;
  }
});

function renderPlan(plan, planType, prices) {
  const profitMode = planType === 'profit';

  let summary =
    `Level ${plan.startLevel} -> ${plan.goalLevel}: make ${plan.totals.totalPotions.toLocaleString()} ` +
    `potions for ${Math.round(plan.totals.totalXpGained).toLocaleString()} xp.`;
  if (profitMode) {
    summary += ` Estimated net ${plan.totals.totalProfit >= 0 ? 'profit' : 'cost'}: ${formatGp(plan.totals.totalProfit)}.`;
  }
  summaryText.textContent = summary;
  summaryCard.hidden = false;

  stepsTableHead.innerHTML = profitMode
    ? `<th>Levels</th><th>Potion</th><th>Potions to make</th><th>Herb</th><th>Vials of water</th>
       <th>Secondary</th><th>Cost/potion</th><th>Revenue/potion</th><th>Profit/potion</th><th>Step total</th>`
    : `<th>Levels</th><th>Potion</th><th>Potions to make</th><th>Herb</th><th>Vials of water</th><th>Secondary</th>`;

  stepsTableBody.innerHTML = '';
  for (const step of plan.steps) {
    const tr = document.createElement('tr');
    if (!step.potion) {
      const colspan = profitMode ? 9 : 5;
      tr.innerHTML = `<td>${step.fromLevel}-${step.toLevel}</td><td colspan="${colspan}">${step.note}</td>`;
    } else {
      let html = `
        <td>${step.fromLevel}-${step.toLevel}</td>
        <td>${step.potion.name}</td>
        <td>${step.potionsNeeded.toLocaleString()}</td>
        <td>${step.potionsNeeded.toLocaleString()} x ${step.potion.herb}</td>
        <td>${step.potionsNeeded.toLocaleString()}</td>
        <td>${step.potionsNeeded.toLocaleString()} x ${step.potion.secondary}</td>
      `;
      if (profitMode) {
        const stepTotal = step.potion.profit != null ? step.potion.profit * step.potionsNeeded : null;
        html += `
          <td>${formatGp(step.potion.cost)}</td>
          <td>${formatGp(step.potion.revenue)}</td>
          <td>${formatGp(step.potion.profit)}</td>
          <td>${formatGp(stepTotal)}</td>
        `;
      }
      tr.innerHTML = html;
    }
    stepsTableBody.appendChild(tr);
  }
  stepsCard.hidden = false;

  renderTotalsList(herbTotals, Object.entries(plan.totals.byHerb));
  renderTotalsList(secondaryTotals, Object.entries(plan.totals.bySecondary));
  renderTotalsList(otherTotals, [['Vial of water', plan.totals.totalPotions]]);
  totalsCard.hidden = false;

  renderCostSection(plan, prices);
}
