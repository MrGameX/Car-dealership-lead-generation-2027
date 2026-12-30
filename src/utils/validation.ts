// Validation constants mirroring firebase-blueprint.json verbatim
export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const PHONE_PATTERN = /^\+?[0-9\s\-]{7,24}$/;

export function slugifyVehicleId(year: number, make: string, model: string): string {
  const base = `${year}-${make}-${model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'vehicle'}-${suffix}`;
}

export function isValidSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/')
  );
}

export function sanitizePhoneInput(raw: string): string {
  return raw.replace(/[^\d+\s\-]/g, '').trim().slice(0, 24);
}

export function isValidPhone(phone: string): boolean {
  const cleaned = sanitizePhoneInput(phone);
  return cleaned.length >= 7 && cleaned.length <= 24 && PHONE_PATTERN.test(cleaned);
}

export function clampText(text: string, maxLen: number): string {
  return text.trim().slice(0, maxLen);
}

export function getPublicVehicleUrl(vehicleId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/v/${encodeURIComponent(vehicleId)}`;
}
