"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

interface Trip {
  id: string;
  status: string;
  createdAt: string;
  driverProfile: {
    vehiclePlate: string;
    vehicleType: string;
    user: { fullName: string | null; phone: string };
  };
}

const statusMap: Record<string, { label: string; cls: string }> = {
  PENDING:   { label: "Chờ xác nhận", cls: "badge-amber" },
  ACTIVE:    { label: "Đã xác nhận",  cls: "badge-blue" },
  ONGOING:   { label: "Đang chạy",    cls: "badge-blue" },
  COMPLETED: { label: "Hoàn thành",   cls: "badge-green" },
  CANCELLED: { label: "Đã huỷ",       cls: "badge-gray" },
};

export default function CustomerTripsPage() {
  const [items, setItems] = useState<Trip[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    setLoading(true);
    const q = status ? `?status=${status}` : "";
    api.get<{ items: Trip[]; total: number }>(`/customer/trips${q}`)
      .then((r) => { setItems(r.data.items); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-semibold" style={{ fontSize: 22 }}>Chuyến của tôi ({total})</h1>
        <select className="form-input" style={{ width: "auto" }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả</option>
          {Object.entries(statusMap).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {loading ? <p>Đang tải...</p> : items.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: "center", padding: 40, color: "#9ca3af" }}>
            Chưa có chuyến nào. <a href="/customer" className="font-semibold">Đặt ngay →</a>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {items.map((t) => {
            const s = statusMap[t.status] ?? { label: t.status, cls: "badge-gray" };
            return (
              <a key={t.id} href={`/customer/trips/${t.id}`} style={{ textDecoration: "none" }}>
                <div className="card" style={{ cursor: "pointer" }}>
                  <div className="card-body" style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ flex: 1 }}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{t.driverProfile.user.fullName ?? "Tài xế"}</span>
                        <span className="badge badge-gray">{t.driverProfile.vehiclePlate}</span>
                      </div>
                      <p className="text-sm text-gray">
                        {new Date(t.createdAt).toLocaleString("vi-VN")}
                      </p>
                    </div>
                    <span className={`badge ${s.cls}`}>{s.label}</span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
