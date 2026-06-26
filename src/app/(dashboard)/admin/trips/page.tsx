"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

interface Trip {
  id: string;
  status: string;
  seatsTotal: number;
  seatsFilled: number;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  driverProfile: { vehiclePlate: string; user: { fullName: string | null; phone: string } };
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ", ACTIVE: "Đã đặt", ONGOING: "Đang chạy",
  COMPLETED: "Hoàn thành", CANCELLED: "Hủy",
};
const STATUS_BADGE: Record<string, string> = {
  PENDING: "badge-amber", ACTIVE: "badge-blue", ONGOING: "badge-blue",
  COMPLETED: "badge-green", CANCELLED: "badge-gray",
};

export default function AdminTripsPage() {
  const [items, setItems] = useState<Trip[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const load = (p = page, s = status) => {
    setLoading(true);
    const q = new URLSearchParams({ page: String(p), limit: "20", ...(s ? { status: s } : {}) });
    api.get<{ items: Trip[]; total: number }>(`/admin/trips?${q}`)
      .then((r) => { setItems(r.data.items); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleRefund = async (id: string) => {
    const amount = prompt("Số tiền hoàn (VND):");
    const reason = prompt("Lý do hoàn tiền:");
    if (!amount || !reason) return;
    try {
      await api.post(`/admin/trips/${id}/refund`, { amount: Number(amount), reason });
      alert("Đã hoàn tiền thành công");
      load();
    } catch (e) { alert((e as Error).message); }
  };

  return (
    <div>
      <h1 className="font-semibold mb-6" style={{ fontSize: 22 }}>Quản lý chuyến xe</h1>

      <div className="card mb-4">
        <div className="card-body flex gap-4">
          <select
            className="form-input"
            style={{ width: 200 }}
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); load(1, e.target.value); }}
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <span className="text-sm text-gray" style={{ lineHeight: "38px" }}>
            Tổng: {total} chuyến
          </span>
        </div>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Tài xế</th>
                <th>Biển số</th>
                <th>Ghế</th>
                <th>Trạng thái</th>
                <th>Bắt đầu</th>
                <th>Hoàn thành</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: "center", padding: 24 }}>Đang tải...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: "center", padding: 24, color: "#9ca3af" }}>Không có dữ liệu</td></tr>
              ) : items.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontFamily: "monospace", fontSize: 11 }}>{t.id.slice(-8)}</td>
                  <td>{t.driverProfile.user.fullName ?? t.driverProfile.user.phone}</td>
                  <td>{t.driverProfile.vehiclePlate}</td>
                  <td>{t.seatsFilled}/{t.seatsTotal}</td>
                  <td><span className={`badge ${STATUS_BADGE[t.status] ?? "badge-gray"}`}>{STATUS_LABELS[t.status] ?? t.status}</span></td>
                  <td style={{ fontSize: 12 }}>{t.startedAt ? new Date(t.startedAt).toLocaleString("vi-VN") : "—"}</td>
                  <td style={{ fontSize: 12 }}>{t.completedAt ? new Date(t.completedAt).toLocaleString("vi-VN") : "—"}</td>
                  <td>
                    {t.status === "COMPLETED" && (
                      <button className="btn btn-outline btn-sm" onClick={() => handleRefund(t.id)}>
                        Hoàn tiền
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total > 20 && (
          <div className="card-body flex gap-2 items-center">
            <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => { setPage(page - 1); load(page - 1); }}>← Trước</button>
            <span className="text-sm text-gray">Trang {page} / {Math.ceil(total / 20)}</span>
            <button className="btn btn-outline btn-sm" disabled={page >= Math.ceil(total / 20)} onClick={() => { setPage(page + 1); load(page + 1); }}>Sau →</button>
          </div>
        )}
      </div>
    </div>
  );
}
