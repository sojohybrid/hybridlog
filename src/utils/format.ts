export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateEs(isoDate: string): string {
  if (typeof isoDate !== 'string' || !isoDate) return 'Sin fecha';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Formats seconds into mm:ss or h:mm:ss
 */
export function formatDuration(totalSeconds: number | '' | null | undefined): string {
  if (totalSeconds === '' || totalSeconds === null || totalSeconds === undefined || totalSeconds <= 0) {
    return '--:--';
  }
  const sec = Math.round(totalSeconds);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Formats pace in seconds per km -> "4:35 /km"
 */
export function formatPace(secPerKm: number | null | undefined): string {
  if (!secPerKm || !Number.isFinite(secPerKm) || secPerKm <= 0) return '--:-- /km';
  const rounded = Math.round(secPerKm);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

export function calculatePaceSecPerKm(distanceKm: number | '', durationSeconds: number | ''): number | null {
  if (
    typeof distanceKm !== 'number' ||
    typeof durationSeconds !== 'number' ||
    distanceKm <= 0 ||
    durationSeconds <= 0
  ) {
    return null;
  }
  return durationSeconds / distanceKm;
}

/** Velocidad media de bici en km/h ("27.4 km/h"), o "-- km/h" si falta un dato */
export function formatBikeSpeed(distanceKm: number | '', durationSeconds: number | ''): string {
  const secPerKm = calculatePaceSecPerKm(distanceKm, durationSeconds);
  return secPerKm ? `${(3600 / secPerKm).toFixed(1)} km/h` : '-- km/h';
}

/**
 * Formats 3-digit numeric input into "M:SS" (e.g. "405" -> "4:05")
 */
export function formatPaceInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 3);
  if (digits.length <= 1) return digits;
  return `${digits[0]}:${digits.slice(1)}`;
}
