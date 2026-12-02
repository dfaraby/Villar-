/**
 * Formats a numeric value into Indonesian Rupiah format:
 * e.g. 750000 -> "Rp750.000", 1250000 -> "Rp1.250.000"
 */
export function formatIDR(amount: number): string {
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(numeric)) {
    return 'Rp0';
  }
  const formatted = Math.round(numeric)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp${formatted}`;
}

/**
 * Formats date into readable string, e.g. "15 Okt 2026"
 */
export function formatDate(dateString: string): string {
  if (typeof dateString !== 'string' || !dateString.trim()) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateString;
  }
}

/**
 * Formats date and time, e.g. "15 Okt 2026, 14:30 WIB"
 */
export function formatDateTime(dateString: string): string {
  if (typeof dateString !== 'string' || !dateString.trim()) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return (
      new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date) + ' WIB'
    );
  } catch {
    return dateString;
  }
}

/**
 * Calculates days between two YYYY-MM-DD dates
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  if (typeof checkIn !== 'string' || typeof checkOut !== 'string' || !checkIn || !checkOut) return 1;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diffTime = end.getTime() - start.getTime();
  if (!Number.isFinite(diffTime)) return 1;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 1;
}
