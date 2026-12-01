export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

/**
 * Computes invitation expiry timestamp: weddingDate + expiryDays (default 7 days),
 * anchored to end-of-day IST (23:59:59+05:30).
 */
export function calculateExpiresAt(weddingDate: string, expiryDays = 7): string {
  const base = new Date(`${weddingDate}T23:59:59+05:30`);
  base.setDate(base.getDate() + expiryDays);
  return base.toISOString();
}

export function isExpired(expiresAt: string): boolean {
  return Date.now() > new Date(expiresAt).getTime();
}
