"use client";
import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { api } from "@/lib/api/client";

const TripTrackingMap = dynamic(() => import("@/components/TripTrackingMap"), { ssr: false });

interface Stop { id: string; type: string; address: string; order: number; status: string; lat: number; lng: number }
interface TripDetail {
  trip: {
    id: string; status: string; currentStopIndex: number;
    driverProfile: { vehiclePlate: string; vehicleType: string; rating: number; user: { fullName: string | null; phone: string } };
  };
  myPickupOrder: number | null;
  myLegStatus: string;
  totalPassengers: number;
  stops: Stop[];
  driverProfile: { user: { fullName: string | null; phone: string }; vehiclePlate: string; vehicleType: string; rating: number };
}

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  WAITING:   { label: "Chờ đón",    color: "#fbbf24", bg: "rgba(251,191,36,.1)" },
  PICKED_UP: { label: "Đã lên xe",  color: "#34d399", bg: "rgba(52,211,153,.1)" },
  DROPPED:   { label: "Đã đến nơi", color: "#94a3b8", bg: "rgba(148,163,184,.1)" },
  COMPLETED: { label: "Hoàn thành", color: "#34d399", bg: "rgba(52,211,153,.1)" },
  ONGOING:   { label: "Đang chạy",  color: "#6366f1", bg: "rgba(99,102,241,.1)" },
  PENDING:   { label: "Chờ khởi hành", color: "#fbbf24", bg: "rgba(251,191,36,.1)" },
  ACTIVE:    { label: "Đã đặt",     color: "#22d3ee", bg: "rgba(34,211,238,.1)" },
  CANCELLED: { label: "Đã hủy",     color: "#f87171", bg: "rgba(248,113,113,.1)" },
};

export default function TripDetailPage({ params }: { params: { id: string } }) {
  const [data,    setData]    = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating,  setRating]  = useState(5);
  const [comment, setComment] = useState("");
  const [rated,   setRated]   = useState(false);
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number } | null>(null);

  const load = useCallback(() => {
    api.get<TripDetail>(`/customer/trips/${params.id}`)
      .then((r) => setData(r.data))
      .finally(() => setLoading(false));
  }, [params.id]);

  useEffect(() => { load(); }, [load]);

  // Poll driver location every 15s when trip is ONGOING
  useEffect(() => {
    if (data?.trip.status !== "ONGOING") return;
    const iv = setInterval(load, 15000);
    return () => clearInterval(iv);
  }, [data?.trip.status, load]);

  const submitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/customer/ratings", { tripId: params.id, stars: rating, comment });
    setRated(true);
  };

  if (loading) return <LoadingState />;
  if (!data) return (
    <div style={{ textAlign: "center", padding: 48, color: "var(--text-muted)" }}>
      Không tìm thấy chuyến đi
    </div>
  );

  const { trip, myPickupOrder, myLegStatus, totalPassengers, stops } = data;
  const currentStop = stops.find((s) => s.order === trip.currentStopIndex + 1 && s.status === "PENDING");
  const tripStatus  = STATUS_MAP[trip.status] ?? STATUS_MAP.PENDING;
  const myStatus    = STATUS_MAP[myLegStatus]  ?? STATUS_MAP.WAITING;

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <a href="/customer/trips" style={{ fontSize: 13, color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: 4, marginBottom: 16, textDecoration: "none" }}>
        ← Quay lại lịch sử
      </a>

      {/* Status banner */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 18px", borderRadius: 14, marginBottom: 20,
        background: tripStatus.bg, border: `1px solid ${tripStatus.color}33`,
      }}>
        <div>
          <div style={{ fontWeight: 700, color: tripStatus.color, fontSize: 16 }}>
            {trip.status === "ONGOING" ? "🚗 Chuyến đang di chuyển" : `${tripStatus.label}`}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
            ID: {trip.id.slice(-12)}
          </div>
        </div>
        {trip.status === "ONGOING" && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#34d399", animation: "pulse2 1.5s infinite", display: "inline-block" }} />
            <span style={{ fontSize: 12, color: "#34d399", fontWeight: 600 }}>LIVE</span>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
        {/* My position */}
        <div className="card">
          <div className="card-body">
            <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .5, marginBottom: 10 }}>Vị trí của bạn</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 6 }}>
              <span style={{ fontSize: 36, fontWeight: 800, color: "var(--brand-primary)" }}>
                {myPickupOrder ?? "—"}
              </span>
              <span style={{ fontSize: 14, color: "var(--text-muted)" }}>/ {totalPassengers} khách</span>
            </div>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "4px 12px", borderRadius: 999, fontSize: 12, fontWeight: 600,
              background: myStatus.bg, color: myStatus.color, border: `1px solid ${myStatus.color}33`,
            }}>
              {myStatus.label}
            </div>
          </div>
        </div>

        {/* Driver info */}
        <div className="card">
          <div className="card-body">
            <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .5, marginBottom: 10 }}>Tài xế</div>
            <div style={{ fontWeight: 700, color: "var(--text-primary)", marginBottom: 4 }}>
              {trip.driverProfile.user.fullName ?? "Tài xế"}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
              {trip.driverProfile.vehiclePlate} · {trip.driverProfile.vehicleType}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 13, color: "#fbbf24" }}>⭐ {trip.driverProfile.rating.toFixed(1)}</span>
              <a href={`tel:${trip.driverProfile.user.phone}`} style={{
                padding: "4px 12px", background: "var(--bg-overlay)", border: "1px solid var(--border-subtle)",
                borderRadius: 8, fontSize: 12, color: "var(--text-secondary)", textDecoration: "none",
                fontWeight: 500,
              }}>
                📞 Gọi
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Live map */}
      {stops.length > 0 && (
        <div className="card mb-4" style={{ overflow: "hidden" }}>
          <div className="card-header">
            🗺️ Lộ trình chuyến đi
            {trip.status === "ONGOING" && (
              <span style={{ fontSize: 11, color: "#34d399", fontWeight: 600 }}>● Cập nhật mỗi 15 giây</span>
            )}
          </div>
          <TripTrackingMap
            stops={stops}
            currentStopIndex={trip.currentStopIndex}
            driverPos={driverPos}
            style={{ height: 340 }}
          />
        </div>
      )}

      {/* Current stop highlight */}
      {currentStop && (
        <div style={{
          padding: "14px 18px", borderRadius: 14, marginBottom: 20,
          background: "rgba(99,102,241,.08)", border: "1px solid rgba(99,102,241,.25)",
        }}>
          <div style={{ fontSize: 11, color: "var(--brand-primary)", fontWeight: 700, textTransform: "uppercase", letterSpacing: .5, marginBottom: 6 }}>
            Điểm dừng tiếp theo (#{currentStop.order})
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 20 }}>{currentStop.type === "PICKUP" ? "🟢" : "🔴"}</span>
            <div>
              <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{currentStop.address}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {currentStop.type === "PICKUP" ? "Điểm đón" : "Điểm trả"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stops timeline */}
      <div className="card mb-4">
        <div className="card-header">Lộ trình các điểm dừng</div>
        <div style={{ padding: "8px 0" }}>
          {stops.map((s, i) => {
            const isCurrent = s.order === trip.currentStopIndex + 1;
            const isDone    = s.status === "DONE";
            const isSkipped = s.status === "SKIPPED";
            return (
              <div key={s.id} style={{
                display: "flex", gap: 14, padding: "12px 20px",
                background: isCurrent ? "rgba(99,102,241,.08)" : "transparent",
                borderBottom: i < stops.length - 1 ? "1px solid var(--border-subtle)" : "none",
              }}>
                {/* Timeline connector */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 20, flexShrink: 0 }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
                    background: isDone ? "#34d399" : isSkipped ? "#475569" : isCurrent ? "#6366f1" : "var(--bg-elevated)",
                    border: `2px solid ${isDone ? "#34d399" : isSkipped ? "#475569" : isCurrent ? "#6366f1" : "var(--border-medium)"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 10, color: "#fff", fontWeight: 700,
                    boxShadow: isCurrent ? "0 0 12px rgba(99,102,241,.5)" : "none",
                  }}>
                    {isDone ? "✓" : isSkipped ? "×" : s.order}
                  </div>
                  {i < stops.length - 1 && (
                    <div style={{ width: 2, flex: 1, minHeight: 16, background: isDone ? "#34d399" : "var(--border-subtle)", margin: "4px 0" }} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                    <span style={{ fontSize: 11, fontWeight: 700,
                      color: s.type === "PICKUP" ? "#22d3ee" : "#f472b6" }}>
                      {s.type === "PICKUP" ? "ĐÓN" : "TRẢ"}
                    </span>
                    {isCurrent && <span style={{ fontSize: 10, background: "rgba(99,102,241,.2)", color: "#a5b4fc", padding: "1px 6px", borderRadius: 4, fontWeight: 600 }}>HIỆN TẠI</span>}
                  </div>
                  <div style={{ fontSize: 13, color: isDone || isSkipped ? "var(--text-muted)" : "var(--text-primary)", textDecoration: isSkipped ? "line-through" : "none" }}>
                    {s.address}
                  </div>
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", flexShrink: 0, alignSelf: "center" }}>
                  {isDone ? "✅ Xong" : isSkipped ? "⏭️ Bỏ qua" : isCurrent ? "⏳ Chờ" : ""}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rating form */}
      {trip.status === "COMPLETED" && !rated && (
        <div className="card mb-4">
          <div className="card-header">⭐ Đánh giá tài xế</div>
          <div className="card-body">
            <form onSubmit={submitRating}>
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 16 }}>
                {[1,2,3,4,5].map((n) => (
                  <button key={n} type="button" onClick={() => setRating(n)}
                    style={{ fontSize: 32, background: "none", border: "none", cursor: "pointer",
                      filter: n <= rating ? "none" : "grayscale(1) opacity(.3)",
                      transform: n <= rating ? "scale(1.1)" : "scale(1)", transition: "all .15s" }}>
                    ⭐
                  </button>
                ))}
              </div>
              <div className="form-group">
                <label className="form-label">Nhận xét (tuỳ chọn)</label>
                <textarea className="form-input" placeholder="Tài xế rất nhiệt tình và lái xe an toàn..."
                  value={comment} onChange={(e) => setComment(e.target.value)} rows={3}
                  style={{ resize: "vertical" }} />
              </div>
              <button type="submit" className="btn btn-primary">Gửi đánh giá</button>
            </form>
          </div>
        </div>
      )}
      {rated && <div className="alert alert-success">🎉 Cảm ơn bạn đã đánh giá! Phản hồi của bạn giúp cải thiện chất lượng dịch vụ.</div>}

      <style>{`
        @keyframes pulse2 { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.4)} }
      `}</style>
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ maxWidth: 720, margin: "60px auto", textAlign: "center", color: "var(--text-muted)" }}>
      <div style={{ width: 40, height: 40, border: "4px solid rgba(99,102,241,.2)", borderTopColor: "#6366f1", borderRadius: "50%", animation: "spin .8s linear infinite", margin: "0 auto 16px" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      Đang tải thông tin chuyến...
    </div>
  );
}
