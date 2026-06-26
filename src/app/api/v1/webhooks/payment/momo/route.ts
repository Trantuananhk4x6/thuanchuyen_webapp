import { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifyMoMoWebhook } from "@/lib/payments/momo";
import { handleMoMoCallback } from "@/services/payment.service";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ message: "Bad request" }, { status: 400 });

  if (!verifyMoMoWebhook(body)) {
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 });
  }

  try {
    await handleMoMoCallback(body);
    return NextResponse.json({ message: "OK" });
  } catch (e) {
    console.error("[MoMo webhook]", e);
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
