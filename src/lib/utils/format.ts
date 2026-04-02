/**
 * Format number as INR using Indian number system (lakhs/crores)
 * e.g., 1,23,456.78
 */
export function formatINR(amount: number, showSymbol = true): string {
  const formatter = new Intl.NumberFormat('en-IN', {
    style: showSymbol ? 'currency' : 'decimal',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return formatter.format(amount);
}

/**
 * Format number as USD
 */
export function formatUSD(amount: number, showSymbol = true): string {
  const formatter = new Intl.NumberFormat('en-US', {
    style: showSymbol ? 'currency' : 'decimal',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return formatter.format(amount);
}

/**
 * Format price with both INR primary and USD secondary
 * e.g., "₹5,42,830.00 ($6,543.21)"
 */
export function formatDualCurrency(inr: number, usd: number): string {
  return `${formatINR(inr)} (${formatUSD(usd)})`;
}

/**
 * Format percentage with + or - sign
 * e.g., "+3.45%" or "-1.23%"
 */
export function formatPercentage(value: number, decimals = 2): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Format large numbers in Indian format (lakhs/crores)
 * e.g., 1.5L, 2.3Cr
 */
export function formatCompactINR(amount: number): string {
  const absAmount = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (absAmount >= 10000000) {
    return `${sign}₹${(absAmount / 10000000).toFixed(2)}Cr`;
  }
  if (absAmount >= 100000) {
    return `${sign}₹${(absAmount / 100000).toFixed(2)}L`;
  }
  if (absAmount >= 1000) {
    return `${sign}₹${(absAmount / 1000).toFixed(1)}K`;
  }
  return `${sign}₹${absAmount.toFixed(2)}`;
}

/**
 * Format a crypto quantity with appropriate decimal places
 */
export function formatCryptoQuantity(quantity: number, symbol: string): string {
  // BTC-like: show up to 8 decimals
  // Others: show up to 4 decimals
  const decimals = ['BTC', 'ETH', 'SOL'].includes(symbol) ? 6 : 2;
  return `${quantity.toFixed(decimals)} ${symbol}`;
}

/**
 * Format relative time (e.g., "5 minutes ago", "2 hours ago")
 */
export function formatRelativeTime(date: Date | string): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - value.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return value.toLocaleDateString('en-IN');
}

/**
 * Format date for display (IST default)
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}
