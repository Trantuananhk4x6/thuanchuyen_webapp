import type { NotificationEvent } from "@/types/enums";

export interface NotificationTemplate {
  subject?: string;
  emailHtml: (data: Record<string, string>) => string;
  zaloTemplateId: string;
  zaloData: (data: Record<string, string>) => Record<string, string>;
}

const templates: Record<NotificationEvent, NotificationTemplate> = {
  TRIP_ACCEPTED: {
    subject: "Tài xế đã nhận cuốc của bạn",
    emailHtml: (d) => `
      <h2>Cuốc xe đã được nhận!</h2>
      <p>Tài xế <strong>${d.driverName}</strong> (${d.plate}) đã nhận cuốc của bạn.</p>
      <p>Khởi hành: <strong>${d.departureTime}</strong></p>
      <p>Bạn là hành khách số <strong>${d.pickupOrder}</strong> trên ${d.totalPassengers} người.</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_TRIP_ACCEPTED ?? "",
    zaloData: (d) => ({
      driver_name: d.driverName,
      plate: d.plate,
      departure_time: d.departureTime,
      pickup_order: d.pickupOrder,
    }),
  },

  DIRECT_BOOK_REQUESTED: {
    subject: "Bạn có yêu cầu đặt xe mới",
    emailHtml: (d) => `
      <h2>Yêu cầu đặt xe trực tiếp</h2>
      <p>Khách <strong>${d.customerName}</strong> muốn đặt xe với bạn.</p>
      <p>Từ: ${d.pickup} → ${d.dropoff}</p>
      <p>Giờ: ${d.departureTime}</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_TRIP_ACCEPTED ?? "",
    zaloData: (d) => ({
      customer_name: d.customerName,
      pickup: d.pickup,
      dropoff: d.dropoff,
    }),
  },

  PAYMENT_SUCCESS: {
    subject: "Thanh toán thành công",
    emailHtml: (d) => `
      <h2>Thanh toán thành công</h2>
      <p>Số tiền: <strong>${d.amount} VND</strong></p>
      <p>Mã giao dịch: ${d.providerRef}</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_PAYMENT_SUCCESS ?? "",
    zaloData: (d) => ({ amount: d.amount, provider_ref: d.providerRef }),
  },

  TRIP_STARTED: {
    subject: "Chuyến đi đã bắt đầu",
    emailHtml: (d) => `<h2>Chuyến đi đã bắt đầu!</h2><p>Tài xế đang trên đường đến đón bạn.</p>`,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_TRIP_STARTED ?? "",
    zaloData: () => ({}),
  },

  TRIP_COMPLETED: {
    subject: "Chuyến đi hoàn thành",
    emailHtml: (d) => `
      <h2>Chuyến đi hoàn thành</h2>
      <p>Cảm ơn bạn đã sử dụng Thuận Đường!</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_TRIP_COMPLETED ?? "",
    zaloData: () => ({}),
  },

  WALLET_CREDIT: {
    subject: "Tiền đã vào ví",
    emailHtml: (d) => `
      <h2>Ví của bạn vừa được cộng tiền</h2>
      <p>Số tiền: <strong>${d.amount} VND</strong></p>
      <p>${d.description}</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_WALLET_CREDIT ?? "",
    zaloData: (d) => ({ amount: d.amount, description: d.description }),
  },

  WITHDRAWAL_APPROVED: {
    subject: "Yêu cầu rút tiền được duyệt",
    emailHtml: (d) => `
      <h2>Yêu cầu rút tiền đã được duyệt</h2>
      <p>Số tiền: <strong>${d.amount} VND</strong> sẽ được chuyển vào tài khoản của bạn.</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_WALLET_CREDIT ?? "",
    zaloData: (d) => ({ amount: d.amount }),
  },

  WITHDRAWAL_REJECTED: {
    subject: "Yêu cầu rút tiền bị từ chối",
    emailHtml: (d) => `
      <h2>Yêu cầu rút tiền bị từ chối</h2>
      <p>Lý do: ${d.reason}</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_KYC_RESULT ?? "",
    zaloData: (d) => ({ reason: d.reason }),
  },

  KYC_APPROVED: {
    subject: "Hồ sơ KYC được duyệt",
    emailHtml: () => `
      <h2>Chúc mừng! Hồ sơ KYC của bạn đã được duyệt.</h2>
      <p>Bạn có thể bắt đầu nhận chuyến ngay bây giờ.</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_KYC_RESULT ?? "",
    zaloData: () => ({ status: "APPROVED" }),
  },

  KYC_REJECTED: {
    subject: "Hồ sơ KYC bị từ chối",
    emailHtml: (d) => `
      <h2>Hồ sơ KYC của bạn bị từ chối</h2>
      <p>Lý do: ${d.reason}</p>
      <p>Vui lòng cập nhật lại hồ sơ và gửi lại.</p>
    `,
    zaloTemplateId: process.env.ZALO_ZNS_TEMPLATE_KYC_RESULT ?? "",
    zaloData: (d) => ({ status: "REJECTED", reason: d.reason }),
  },
};

export function getTemplate(event: NotificationEvent): NotificationTemplate {
  return templates[event];
}
