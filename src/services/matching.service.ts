import { prisma } from "@/lib/db/prisma";
import { getActivePricing } from "@/repositories/pricing.repository";
import { getDirections } from "@/lib/goong/directions";

export interface MatchCandidate {
  driverId: string;
  driverProfileId: string;
  name: string;
  avatar: string | null;
  vehicleType: string;
  plate: string;
  seatsAvailable: number;
  departureTime: Date;
  rating: number;
  detourKm: number;
  quotedPrice: number;
  routeId: string;
}

/**
 * Tìm tài xế phù hợp bằng cách kiểm tra:
 * 1. Tài xế online + KYC approved
 * 2. Đủ ghế trống
 * 3. Detour từ điểm đón/trả của khách không vượt maxDetourKm
 *
 * NOTE: Trong production nên dùng ST_DWithin + ST_LineLocatePoint trong Postgres
 * thay vì tính trong JS để tận dụng PostGIS index.
 */
export async function findMatchingDrivers(params: {
  pickupLat: number;
  pickupLng: number;
  dropoffLat: number;
  dropoffLng: number;
  departureTime: Date;
  seats: number;
}): Promise<MatchCandidate[]> {
  const window = 3 * 60 * 60 * 1000;
  const minDep = new Date(params.departureTime.getTime() - window);
  const maxDep = new Date(params.departureTime.getTime() + window);

  const routes = await prisma.driverRoute.findMany({
    where: {
      status: "ACTIVE",
      departureTime: { gte: minDep, lte: maxDep },
      availableSeats: { gte: params.seats },
      driverProfile: {
        verificationStatus: "APPROVED",
        isOnline: true,
      },
    },
    include: {
      driverProfile: {
        include: { user: true },
      },
    },
    take: 50,
  });

  const candidates: MatchCandidate[] = [];

  for (const route of routes) {
    const detour = await estimateDetour(
      route.originLat,
      route.originLng,
      route.destLat,
      route.destLng,
      params.pickupLat,
      params.pickupLng,
      params.dropoffLat,
      params.dropoffLng,
    );

    if (detour > route.maxDetourKm) continue;

    const pricing = await getActivePricing();
    const quotedPrice = calculateFare(detour, pricing);

    candidates.push({
      driverId: route.driverProfile.userId,
      driverProfileId: route.driverProfileId,
      name: route.driverProfile.user.fullName ?? "Tài xế",
      avatar: route.driverProfile.user.avatarUrl,
      vehicleType: route.driverProfile.vehicleType,
      plate: route.driverProfile.vehiclePlate,
      seatsAvailable: route.availableSeats,
      departureTime: route.departureTime,
      rating: route.driverProfile.rating,
      detourKm: detour,
      quotedPrice,
      routeId: route.id,
    });
  }

  return candidates.sort((a, b) => {
    const scoreA = a.rating * 2 - a.detourKm * 0.1;
    const scoreB = b.rating * 2 - b.detourKm * 0.1;
    return scoreB - scoreA;
  });
}

export async function calculateQuote(
  pickupLat: number,
  pickupLng: number,
  dropoffLat: number,
  dropoffLng: number,
) {
  const { distanceKm, durationMin } = await getDirections(
    pickupLat,
    pickupLng,
    dropoffLat,
    dropoffLng,
  );

  const pricing = await getActivePricing();
  const quotedPrice = calculateFare(distanceKm, pricing);

  return { distanceKm, durationMin, quotedPrice };
}

function calculateFare(
  distanceKm: number,
  pricing: { baseFare: number; perKmTiers: unknown } | null,
): number {
  if (!pricing) return Math.round(distanceKm * 5000);

  const tiers = pricing.perKmTiers as Array<{ upToKm: number; pricePerKm: number }>;
  let fare = pricing.baseFare;
  let remaining = distanceKm;

  for (const tier of tiers.sort((a, b) => a.upToKm - b.upToKm)) {
    if (remaining <= 0) break;
    const chunk = Math.min(remaining, tier.upToKm);
    fare += chunk * tier.pricePerKm;
    remaining -= chunk;
  }

  if (remaining > 0) {
    const lastTier = tiers[tiers.length - 1];
    fare += remaining * (lastTier?.pricePerKm ?? 5000);
  }

  return Math.round(fare);
}

async function estimateDetour(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  pickupLat: number,
  pickupLng: number,
  dropoffLat: number,
  dropoffLng: number,
): Promise<number> {
  try {
    const [original, withDetour] = await Promise.all([
      getDirections(originLat, originLng, destLat, destLng),
      getDirections(originLat, originLng, pickupLat, pickupLng).then(async (leg1) => {
        const leg2 = await getDirections(pickupLat, pickupLng, dropoffLat, dropoffLng);
        const leg3 = await getDirections(dropoffLat, dropoffLng, destLat, destLng);
        return { distanceKm: leg1.distanceKm + leg2.distanceKm + leg3.distanceKm };
      }),
    ]);
    return Math.max(0, withDetour.distanceKm - original.distanceKm);
  } catch {
    return haversine(originLat, originLng, pickupLat, pickupLng);
  }
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
