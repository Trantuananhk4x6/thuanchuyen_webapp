import { createHmac } from "crypto";
import { v4 as uuidv4 } from "uuid";

const PARTNER_CODE = () => process.env.MOMO_PARTNER_CODE!;
const ACCESS_KEY = () => process.env.MOMO_ACCESS_KEY!;
const SECRET_KEY = () => process.env.MOMO_SECRET_KEY!;
const ENDPOINT = () => process.env.MOMO_ENDPOINT!;
const RETURN_URL = () => process.env.MOMO_RETURN_URL!;
const NOTIFY_URL = () => process.env.MOMO_NOTIFY_URL!;

function sign(data: string): string {
  return createHmac("sha256", SECRET_KEY()).update(data).digest("hex");
}

export interface MoMoCreateOptions {
  orderId: string;
  amount: number;
  orderInfo: string;
}

export async function createMoMoPayment(opts: MoMoCreateOptions): Promise<string> {
  const requestId = uuidv4();
  const rawSignature = [
    `accessKey=${ACCESS_KEY()}`,
    `amount=${opts.amount}`,
    `extraData=`,
    `ipnUrl=${NOTIFY_URL()}`,
    `orderId=${opts.orderId}`,
    `orderInfo=${opts.orderInfo}`,
    `partnerCode=${PARTNER_CODE()}`,
    `redirectUrl=${RETURN_URL()}`,
    `requestId=${requestId}`,
    `requestType=payWithMethod`,
  ].join("&");

  const body = {
    partnerCode: PARTNER_CODE(),
    partnerName: "Thuận Đường",
    storeId: "ThuanDuong",
    requestId,
    amount: opts.amount,
    orderId: opts.orderId,
    orderInfo: opts.orderInfo,
    redirectUrl: RETURN_URL(),
    ipnUrl: NOTIFY_URL(),
    requestType: "payWithMethod",
    extraData: "",
    lang: "vi",
    signature: sign(rawSignature),
  };

  const res = await fetch(ENDPOINT(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const json = await res.json();
  if (json.resultCode !== 0) {
    throw new Error(`MoMo error ${json.resultCode}: ${json.message}`);
  }
  return json.payUrl;
}

export function verifyMoMoWebhook(body: Record<string, string>): boolean {
  const rawSignature = [
    `accessKey=${ACCESS_KEY()}`,
    `amount=${body.amount}`,
    `extraData=${body.extraData}`,
    `message=${body.message}`,
    `orderId=${body.orderId}`,
    `orderInfo=${body.orderInfo}`,
    `orderType=${body.orderType}`,
    `partnerCode=${body.partnerCode}`,
    `payType=${body.payType}`,
    `requestId=${body.requestId}`,
    `responseTime=${body.responseTime}`,
    `resultCode=${body.resultCode}`,
    `transId=${body.transId}`,
  ].join("&");

  return sign(rawSignature) === body.signature;
}
