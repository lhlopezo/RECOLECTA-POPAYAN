export const POPAYAN_CENTER = {
  lat: 2.4448,
  lng: -76.6147,
} as const;

// Bounding box aproximado del casco urbano de Popayán para validar coordenadas razonables
export const POPAYAN_BOUNDS = {
  minLat: 2.38,
  maxLat: 2.52,
  minLng: -76.68,
  maxLng: -76.54,
} as const;

export function isWithinPopayanArea(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= POPAYAN_BOUNDS.minLat &&
    lat <= POPAYAN_BOUNDS.maxLat &&
    lng >= POPAYAN_BOUNDS.minLng &&
    lng <= POPAYAN_BOUNDS.maxLng
  );
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Ray-casting point-in-polygon for GeoJSON Polygon coordinates ([lng, lat][][])
 */
export function isPointInGeoJsonPolygon(
  lat: number,
  lng: number,
  rings: number[][][]
): boolean {
  if (!rings.length || rings[0].length < 3) return false;
  const outer = rings[0];
  let inside = false;
  for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
    const xi = outer[i][0];
    const yi = outer[i][1];
    const xj = outer[j][0];
    const yj = outer[j][1];
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
