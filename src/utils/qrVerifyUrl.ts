/**
 * Builds the canonical verification URL encoded inside QR codes so any phone scanner
 * or gate tablet opens the TechySheikhpura verification screen directly.
 */
export function buildPassVerifyUrl(id: string, sig?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://dilkhushkumardev.github.io';
  const rawBase = import.meta.env.BASE_URL || '/';
  const basePath = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const params = new URLSearchParams({ q: id.trim() });
  if (sig?.trim()) {
    params.set('sig', sig.trim());
  }
  return `${origin}${basePath}verify?${params.toString()}`;
}
