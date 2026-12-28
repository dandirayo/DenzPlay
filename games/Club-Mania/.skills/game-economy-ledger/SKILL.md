---
name: club-mania-economy-ledger
description: Project-local engineering standards for Club Mania v1.6.0 single-ledger accounting, weighted-average inventory valuation, pricing elasticity, nightly promos, and zero-discrepancy financial reconciliation.
---

# Club Mania Economy Ledger Engineering Guide

1. **Single Cash & Ledger Path**:
   - Every cash change must go through `EconomyEngine.recordTransaction()` using integer currency units, rejecting `NaN`, `Infinity`, negative quantities, and unsafe integers.
   - Deduplicate idempotent actions via `actionKey` while allowing distinct orders with identical amounts.
2. **Strict Separation of Buckets**:
   - `sales` (operating revenue), `refund` (reduces net sales, capped at original sale), `bonus` (non-operating bonus — never triggers sales targets), `payroll`, `dj_fee`, `promo`, `opex`, `inventory_buy` (cash out, asset increase — NOT operating expense until consumed as `cogs`), `asset_buy`, `asset_sell`, `expansion`.
3. **Weighted-Average Inventory Valuation**:
   - Free starter stock enters at `$0` cost basis.
   - Paid restocks add `(qty, totalCost)` to pool `(units, totalValue)`.
   - Consuming `q` units computes exact `cogs = q === units ? totalValue : Math.round((totalValue * q) / units)`, preserving rounding remainder so the final unit consumes 100% of remaining stock value.
4. **Canonical Reconciliation Formulas**:
   - `netSales = sales - refunds`
   - `operatingProfit = netSales - cogs - payroll - djFees - promoCost - otherOpex`
   - `endingCash = openingCash + sum(signedCashTransactions)`
   - `endingInventoryValue = openingInvValue + invPurchases - cogs`
   - `expansionShortfall = Math.max(0, expansionCost - cash)`
