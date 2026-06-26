import { createVNPayUrl } from "@/lib/payments/vnpay";
import { createMoMoPayment } from "@/lib/payments/momo";
import {
  createPayment,
  findPaymentByProviderRef,
  updatePaymentStatus,
} from "@/repositories/payment.repository";
import { updateTrip } from "@/repositories/trip.repository";
import { broadcastToCustomer } from "@/lib/supabase/realtime";
import { notify } from "@/lib/notifications/notification.service";
import { findUserById } from "@/repositories/user.repository";
import { findTripById } from "@/repositories/trip.repository";

export async function initiatePayment(
  tripId: string,
  customerId: string,
  gateway: "VNPAY" | "MOMO",
  amount: number,
  ipAddr: string,
) {
  const payment = await createPayment({
    tripId,
    customerId,
    amount,
    gateway,
  });

  let paymentUrl: string;

  if (gateway === "VNPAY") {
    paymentUrl = createVNPayUrl({
      orderId: payment.id,
      amount,
      orderInfo: `Thanh toan chuyen ${tripId}`,
      ipAddr,
    });
  } else {
    paymentUrl = await createMoMoPayment({
      orderId: payment.id,
      amount,
      orderInfo: `Thanh toán chuyến ${tripId}`,
    });
  }

  await updatePaymentStatus(payment.id, "PENDING", { providerRef: payment.id });

  return { paymentId: payment.id, paymentUrl };
}

export async function handleVNPayCallback(query: Record<string, string>) {
  const orderId = query["vnp_TxnRef"];
  const responseCode = query["vnp_ResponseCode"];

  const payment = await findPaymentByProviderRef(orderId);
  if (!payment) throw new Error("Không tìm thấy thanh toán");

  if (responseCode === "00") {
    await updatePaymentStatus(payment.id, "PAID", {
      providerRef: query["vnp_TransactionNo"],
      paidAt: new Date(),
    });
    await onPaymentSuccess(payment.tripId, payment.customerId, payment.amount);
  } else {
    await updatePaymentStatus(payment.id, "FAILED");
  }
}

export async function handleMoMoCallback(body: Record<string, string>) {
  const orderId = body["orderId"];
  const resultCode = Number(body["resultCode"]);

  const payment = await findPaymentByProviderRef(orderId);
  if (!payment) throw new Error("Không tìm thấy thanh toán");

  if (resultCode === 0) {
    await updatePaymentStatus(payment.id, "PAID", {
      providerRef: body["transId"],
      paidAt: new Date(),
    });
    await onPaymentSuccess(payment.tripId, payment.customerId, payment.amount);
  } else {
    await updatePaymentStatus(payment.id, "FAILED");
  }
}

async function onPaymentSuccess(tripId: string, customerId: string, amount: number) {
  await updateTrip(tripId, { status: "ACTIVE" });
  await broadcastToCustomer(customerId, "payment.required", { tripId, paid: true });

  const user = await findUserById(customerId);
  if (user) {
    await notify({
      userId: customerId,
      phone: user.phone ?? undefined,
      email: user.email ?? undefined,
      event: "PAYMENT_SUCCESS",
      templateData: { amount: String(amount), providerRef: tripId },
    });
  }
}
