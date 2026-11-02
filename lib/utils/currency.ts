/**
 * Format currency with Indian number grouping (e.g. ₹ 1,25,000)
 */
export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return "₹ 0";
  }
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `₹ ${formatted}`;
}

/**
 * Calculate percentage discount between MRP and discounted price
 */
export function calculateDiscountPercentage(mrp: number, discounted: number): number {
  if (!mrp || !discounted || mrp <= discounted) return 0;
  return Math.round(((mrp - discounted) / mrp) * 100);
}
