const vnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })

/** Formats an integer number of VND like "190.000 ₫" (non-breaking space before the symbol). */
export function formatVnd(amount: number): string {
  return `${vnd.format(amount)}\u00a0₫`
}
