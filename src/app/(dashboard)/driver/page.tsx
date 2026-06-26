"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

interface KycStatus {
  verificationStatus: string;
  rejectReason: string | null;
}

interface WalletData {
  withdrawableBalance: number;
  pendingBalance: number;
}

interface ActiveTrip {
  id: string;
  status: string;
  currentStopIndex: number;
  stops: Array<{ id: string; type: string; address: string; status: string; order: number }>;
  passengers: Array<{ id: string; customerId: string; legStatus: string; pickupOrder: number }>;
}

export default function DriverHome() {
  const [kyc, setKyc] = useState<KycStatus | null>(null);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(null);
  const [online, setOnline] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get<KycStatus>("/driver/kyc").then((r) => setKyc(r.data)).catch(() => null),
      api.get<WalletData>("/driver/wallet").then((r) => setWallet(r.data)).catch(() => null),
      api.get<{ trip: ActiveTrip | null }>("/driver/trips/active").then((r) => setActiveTrip(r.data.trip)).catch(() => null),
    ]);
  }, []);

  const toggleOnline = async () => {
    setToggling(true);
    try {
      const res = await api.post<{ isOnline: boolean }>("/driver/availability", { online: !online });
      setOnline(res.data.isOnline);
    } finally { setToggling(false); }
  };

  const startTrip = async (tripId: string) => {
    await api.post(`/driver/trips/${tripId}/start`, {});
    window.location.reload();
  };

  const completeStop = async (tripId: string, stopId: string) => {
    await api.post(`/driver/trips/${tripId}/stops/${stopId}/complete`, {});
    window.location.reload();
  };

  const completeTrip = async (tripId: string) => {
    await api.post(`/driver/trips/${tripId}/complete`, {});
    window.location.reload();
  };

  const kycBanner = () => {
    if (!kyc) return <div className="alert alert-info">Chưa có hồ sơ KYC. <a href="/driver/kyc">Gửi ngay →</a></div>;
    if (kyc.verificationStatus === "PENDING") return <div className="alert alert-info">Hồ sơ KYC đang chờ duyệt.</div>;
    if (kyc.verificationStatus === "REJECTED") return <div className="alert alert-error">KYC bị từ chối: {kyc.rejectReason}. <a href="/driver/kyc">Gửi lại →</a></div>;
    return null;
  };

  const currentStop = activeTrip?.stops.find((s) => s.order === activeTrip.currentStopIndex + 1 && s.status === "PENDING");
  const allDone = activeTrip && activeTrip.stops.every((s) => s.status !== "PENDING");

  return (
    <div>
      <h1 className="font-semibold mb-6" style={{ fontSize: 22 }}>Bảng điều khiển tài xế</h1>

      {kycBanner()}

      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <div className="stat-card">
          <div className="stat-label">Số dư rút được</div>
          <div className="stat-value green">{(wallet?.withdrawableBalance ?? 0).toLocaleString()}đ</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Đang giữ</div>
          <div className="stat-value amber">{(wallet?.pendingBalance ?? 0).toLocaleString()}đ</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Trạng thái</div>
          <div style={{ marginTop: 8 }}>
            <button
              className={`btn ${online ? "btn-danger" : "btn-success"}`}
              onClick={toggleOnline}
              disabled={toggling || kyc?.verificationStatus !== "APPROVED"}
            >
              {online ? "Đang online — Tắt" : "Offline — Bật nhận chuyến"}
            </button>
          </div>
        </div>
      </div>

      {activeTrip && (
        <div className="card mb-4">
          <div className="card-header flex items-center justify-between">
            <span>Chuyến đang chạy</span>
            <span className="badge badge-blue">{activeTrip.status}</span>
          </div>
          <div className="card-body">
            <p className="mb-4 text-sm text-gray">
              Mốc hiện tại: {activeTrip.currentStopIndex + 1} / {activeTrip.stops.length} |
              Hành khách: {activeTrip.passengers.length}
            </p>

            {activeTrip.status === "ACTIVE" && (
              <button className="btn btn-primary mb-4" onClick={() => startTrip(activeTrip.id)}>
                Bắt đầu chuyến
              </button>
            )}

            {currentStop && (
              <div className="alert alert-info mb-4">
                <strong>{currentStop.type === "PICKUP" ? "🟢 Đón khách" : "🔴 Trả khách"}:</strong>{" "}
                {currentStop.address}
                <div className="flex gap-2 mt-3">
                  <button className="btn btn-primary btn-sm" onClick={() => completeStop(activeTrip.id, currentStop.id)}>
                    Hoàn tất mốc #{currentStop.order}
                  </button>
                </div>
              </div>
            )}

            {allDone && activeTrip.status === "ONGOING" && (
              <button className="btn btn-success" onClick={() => completeTrip(activeTrip.id)}>
                Hoàn thành chuyến
              </button>
            )}

            <div className="table-wrapper mt-4">
              <table>
                <thead><tr><th>#</th><th>Loại</th><th>Địa chỉ</th><th>TT</th></tr></thead>
                <tbody>
                  {activeTrip.stops.map((s) => (
                    <tr key={s.id}>
                      <td>{s.order}</td>
                      <td>
                        {s.type === "PICKUP"
                          ? <span className="badge badge-green">Đón</span>
                          : <span className="badge badge-red">Trả</span>}
                      </td>
                      <td>{s.address}</td>
                      <td>
                        {s.status === "DONE" ? <span className="badge badge-gray">Xong</span>
                          : s.status === "SKIPPED" ? <span className="badge badge-amber">Bỏ qua</span>
                          : <span className="badge badge-blue">Chờ</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {!activeTrip && (
        <div className="card">
          <div className="card-body" style={{ textAlign: "center", color: "#9ca3af", padding: 40 }}>
            <p style={{ fontSize: 18, marginBottom: 12 }}>Không có chuyến đang chạy</p>
            <a href="/driver/matches" className="btn btn-primary">Xem chuyến chờ nhận</a>
          </div>
        </div>
      )}
    </div>
  );
}
