const KEY = 'movexa_favorites';

export function getFavorites(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleFavorite(houseId: string): string[] {
  const current = getFavorites();
  const next = current.includes(houseId)
    ? current.filter((id) => id !== houseId)
    : [...current, houseId];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  return next;
}

export function isFavorite(houseId: string): boolean {
  return getFavorites().includes(houseId);
}
