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
}

const STATUS_BADGE: Record<string, string> = {
  PENDING: "badge-amber", ACTIVE: "badge-blue", ONGOING: "badge-blue",
  COMPLETED: "badge-green", CANCELLED: "badge-gray",
};
const STATUS_LABEL: Record<string, string> = {
  PENDING: "Chờ", ACTIVE: "Đã đặt", ONGOING: "Đang chạy",
  COMPLETED: "Hoàn thành", CANCELLED: "Hủy",
};

export default function DriverTripsPage() {
  const [items, setItems] = useState<Trip[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const load = (p = page, s = status) => {
    setLoading(true);
    const q = new URLSearchParams({ page: String(p), limit: "20", ...(s ? { status: s } : {}) });
    api.get<{ items: Trip[]; total: number; totalPages: number }>(`/driver/trips?${q}`)
      .then((r) => { setItems(r.data.items); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <h1 className="font-semibold mb-6" style={{ fontSize: 22 }}>Lịch sử chuyến</h1>

      <div className="card mb-4">
        <div className="card-body flex gap-2" style={{ flexWrap: "wrap" }}>
          {["", "ACTIVE", "ONGOING", "COMPLETED", "CANCELLED"].map((s) => (
            <button
              key={s}
              className={`btn btn-sm ${status === s ? "btn-primary" : "btn-outline"}`}
              onClick={() => { setStatus(s); setPage(1); load(1, s); }}
            >
              {s === "" ? "Tất cả" : STATUS_LABEL[s] ?? s}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>ID</th><th>Ghế</th><th>Trạng thái</th><th>Bắt đầu</th><th>Hoàn thành</th><th>Ngày tạo</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: "center", padding: 24 }}>Đang tải...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: "center", padding: 24, color: "#9ca3af" }}>Không có chuyến nào</td></tr>
              ) : items.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontFamily: "monospace", fontSize: 11 }}>{t.id.slice(-8)}</td>
                  <td>{t.seatsFilled}/{t.seatsTotal}</td>
                  <td><span className={`badge ${STATUS_BADGE[t.status] ?? "badge-gray"}`}>{STATUS_LABEL[t.status] ?? t.status}</span></td>
                  <td style={{ fontSize: 12 }}>{t.startedAt ? new Date(t.startedAt).toLocaleString("vi-VN") : "—"}</td>
                  <td style={{ fontSize: 12 }}>{t.completedAt ? new Date(t.completedAt).toLocaleString("vi-VN") : "—"}</td>
                  <td style={{ fontSize: 12 }}>{new Date(t.createdAt).toLocaleDateString("vi-VN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="card-body flex gap-2 items-center">
            <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => { setPage(page - 1); load(page - 1); }}>← Trước</button>
            <span className="text-sm text-gray">Trang {page} / {totalPages}</span>
            <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => { setPage(page + 1); load(page + 1); }}>Sau →</button>
          </div>
        )}
      </div>
    </div>
  );
}
