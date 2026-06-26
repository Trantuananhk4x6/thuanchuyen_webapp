import { createHmac } from "crypto";

const TMN_CODE = () => process.env.VNPAY_TMN_CODE!;
const HASH_SECRET = () => process.env.VNPAY_HASH_SECRET!;
const VNPAY_URL = () => process.env.VNPAY_URL!;
const RETURN_URL = () => process.env.VNPAY_RETURN_URL!;

function sortObject(obj: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
}

function buildHashData(params: Record<string, string>): string {
  return new URLSearchParams(sortObject(params)).toString();
}

function sign(data: string): string {
  return createHmac("sha512", HASH_SECRET()).update(data).digest("hex");
}

export interface VNPayCreateOptions {
  orderId: string;
  amount: number;
  orderInfo: string;
  ipAddr: string;
}

export function createVNPayUrl(opts: VNPayCreateOptions): string {
  const date = new Date();
  const createDate = date
    .toISOString()
    .replace(/[-T:.Z]/g, "")
    .slice(0, 14);

  const params: Record<string, string> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: TMN_CODE(),
    vnp_Locale: "vn",
    vnp_CurrCode: "VND",
    vnp_TxnRef: opts.orderId,
    vnp_OrderInfo: opts.orderInfo,
    vnp_OrderType: "other",
    vnp_Amount: String(opts.amount * 100),
    vnp_ReturnUrl: RETURN_URL(),
    vnp_IpAddr: opts.ipAddr,
    vnp_CreateDate: createDate,
  };

  const hashData = buildHashData(params);
  const secureHash = sign(hashData);

  const url = new URL(VNPAY_URL());
  Object.entries(sortObject(params)).forEach(([k, v]) => url.searchParams.set(k, v));
  url.searchParams.set("vnp_SecureHash", secureHash);

  return url.toString();
}

export function verifyVNPayWebhook(query: Record<string, string>): boolean {
  const { vnp_SecureHash, ...rest } = query;
  const hashData = buildHashData(rest as Record<string, string>);
  const expected = sign(hashData);
  return vnp_SecureHash === expected;
}
