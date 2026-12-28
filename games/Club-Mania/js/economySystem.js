// Club Mania v1.6.0 — Business Empire: Unified Ledger, Weighted-Average Inventory, Pricing & Promos

export const PRICING_STRATEGIES = Object.freeze({
  hemat: { id: 'hemat', label: 'Hemat (85%)', multiplier: 0.85, desc: 'Lebih mudah dibeli tamu, antrean berpotensi bertambah.' },
  standar: { id: 'standar', label: 'Standar (100%)', multiplier: 1.0, desc: 'Harga dasar seimbang sesuai standar awal.' },
  premium: { id: 'premium', label: 'Premium (120%)', multiplier: 1.2, desc: 'Margin naik, risiko penolakan tinggi jika antrean/rating buruk.' },
});

export const NIGHT_PROMOS = Object.freeze({
  none: { id: 'none', name: 'Tanpa Promosi', cost: 0, minTier: 1, spawnMult: 1.0, priceMult: 1.0, hypeBonus: 0, desc: 'Operasional standar tanpa biaya promosi.' },
  happy_hour: { id: 'happy_hour', name: 'Happy Hour Promo', cost: 120, minTier: 2, spawnMult: 1.28, priceMult: 0.92, hypeBonus: 12, desc: '+28% kedatangan tamu, diskon 8% minuman, risiko antrean padat.' },
  community_promo: { id: 'community_promo', name: 'Promosi Komunitas', cost: 160, minTier: 2, spawnMult: 1.35, priceMult: 1.0, hypeBonus: 18, desc: '+35% tamu lokal & sosial, cocok saat bartender siap.' },
  dj_showcase: { id: 'dj_showcase', name: 'DJ Showcase Night', cost: 240, minTier: 2, spawnMult: 1.42, priceMult: 1.08, hypeBonus: 28, desc: '+42% tamu & daya beli +8%, butuh ruang & DJ aktif.' },
});

export const STOCK_CONFIG = Object.freeze({
  drinks: { id: 'drinks', name: 'Bahan Minuman', unitCost: 10, packSize: 10, starterFreeUnits: 12 },
  food: { id: 'food', name: 'Bahan Makanan', unitCost: 16, packSize: 10, starterFreeUnits: 6 },
});

const VALID_CATEGORIES = new Set([
  'sales',
  'refund',
  'bonus',
  'payroll',
  'dj_fee',
  'promo',
  'opex',
  'inventory_buy',
  'asset_buy',
  'asset_sell',
  'expansion',
]);

function assertSafeInt(val, name) {
  if (typeof val !== 'number' || !Number.isFinite(val) || !Number.isSafeInteger(val)) {
    throw new Error(`Invalid integer for ${name}: ${String(val)}`);
  }
  return val;
}

export class EconomyEngine {
  constructor(initialCash = 800, options = {}) {
    this.cash = assertSafeInt(Math.round(initialCash), 'initialCash');
    this.openingCash = this.cash;
    this.nightNumber = options.nightNumber || 1;
    this.nightId = `night_${this.nightNumber}`;
    this.simTime = 0;
    this.txSeq = 1;
    this.partialHistory = Boolean(options.partialHistory);

    // Pricing & Promos
    this.pricingStrategy = 'standar';
    this.activePromoId = 'none';
    this.promoConfirmedThisNight = false;
    this.autoRestock = { enabled: false, maxSpend: 150, minCashReserve: 250, ranThisNight: false };

    // Weighted-average inventory pools (units, totalValue, reservedUnits)
    // Free starter stock has $0 cost basis unless explicitly configured as 0 (e.g. accounting tests)
    const freeDrinks = options.starterFreeDrinks ?? STOCK_CONFIG.drinks.starterFreeUnits;
    const freeFood = options.starterFreeFood ?? 0;
    this.inventory = {
      drinks: { units: freeDrinks, totalValue: 0, reserved: 0, consumedThisNight: 0, openingValue: 0, purchasedValue: 0 },
      food: { units: freeFood, totalValue: 0, reserved: 0, consumedThisNight: 0, openingValue: 0, purchasedValue: 0 },
    };
    this.starterStockGranted = freeDrinks > 0;

    // Ledgers & Replay Guards
    this.processedActionKeys = new Set();
    this.transactions = []; // current night detailed transactions
    this.detailedNights = []; // max 7 recent nights with full transactions
    this.nightSummaries = []; // max 30 nights summarized
    this.consumptionHistory = { drinks: [], food: [] }; // last 3 nights consumption

    // Current night counters
    this.currentNight = this._createEmptyNightStats(this.nightNumber, this.cash);
    this.recoveryCountThisNight = 0;
  }

  _createEmptyNightStats(nightNumber, openingCash) {
    return {
      nightNumber,
      nightId: `night_${nightNumber}`,
      openingCash,
      sales: 0,
      salesByCategory: { drinks: 0, food: 0, tickets: 0, vip: 0, other: 0 },
      refunds: 0,
      bonus: 0,
      cogs: 0,
      payroll: 0,
      djFees: 0,
      promoCost: 0,
      otherOpex: 0,
      inventoryBuy: 0,
      assetBuy: 0,
      assetSell: 0,
      expansion: 0,
      guestsServed: 0,
      guestsWalkedOut: 0,
      priceRejections: 0,
      stockouts: 0,
      promoId: this.activePromoId,
      promoActualSales: 0,
    };
  }

  setSimTime(t) {
    if (typeof t === 'number' && Number.isFinite(t) && t >= 0) {
      this.simTime = Math.round(t * 10) / 10;
    }
  }

  // Single cash & ledger entry point
  recordTransaction({
    category,
    amount,
    source = 'system',
    orderRef = null,
    actionKey = null,
    salesBucket = 'other',
    allowNegativeBalance = false,
  }) {
    if (!VALID_CATEGORIES.has(category)) {
      return { ok: false, error: `Unknown category: ${category}` };
    }
    if (typeof amount !== 'number' || !Number.isFinite(amount)) {
      return { ok: false, error: 'Amount must be a finite number.' };
    }
    const signed = Math.round(amount);
    if (!Number.isSafeInteger(signed)) {
      return { ok: false, error: 'Amount exceeds safe integer.' };
    }
    if (actionKey && this.processedActionKeys.has(actionKey)) {
      return { ok: false, duplicate: true, error: 'Duplicate actionKey ignored.' };
    }
    if (!allowNegativeBalance && this.cash + signed < 0) {
      return { ok: false, insufficientCash: true, error: 'Insufficient cash.' };
    }

    const balanceBefore = this.cash;
    const balanceAfter = balanceBefore + signed;
    if (!Number.isSafeInteger(balanceAfter)) {
      return { ok: false, error: 'Balance overflow.' };
    }

    const tx = {
      txId: `tx_${this.nightNumber}_${this.txSeq++}`,
      nightId: this.nightId,
      simTime: this.simTime,
      category,
      amount: signed,
      source,
      orderRef,
      actionKey: actionKey || null,
      balanceBefore,
      balanceAfter,
    };

    this.cash = balanceAfter;
    if (actionKey) this.processedActionKeys.add(actionKey);
    this.transactions.push(tx);

    // Update current night accounting buckets strictly
    const n = this.currentNight;
    switch (category) {
      case 'sales':
        n.sales += signed;
        if (n.salesByCategory[salesBucket] !== undefined) {
          n.salesByCategory[salesBucket] += signed;
        } else {
          n.salesByCategory.other += signed;
        }
        if (this.activePromoId !== 'none') n.promoActualSales += signed;
        break;
      case 'refund':
        n.refunds += Math.abs(signed);
        break;
      case 'bonus':
        n.bonus += signed;
        break;
      case 'payroll':
        n.payroll += Math.abs(signed);
        break;
      case 'dj_fee':
        n.djFees += Math.abs(signed);
        break;
      case 'promo':
        n.promoCost += Math.abs(signed);
        break;
      case 'opex':
        n.otherOpex += Math.abs(signed);
        break;
      case 'inventory_buy':
        n.inventoryBuy += Math.abs(signed);
        break;
      case 'asset_buy':
        n.assetBuy += Math.abs(signed);
        break;
      case 'asset_sell':
        n.assetSell += signed;
        break;
      case 'expansion':
        n.expansion += Math.abs(signed);
        break;
      default:
        break;
    }

    return { ok: true, tx };
  }

  // Buy inventory: reduces cash ONCE, adds units + value to weighted-average pool (NOT COGS yet!)
  buyStock(kind, qty, totalCostOverride = null, actionKey = null) {
    const pool = this.inventory[kind];
    const cfg = STOCK_CONFIG[kind];
    if (!pool || !cfg) return { ok: false, error: `Unknown stock kind: ${kind}` };
    if (!Number.isInteger(qty) || qty <= 0) return { ok: false, error: 'Quantity must be positive integer.' };

    const totalCost = totalCostOverride !== null ? Math.round(totalCostOverride) : qty * cfg.unitCost;
    if (!Number.isSafeInteger(totalCost) || totalCost < 0) {
      return { ok: false, error: 'Invalid stock cost.' };
    }

    const txRes = this.recordTransaction({
      category: 'inventory_buy',
      amount: -totalCost,
      source: `restock_${kind}`,
      actionKey,
    });
    if (!txRes.ok) return txRes;

    pool.units += qty;
    pool.totalValue += totalCost;
    pool.purchasedValue += totalCost;
    return { ok: true, tx: txRes.tx, units: pool.units, totalValue: pool.totalValue };
  }

  getAvailableStock(kind) {
    const pool = this.inventory[kind];
    if (!pool) return 0;
    return Math.max(0, pool.units - pool.reserved);
  }

  reserveStock(kind, qty = 1) {
    if (!Number.isInteger(qty) || qty <= 0) return false;
    if (this.getAvailableStock(kind) < qty) {
      this.currentNight.stockouts += 1;
      return false;
    }
    this.inventory[kind].reserved += qty;
    return true;
  }

  releaseStockReservation(kind, qty = 1) {
    const pool = this.inventory[kind];
    if (!pool || qty <= 0) return;
    pool.reserved = Math.max(0, pool.reserved - qty);
  }

  // Consume inventory using weighted-average cost with remainder preservation (does NOT reduce cash!)
  consumeStock(kind, qty = 1, fromReserved = false) {
    const pool = this.inventory[kind];
    if (!pool) return { ok: false, error: `Unknown stock kind: ${kind}` };
    if (!Number.isInteger(qty) || qty <= 0) return { ok: false, error: 'Quantity must be positive integer.' };
    if (pool.units < qty) {
      this.currentNight.stockouts += 1;
      return { ok: false, stockout: true, error: `Out of ${kind} stock.` };
    }

    const cogs = qty === pool.units
      ? pool.totalValue
      : Math.round((pool.totalValue * qty) / pool.units);

    pool.units -= qty;
    pool.totalValue -= cogs;
    if (fromReserved) pool.reserved = Math.max(0, pool.reserved - qty);
    pool.consumedThisNight += qty;
    this.currentNight.cogs += cogs;
    return { ok: true, cogs, remainingUnits: pool.units, remainingValue: pool.totalValue };
  }

  // Complete a service sale atomically (stock consumption + cash sale + idempotency guard)
  completeServiceSale({
    kind = 'drinks',
    qty = 1,
    unitPrice,
    source = 'bar_service',
    orderRef = null,
    actionKey = null,
    fromReserved = false,
    requireStock = true,
  }) {
    if (!Number.isInteger(qty) || qty <= 0) return { ok: false, error: 'Invalid qty.' };
    if (actionKey && this.processedActionKeys.has(actionKey)) {
      return { ok: false, duplicate: true, error: 'Duplicate order ignored.' };
    }
    if (requireStock && this.inventory[kind] && this.inventory[kind].units < qty) {
      this.currentNight.stockouts += 1;
      return { ok: false, stockout: true, error: `Stok ${kind} habis!` };
    }

    const totalSale = Math.round(unitPrice * qty);
    const txRes = this.recordTransaction({
      category: 'sales',
      amount: totalSale,
      source,
      orderRef,
      actionKey,
      salesBucket: kind === 'food' ? 'food' : kind === 'vip' ? 'vip' : kind === 'tickets' ? 'tickets' : 'drinks',
    });
    if (!txRes.ok) return txRes;

    let cogs = 0;
    if (requireStock && this.inventory[kind]) {
      const cRes = this.consumeStock(kind, qty, fromReserved);
      cogs = cRes.ok ? cRes.cogs : 0;
    }
    this.currentNight.guestsServed += 1;
    return { ok: true, tx: txRes.tx, cogs };
  }

  // Refund tied to an original sale transaction, capped so total refunds never exceed original sale
  refundTransaction(originalTxId, refundAmount, actionKey = null) {
    const orig = this.transactions.find((t) => t.txId === originalTxId && t.category === 'sales');
    if (!orig) return { ok: false, error: 'Original sale transaction not found.' };
    const req = Math.round(Math.abs(refundAmount));
    if (req <= 0) return { ok: false, error: 'Refund must be positive.' };

    const alreadyRefunded = this.transactions
      .filter((t) => t.category === 'refund' && t.orderRef === originalTxId)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const remainingCap = Math.max(0, orig.amount - alreadyRefunded);
    if (remainingCap <= 0) return { ok: false, error: 'Transaction already fully refunded.' };

    const finalRefund = Math.min(req, remainingCap);
    return this.recordTransaction({
      category: 'refund',
      amount: -finalRefund,
      source: 'customer_refund',
      orderRef: originalTxId,
      actionKey,
      allowNegativeBalance: true,
    });
  }

  // Pricing strategy (Night 2+ unlock, locked at order time)
  setPricingStrategy(strategyId) {
    if (!PRICING_STRATEGIES[strategyId]) return false;
    this.pricingStrategy = strategyId;
    return true;
  }

  getPriceMultiplier() {
    const base = PRICING_STRATEGIES[this.pricingStrategy]?.multiplier || 1.0;
    const promoMult = NIGHT_PROMOS[this.activePromoId]?.priceMult || 1.0;
    return base * promoMult;
  }

  // NPC purchase acceptance check based on budget, rating, queue & price
  evaluateGuestPriceAcceptance({ basePrice, budget = 120, rating = 2.0, queueLen = 0 }) {
    const finalPrice = Math.round(basePrice * this.getPriceMultiplier());
    if (budget < finalPrice) {
      return { accepted: false, finalPrice, reason: 'Harga melebihi anggaran tamu.' };
    }
    if (this.pricingStrategy === 'premium') {
      const valueScore = rating * 20 - queueLen * 12;
      if (valueScore < 22) {
        this.currentNight.priceRejections += 1;
        return { accepted: false, finalPrice, reason: 'Harga Premium ditolak karena rating/antrean kurang baik.' };
      }
    }
    return { accepted: true, finalPrice, reason: 'OK' };
  }

  // Optional Tier 2+ Nightly Promo
  activatePromo(promoId, clubTier = 1, actionKey = null) {
    const def = NIGHT_PROMOS[promoId];
    if (!def) return { ok: false, error: 'Promo tidak ditemukan.' };
    if (promoId !== 'none' && clubTier < def.minTier) {
      return { ok: false, error: `Promo ini terbuka mulai Tier ${def.minTier}.` };
    }
    if (promoId === 'none') {
      this.activePromoId = 'none';
      return { ok: true, promo: def };
    }
    if (this.promoConfirmedThisNight) {
      return { ok: false, error: 'Promo malam ini sudah dikonfirmasi.' };
    }
    const txRes = this.recordTransaction({
      category: 'promo',
      amount: -def.cost,
      source: `promo_${promoId}`,
      actionKey: actionKey || `promo_${this.nightId}_${promoId}`,
    });
    if (!txRes.ok) return txRes;

    this.activePromoId = promoId;
    this.promoConfirmedThisNight = true;
    this.currentNight.promoId = promoId;
    return { ok: true, promo: def, tx: txRes.tx };
  }

  // Prorated payroll helper (accumulates fraction before rounding)
  payPayroll(amount, source = 'staff_payroll', actionKey = null) {
    const due = Math.round(Math.max(0, amount));
    if (due <= 0) return { ok: true, paid: 0, shortfall: 0 };
    const payable = Math.min(this.cash, due);
    const shortfall = due - payable;
    if (payable > 0) {
      const res = this.recordTransaction({
        category: 'payroll',
        amount: -payable,
        source,
        actionKey,
      });
      if (!res.ok) return res;
    }
    return { ok: true, paid: payable, shortfall };
  }

  // $0 Cash Recovery Path: slow owner basic house mix (small revenue share, capped 5x/night)
  performOwnerBasicRecovery(actionKey = null) {
    if (this.recoveryCountThisNight >= 5) {
      return { ok: false, error: 'Batas layanan darurat owner malam ini (5×) tercapai.' };
    }
    const share = 15;
    const res = this.recordTransaction({
      category: 'sales',
      amount: share,
      source: 'owner_recovery_service',
      salesBucket: 'drinks',
      actionKey: actionKey || `recovery_${this.nightId}_${this.recoveryCountThisNight + 1}`,
    });
    if (!res.ok) return res;
    this.recoveryCountThisNight += 1;
    this.currentNight.guestsServed += 1;
    return { ok: true, earned: share, tx: res.tx };
  }

  // Optional auto-restock run max 1x per night opening
  runOpeningAutoRestock(hasKitchen = false) {
    if (!this.autoRestock.enabled || this.autoRestock.ranThisNight) return { ran: false, spent: 0 };
    this.autoRestock.ranThisNight = true;
    let spent = 0;
    const kinds = hasKitchen ? ['drinks', 'food'] : ['drinks'];
    for (const kind of kinds) {
      const needed = Math.max(0, this.estimateNextNightNeed(kind) - this.inventory[kind].units);
      if (needed <= 0) continue;
      const cfg = STOCK_CONFIG[kind];
      const maxAffordableUnits = Math.floor(
        Math.max(0, Math.min(this.autoRestock.maxSpend - spent, this.cash - this.autoRestock.minCashReserve)) / cfg.unitCost
      );
      const buyQty = Math.min(needed, maxAffordableUnits);
      if (buyQty > 0) {
        const r = this.buyStock(kind, buyQty, null, `autorestock_${this.nightId}_${kind}`);
        if (r.ok) spent += buyQty * cfg.unitCost;
      }
    }
    return { ran: true, spent };
  }

  estimateNextNightNeed(kind) {
    const hist = this.consumptionHistory[kind] || [];
    if (!hist.length) return kind === 'drinks' ? 12 : 6;
    const avg = hist.reduce((s, v) => s + v, 0) / hist.length;
    return Math.max(4, Math.ceil(avg * 1.15));
  }

  // Canonical KPIs & exact financial reconciliation
  getFinancialReport(nextExpansionCost = 1500) {
    const n = this.currentNight;
    const netSales = n.sales - n.refunds;
    const operatingProfit = netSales - n.cogs - n.payroll - n.djFees - n.promoCost - n.otherOpex;
    const cashFlowNet = this.transactions.reduce((s, t) => s + t.amount, 0);
    const reconciledEndingCash = n.openingCash + cashFlowNet;
    const cashDiscrepancy = this.cash - reconciledEndingCash;

    const drinksInv = this.inventory.drinks;
    const foodInv = this.inventory.food;
    const endingInventoryValue = drinksInv.totalValue + foodInv.totalValue;
    const expansionShortfall = Math.max(0, nextExpansionCost - this.cash);

    // Data-driven recommendation
    let recommendation = 'Pertahankan layanan cepat dan pantau stok sebelum membuka malam berikutnya.';
    if (n.stockouts > 0) {
      recommendation = `Terjadi ${n.stockouts}× kehabisan stok! Restock bahan minuman agar pesanan tidak hilang.`;
    } else if (n.guestsWalkedOut >= 3 && drinksInv.units >= 4) {
      const lostEst = n.guestsWalkedOut * 30;
      recommendation = `${n.guestsWalkedOut} tamu pergi saat menunggu (~$${lostEst} potensi hilang) meski stok cukup — pertimbangkan sewa Bartender ($160/malam).`;
    } else if (n.priceRejections >= 2) {
      recommendation = `${n.priceRejections} tamu menolak harga Premium. Turunkan ke Standar (100%) atau tingkatkan rating klub.`;
    } else if (expansionShortfall === 0 && nextExpansionCost > 0) {
      recommendation = `Kas sudah mencukupi untuk ekspansi ($${nextExpansionCost.toLocaleString()})! Buka panel Expand jika siap.`;
    }

    return {
      nightNumber: n.nightNumber,
      openingCash: n.openingCash,
      endingCash: this.cash,
      reconciledEndingCash,
      cashDiscrepancy,
      sales: n.sales,
      salesByCategory: { ...n.salesByCategory },
      refunds: n.refunds,
      netSales,
      cogs: n.cogs,
      payroll: n.payroll,
      djFees: n.djFees,
      promoCost: n.promoCost,
      otherOpex: n.otherOpex,
      operatingProfit,
      bonus: n.bonus,
      inventoryBuy: n.inventoryBuy,
      assetBuy: n.assetBuy,
      assetSell: n.assetSell,
      expansion: n.expansion,
      endingInventoryValue,
      drinksUnits: drinksInv.units,
      drinksValue: drinksInv.totalValue,
      foodUnits: foodInv.units,
      foodValue: foodInv.totalValue,
      guestsServed: n.guestsServed,
      guestsWalkedOut: n.guestsWalkedOut,
      priceRejections: n.priceRejections,
      stockouts: n.stockouts,
      expansionShortfall,
      recommendation,
      partialHistory: this.partialHistory,
    };
  }

  closeNightAndAdvance() {
    const report = this.getFinancialReport(0);

    // Record consumption history (rolling 3 nights)
    for (const kind of ['drinks', 'food']) {
      this.consumptionHistory[kind].push(this.inventory[kind].consumedThisNight);
      if (this.consumptionHistory[kind].length > 3) this.consumptionHistory[kind].shift();
      this.inventory[kind].consumedThisNight = 0;
      this.inventory[kind].openingValue = this.inventory[kind].totalValue;
      this.inventory[kind].purchasedValue = 0;
      this.inventory[kind].reserved = 0;
    }

    // Store summary (max 30 nights) & detailed transactions (max 7 nights)
    this.nightSummaries.push(report);
    if (this.nightSummaries.length > 30) this.nightSummaries.shift();

    this.detailedNights.push({ nightId: this.nightId, transactions: [...this.transactions] });
    if (this.detailedNights.length > 7) this.detailedNights.shift();

    // Advance to next night cleanly
    this.nightNumber += 1;
    this.nightId = `night_${this.nightNumber}`;
    this.transactions = [];
    this.activePromoId = 'none';
    this.promoConfirmedThisNight = false;
    this.autoRestock.ranThisNight = false;
    this.recoveryCountThisNight = 0;
    this.currentNight = this._createEmptyNightStats(this.nightNumber, this.cash);

    return report;
  }

  serialize() {
    return {
      cash: this.cash,
      openingCash: this.openingCash,
      nightNumber: this.nightNumber,
      simTime: this.simTime,
      txSeq: this.txSeq,
      partialHistory: this.partialHistory,
      pricingStrategy: this.pricingStrategy,
      activePromoId: this.activePromoId,
      promoConfirmedThisNight: this.promoConfirmedThisNight,
      autoRestock: { ...this.autoRestock },
      starterStockGranted: this.starterStockGranted,
      inventory: {
        drinks: { ...this.inventory.drinks },
        food: { ...this.inventory.food },
      },
      processedActionKeys: [...this.processedActionKeys].slice(-250),
      transactions: this.transactions.slice(-200),
      detailedNights: this.detailedNights.slice(-7),
      nightSummaries: this.nightSummaries.slice(-30),
      consumptionHistory: {
        drinks: [...this.consumptionHistory.drinks],
        food: [...this.consumptionHistory.food],
      },
      currentNight: { ...this.currentNight, salesByCategory: { ...this.currentNight.salesByCategory } },
      recoveryCountThisNight: this.recoveryCountThisNight,
    };
  }

  hydrate(data, fallbackCash = 800, fallbackNight = 1) {
    if (!data || typeof data !== 'object') {
      // Legacy save migration: use saved cash as clean reconciliation baseline, mark partialHistory
      this.cash = Math.round(fallbackCash);
      this.openingCash = this.cash;
      this.nightNumber = fallbackNight;
      this.nightId = `night_${fallbackNight}`;
      this.partialHistory = true;
      this.currentNight = this._createEmptyNightStats(fallbackNight, this.cash);
      return;
    }
    this.cash = typeof data.cash === 'number' ? Math.round(data.cash) : Math.round(fallbackCash);
    this.openingCash = typeof data.openingCash === 'number' ? Math.round(data.openingCash) : this.cash;
    this.nightNumber = data.nightNumber || fallbackNight;
    this.nightId = `night_${this.nightNumber}`;
    this.simTime = data.simTime || 0;
    this.txSeq = data.txSeq || 1;
    this.partialHistory = Boolean(data.partialHistory);
    this.pricingStrategy = PRICING_STRATEGIES[data.pricingStrategy] ? data.pricingStrategy : 'standar';
    this.activePromoId = NIGHT_PROMOS[data.activePromoId] ? data.activePromoId : 'none';
    this.promoConfirmedThisNight = Boolean(data.promoConfirmedThisNight);
    if (data.autoRestock) this.autoRestock = { ...this.autoRestock, ...data.autoRestock };
    this.starterStockGranted = Boolean(data.starterStockGranted);
    if (data.inventory?.drinks) this.inventory.drinks = { ...this.inventory.drinks, ...data.inventory.drinks };
    if (data.inventory?.food) this.inventory.food = { ...this.inventory.food, ...data.inventory.food };
    this.processedActionKeys = new Set(Array.isArray(data.processedActionKeys) ? data.processedActionKeys : []);
    this.transactions = Array.isArray(data.transactions) ? data.transactions : [];
    this.detailedNights = Array.isArray(data.detailedNights) ? data.detailedNights.slice(-7) : [];
    this.nightSummaries = Array.isArray(data.nightSummaries) ? data.nightSummaries.slice(-30) : [];
    if (data.consumptionHistory) {
      this.consumptionHistory = {
        drinks: Array.isArray(data.consumptionHistory.drinks) ? data.consumptionHistory.drinks.slice(-3) : [],
        food: Array.isArray(data.consumptionHistory.food) ? data.consumptionHistory.food.slice(-3) : [],
      };
    }
    if (data.currentNight) {
      this.currentNight = {
        ...this._createEmptyNightStats(this.nightNumber, this.openingCash),
        ...data.currentNight,
        salesByCategory: {
          ...this._createEmptyNightStats(this.nightNumber, this.openingCash).salesByCategory,
          ...(data.currentNight.salesByCategory || {}),
        },
      };
    } else {
      this.currentNight = this._createEmptyNightStats(this.nightNumber, this.cash);
    }
    this.recoveryCountThisNight = data.recoveryCountThisNight || 0;
  }
}
