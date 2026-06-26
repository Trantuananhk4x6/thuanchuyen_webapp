import { NextRequest } from "next/server";
import { ok, Errors } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/context";
import { findOfferedMatchesByDriver } from "@/repositories/trip-request.repository";
import { findDriverByUserId } from "@/repositories/driver.repository";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  const driver = await findDriverByUserId(auth.payload.userId);
  if (!driver) return Errors.notFound("Hồ sơ tài xế không tồn tại");

  const items = await findOfferedMatchesByDriver(driver.id);
  return ok({ items, total: items.length });
}
