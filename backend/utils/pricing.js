function parseAmount(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  const normalized = String(value || '')
    .replace(/[^0-9.]/g, '')
    .trim();

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function getPlatformFeeRupees() {
  const configured = Number(process.env.PLATFORM_FEE_RUPEES || 20);
  return Number.isFinite(configured) && configured >= 0 ? configured : 20;
}

function computeMarketplaceAmounts(landlordAmountInput) {
  const landlordAmount = parseAmount(landlordAmountInput);

  if (!Number.isFinite(landlordAmount) || landlordAmount <= 0) {
    throw new Error('A valid landlord amount is required');
  }

  const platformFee = getPlatformFeeRupees();
  const workerAmount = Math.max(0, landlordAmount - platformFee);

  if (workerAmount <= 0) {
    throw new Error('Worker amount must be greater than zero after platform fee');
  }

  return {
    landlordAmount: Number(landlordAmount.toFixed(2)),
    platformFee: Number(platformFee.toFixed(2)),
    workerAmount: Number(workerAmount.toFixed(2)),
    currency: 'INR'
  };
}

function formatDailyBudget(amount) {
  return `Rs ${Number(amount).toFixed(0)}/day`;
}

module.exports = {
  computeMarketplaceAmounts,
  formatDailyBudget,
  getPlatformFeeRupees,
  parseAmount
};
