const EARTH_RADIUS_M = 6371000;

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
}

export function formatTimer(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${Math.round(meters)} m`;
}

export function formatPace(distanceMeters: number, durationSec: number): string {
  if (distanceMeters < 20 || durationSec < 10) return '--:--';
  const secPerKm = durationSec / (distanceMeters / 1000);
  if (!Number.isFinite(secPerKm) || secPerKm > 3599) return '--:--';
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function estimateStepsFromDistance(distanceMeters: number): number {
  // Average ~0.76m stride for young adult male walking
  return Math.round(distanceMeters / 0.76);
}

export function estimateCaloriesFromWalk(steps: number, distanceMeters: number): number {
  if (distanceMeters >= 30) {
    return Math.round((distanceMeters / 1000) * 58);
  }
  return Math.round(steps * 0.042);
}
