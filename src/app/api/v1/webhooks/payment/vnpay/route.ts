import { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifyVNPayWebhook } from "@/lib/payments/vnpay";
import { handleVNPayCallback } from "@/services/payment.service";

export async function GET(req: NextRequest) {
  const query = Object.fromEntries(req.nextUrl.searchParams);

  if (!verifyVNPayWebhook(query)) {
    return NextResponse.json({ RspCode: "97", Message: "Invalid signature" });
  }

  try {
    await handleVNPayCallback(query);
    return NextResponse.json({ RspCode: "00", Message: "Confirm success" });
  } catch (e) {
    console.error("[VNPay webhook]", e);
    return NextResponse.json({ RspCode: "99", Message: "Unknown error" });
  }
}
