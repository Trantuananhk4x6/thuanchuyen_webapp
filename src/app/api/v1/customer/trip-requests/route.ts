import { NextRequest } from "next/server";
import { ok, created, Errors } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/context";
import { CreateTripRequestSchema, ListTripsSchema } from "@/validators/customer.validator";
import {
  createTripRequest,
  findRequestsByCustomer,
  createMatch,
} from "@/repositories/trip-request.repository";
import { calculateQuote } from "@/services/matching.service";
import { findDriverByUserId } from "@/repositories/driver.repository";
import { notify } from "@/lib/notifications/notification.service";
import { findUserById } from "@/repositories/user.repository";

const REQUEST_TTL_HOURS = 24;

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  const params = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = ListTripsSchema.safeParse(params);
  if (!parsed.success) return Errors.validation(parsed.error.errors[0].message);

  const items = await findRequestsByCustomer(
    auth.payload.userId,
    parsed.data.status as never,
  );
  return ok({ items, total: items.length });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = CreateTripRequestSchema.safeParse(body);
  if (!parsed.success) return Errors.validation(parsed.error.errors[0].message);

  const { pickup, dropoff, ...rest } = parsed.data;

  const { distanceKm, durationMin, quotedPrice } = await calculateQuote(
    pickup.lat,
    pickup.lng,
    dropoff.lat,
    dropoff.lng,
  );

  const request = await createTripRequest({
    customer: { connect: { id: auth.payload.userId } },
    pickupLat: pickup.lat,
    pickupLng: pickup.lng,
    pickupAddress: rest.pickupAddress,
    dropoffLat: dropoff.lat,
    dropoffLng: dropoff.lng,
    dropoffAddress: rest.dropoffAddress,
    departureTime: new Date(rest.departureTime),
    seats: rest.seats,
    cargoWeightKg: rest.cargoWeightKg,
    bookingMode: rest.bookingMode,
    targetDriverId: rest.targetDriverId,
    quotedPrice,
    distanceKm,
    durationMin,
    expiresAt: new Date(Date.now() + REQUEST_TTL_HOURS * 60 * 60 * 1000),
  });

  if (rest.bookingMode === "DIRECT_BOOK" && rest.targetDriverId) {
    const targetDriver = await findDriverByUserId(rest.targetDriverId);
    if (targetDriver) {
      await createMatch({
        request: { connect: { id: request.id } },
        driverRoute: { connect: { id: "placeholder" } },
        driverProfile: { connect: { id: targetDriver.id } },
        detourKm: 0,
        fareShare: quotedPrice,
        driverNet: Math.round(quotedPrice * 0.85),
        status: "OFFERED",
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });

      const [customer, driverUser] = await Promise.all([
        findUserById(auth.payload.userId),
        findUserById(rest.targetDriverId),
      ]);

      if (customer && driverUser) {
        void notify({
          userId: targetDriver.userId,
          phone: driverUser.phone ?? undefined,
          event: "DIRECT_BOOK_REQUESTED",
          templateData: {
            customerName: customer.fullName ?? "Khách hàng",
            pickup: rest.pickupAddress,
            dropoff: rest.dropoffAddress,
            departureTime: rest.departureTime,
          },
        });
      }
    }
  }

  return created({ request });
}
