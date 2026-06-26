"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

interface Match {
  id: string;
  detourKm: number;
  fareShare: number;
  driverNet: number;
  expiresAt: string;
  request: {
    pickupAddress: string;
    dropoffAddress: string;
    departureTime: string;
    seats: number;
    distanceKm: number;
  };
}

export default function DriverMatchesPage() {
  const [items, setItems] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    api.get<{ items: Match[] }>("/driver/matches")
      .then((r) => setItems(r.data.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const accept = async (id: string) => {
    setActionId(id);
    setError("");
    try {
      await api.post(`/driver/matches/${id}/accept`, {});
      window.location.href = "/driver";
    } catch (e) {
      setError((e as Error).message);
      setActionId(null);
    }
  };

  const reject = async (id: string) => {
    setActionId(id);
    try { await api.post(`/driver/matches/${id}/reject`, {}); load(); }
    finally { setActionId(null); }
  };

  return (
    <div>
      <h1 className="font-semibold mb-6" style={{ fontSize: 22 }}>Chuyến chờ nhận ({items.length})</h1>

      {error && <div className="alert alert-error mb-4">{error}</div>}

      {loading ? <p>Đang tải...</p> : items.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: "center", color: "#9ca3af", padding: 40 }}>
            Không có chuyến nào đang chờ
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {items.map((m) => (
            <div className="card" key={m.id}>
              <div className="card-body">
                <div className="flex items-center justify-between mb-3">
                  <span className="badge badge-blue">{m.request.seats} ghế</span>
                  <span className="text-sm text-gray">
                    Hết hạn: {new Date(m.expiresAt).toLocaleTimeString("vi-VN")}
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                  <div>
                    <p className="text-sm text-gray">Điểm đón</p>
                    <p className="font-semibold">{m.request.pickupAddress}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray">Điểm trả</p>
                    <p className="font-semibold">{m.request.dropoffAddress}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray">Giờ đón</p>
                    <p>{new Date(m.request.departureTime).toLocaleString("vi-VN")}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray">Khoảng cách</p>
                    <p>{m.request.distanceKm.toFixed(1)} km (+{m.detourKm.toFixed(1)} km vòng)</p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray">Bạn nhận được</p>
                    <p style={{ fontSize: 20, fontWeight: 700, color: "#16a34a" }}>
                      {m.driverNet.toLocaleString()}đ
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="btn btn-success"
                      disabled={actionId === m.id}
                      onClick={() => accept(m.id)}
                    >
                      Nhận chuyến
                    </button>
                    <button
                      className="btn btn-outline"
                      disabled={actionId === m.id}
                      onClick={() => reject(m.id)}
                    >
                      Từ chối
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
