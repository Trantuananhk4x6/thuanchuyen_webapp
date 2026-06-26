import { getDistanceMatrix } from "@/lib/goong/directions";

export interface StopPoint {
  id: string;
  tripPassengerId: string;
  type: "PICKUP" | "DROPOFF";
  lat: number;
  lng: number;
  address: string;
  seats: number;
}

export interface OptimizedStop extends StopPoint {
  order: number;
  pickupOrder?: number;
}

/**
 * Heuristic mặc định: project mỗi điểm lên polyline tuyến,
 * sắp xếp theo vị trí chiếu tăng dần → tự đảm bảo PICKUP < DROPOFF cùng khách.
 *
 * Dùng khoảng cách Haversine để ước lượng vị trí chiếu vì không có PostGIS phía JS.
 * (Thực tế tốt hơn nên chạy ST_LineLocatePoint trong Postgres.)
 */
export function heuristicOptimize(
  stops: StopPoint[],
  driverLat: number,
  driverLng: number,
): OptimizedStop[] {
  const withProjection = stops.map((s) => ({
    ...s,
    projection: haversineDistance(driverLat, driverLng, s.lat, s.lng),
  }));

  withProjection.sort((a, b) => a.projection - b.projection);

  let pickupOrder = 1;
  return withProjection.map((s, i) => ({
    ...s,
    order: i + 1,
    pickupOrder: s.type === "PICKUP" ? pickupOrder++ : undefined,
  }));
}

/**
 * Optimizer nâng cao: brute-force Pickup-and-Delivery TSP (N ≤ 6 khách → max 12 mốc).
 * Ràng buộc: DROPOFF_i phải đứng sau PICKUP_i của cùng khách.
 */
export async function tspOptimize(
  stops: StopPoint[],
  driverLat: number,
  driverLng: number,
): Promise<OptimizedStop[]> {
  const allPoints = [{ lat: driverLat, lng: driverLng }, ...stops.map((s) => ({ lat: s.lat, lng: s.lng }))];
  const matrix = await getDistanceMatrix(allPoints, allPoints);

  const n = stops.length;
  const pickupIndexOf: Record<string, number> = {};
  stops.forEach((s, i) => {
    if (s.type === "PICKUP") pickupIndexOf[s.tripPassengerId] = i;
  });

  let bestCost = Infinity;
  let bestPerm: number[] = [];

  const indices = stops.map((_, i) => i);
  for (const perm of permutations(indices)) {
    if (!satisfiesConstraints(perm, stops)) continue;

    let cost = matrix[0][perm[0] + 1].durationS;
    for (let i = 0; i < perm.length - 1; i++) {
      cost += matrix[perm[i] + 1][perm[i + 1] + 1].durationS;
    }

    if (cost < bestCost) {
      bestCost = cost;
      bestPerm = perm;
    }
  }

  if (bestPerm.length === 0) {
    return heuristicOptimize(stops, driverLat, driverLng);
  }

  let pickupOrder = 1;
  return bestPerm.map((idx, order) => ({
    ...stops[idx],
    order: order + 1,
    pickupOrder: stops[idx].type === "PICKUP" ? pickupOrder++ : undefined,
  }));
}

function satisfiesConstraints(perm: number[], stops: StopPoint[]): boolean {
  const posOf: Record<number, number> = {};
  perm.forEach((idx, pos) => (posOf[idx] = pos));

  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    if (s.type === "DROPOFF") {
      const pickupIdx = stops.findIndex(
        (x) => x.tripPassengerId === s.tripPassengerId && x.type === "PICKUP",
      );
      if (pickupIdx !== -1 && posOf[pickupIdx] >= posOf[i]) return false;
    }
  }
  return true;
}

function* permutations(arr: number[]): Generator<number[]> {
  if (arr.length <= 1) {
    yield arr;
    return;
  }
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of permutations(rest)) {
      yield [arr[i], ...p];
    }
  }
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}
