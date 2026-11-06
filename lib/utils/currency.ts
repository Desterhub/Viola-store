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
 * Convert number to Indian currency words (e.g. 200000 -> "Indian Rupees Two Lakh Only")
 */
export function numberToWordsINR(amount: number | null | undefined): string {
  if (!amount || isNaN(amount) || amount === 0) return "Indian Rupees Zero Only";

  const num = Math.round(Math.abs(amount));
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
  ];

  function convertHundreds(n: number): string {
    let str = "";
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + " Hundred ";
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + ones[n % 10] : "");
    } else if (n > 0) {
      str += ones[n];
    }
    return str.trim();
  }

  const crore = Math.floor(num / 10000000);
  let remainder = num % 10000000;
  const lakh = Math.floor(remainder / 100000);
  remainder %= 100000;
  const thousand = Math.floor(remainder / 1000);
  remainder %= 1000;
  const hundredAndRest = remainder;

  const parts: string[] = [];
  if (crore > 0) parts.push(convertHundreds(crore) + " Crore");
  if (lakh > 0) parts.push(convertHundreds(lakh) + " Lakh");
  if (thousand > 0) parts.push(convertHundreds(thousand) + " Thousand");
  if (hundredAndRest > 0) parts.push(convertHundreds(hundredAndRest));

  return `Indian Rupees ${parts.join(" ")} Only`;
}
