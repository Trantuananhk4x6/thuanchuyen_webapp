"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import PlaceAutocomplete, { type PlaceResult } from "@/components/PlaceAutocomplete";
import { api } from "@/lib/api/client";

const RouteMap = dynamic(() => import("@/components/RouteMap"), { ssr: false });

interface QuoteResult { distanceKm: number; durationMin: number; quotedPrice: number }
interface DriverCard {
  driverId: string; driverProfileId: string; name: string; plate: string;
  vehicleType: string; seatsAvailable: number; rating: number;
  detourKm: number; quotedPrice: number; departureTime: string;
}
interface GeoPoint { lat: number; lng: number }

type Step = "idle" | "results" | "booked";

export default function CustomerBookingPage() {
  const [pickup,  setPickup]  = useState<PlaceResult | null>(null);
  const [dropoff, setDropoff] = useState<PlaceResult | null>(null);
  const [pickupInput,  setPickupInput]  = useState("");
  const [dropoffInput, setDropoffInput] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [seats, setSeats] = useState(1);

  const [step,    setStep]    = useState<Step>("idle");
  const [quote,   setQuote]   = useState<QuoteResult | null>(null);
  const [drivers, setDrivers] = useState<DriverCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [bookedId, setBookedId] = useState("");

  const [locating,   setLocating]   = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const quoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onPickupSelect  = useCallback((r: PlaceResult) => { setPickup(r);  setPickupInput(r.address); }, []);
  const onDropoffSelect = useCallback((r: PlaceResult) => { setDropoff(r); setDropoffInput(r.address); }, []);

  // Auto-quote ngay khi chọn đủ 2 điểm (giá từ cấu hình admin)
  useEffect(() => {
    if (!pickup || !dropoff) { setQuote(null); return; }
    if (quoteTimer.current) clearTimeout(quoteTimer.current);
    quoteTimer.current = setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const r = await api.post<QuoteResult>("/customer/quote", {
          pickup:  { lat: pickup.lat,  lng: pickup.lng  },
          dropoff: { lat: dropoff.lat, lng: dropoff.lng },
          departureTime: departureTime || new Date().toISOString(),
          seats,
        });
        setQuote(r.data);
      } catch { setQuote(null); }
      finally { setQuoteLoading(false); }
    }, 400);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup, dropoff, seats]);

  // Dùng Nominatim để reverse geocode — hoàn toàn miễn phí
  const useMyLocation = () => {
    if (!navigator.geolocation) { setError("Trình duyệt không hỗ trợ định vị GPS."); return; }
    setLocating(true); setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude: lat, longitude: lng } }) => {
        fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=vi`, {
          headers: { "Accept-Language": "vi" },
        })
          .then((r) => r.json())
          .then((data) => {
            const address = data.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
            setPickup({ address, lat, lng });
            setPickupInput(address);
          })
          .catch(() => {
            const address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
            setPickup({ address, lat, lng });
            setPickupInput(address);
          })
          .finally(() => setLocating(false));
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === 1 ? "❌ Bạn chưa cho phép truy cập vị trí." :
          err.code === 2 ? "📡 Không xác định được vị trí." :
          "⏱️ Hết thời gian định vị, thử lại."
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  const canSearch = pickup && dropoff && departureTime;

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSearch) return;
    setLoading(true); setError("");
    try {
      const pu: GeoPoint = { lat: pickup.lat, lng: pickup.lng };
      const dr: GeoPoint = { lat: dropoff.lat, lng: dropoff.lng };
      const [q, feed] = await Promise.all([
        api.post<QuoteResult>("/customer/quote", {
          pickup: pu, dropoff: dr, departureTime, seats,
        }),
        api.get<{ items: DriverCard[] }>(
          `/customer/feed/drivers?pickupLat=${pu.lat}&pickupLng=${pu.lng}&dropoffLat=${dr.lat}&dropoffLng=${dr.lng}&departureTime=${encodeURIComponent(departureTime)}&seats=${seats}`
        ),
      ]);
      setQuote(q.data);
      setDrivers(feed.data.items);
      setStep("results");
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  const book = async (mode: "DIRECT_BOOK" | "OPEN_WAIT", driver?: DriverCard) => {
    if (!pickup || !dropoff) return;
    setLoading(true); setError("");
    try {
      const res = await api.post<{ request: { id: string } }>("/customer/trip-requests", {
        pickup:  { lat: pickup.lat,  lng: pickup.lng  },
        pickupAddress: pickup.address,
        dropoff: { lat: dropoff.lat, lng: dropoff.lng },
        dropoffAddress: dropoff.address,
        departureTime, seats,
        bookingMode: mode,
        ...(driver ? { targetDriverId: driver.driverId } : {}),
      });
      setBookedId(res.data.request.id);
      setStep("booked");
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  const reset = () => {
    setStep("idle"); setPickup(null); setDropoff(null);
    setPickupInput(""); setDropoffInput("");
    setQuote(null); setDrivers([]); setError("");
  };

  /* ── Booking success ───────────────────────────────────────────────────── */
  if (step === "booked") return (
    <div style={{ maxWidth: 560, margin: "60px auto", padding: "0 16px" }}>
      <div style={{
        background: "var(--bg-surface)", border: "1px solid var(--success-border)",
        borderRadius: 20, padding: 40, textAlign: "center",
        boxShadow: "0 0 40px var(--success-bg)",
      }}>
        <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)", marginBottom: 8 }}>
          Đặt chuyến thành công!
        </h2>
        <p style={{ color: "var(--text-secondary)", marginBottom: 6 }}>Mã yêu cầu:</p>
        <div style={{
          background: "var(--bg-overlay)", borderRadius: 8, padding: "8px 16px",
          fontFamily: "monospace", color: "var(--brand-primary)", fontWeight: 600,
          fontSize: 13, marginBottom: 16, wordBreak: "break-all",
        }}>{bookedId}</div>
        <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 28 }}>
          Bạn sẽ nhận thông báo qua Email khi tài xế xác nhận.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <a href="/customer/trips" style={{
            padding: "10px 22px", background: "var(--grad-primary)",
            borderRadius: 10, color: "#fff", fontWeight: 600, textDecoration: "none",
            boxShadow: "var(--glow-sm)",
          }}>Theo dõi chuyến</a>
          <button onClick={reset} style={{
            padding: "10px 22px", background: "var(--bg-overlay)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 10, color: "var(--text-secondary)", cursor: "pointer",
          }}>Đặt chuyến khác</button>
        </div>
      </div>
    </div>
  );

  /* ── Main layout ───────────────────────────────────────────────────────── */
  return (
    <div style={{
      display: "flex",
      height: "calc(100vh - var(--header-h, 64px))",
      overflow: "hidden",
      margin: "-24px",
    }}>
      {/* ── Left panel ─────────────────────────────────────────────── */}
      <div style={{
        width: 420, flexShrink: 0,
        background: "var(--bg-surface, #0f172a)",
        borderRight: "1px solid var(--border-subtle)",
        display: "flex", flexDirection: "column",
        overflow: "hidden",
      }}>
        {/* Header */}
        <div style={{
          padding: "20px 20px 16px",
          borderBottom: "1px solid var(--border-subtle)",
          background: "var(--bg-elevated, #1e293b)",
        }}>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)", marginBottom: 2 }}>
            🚌 Đặt chuyến xe
          </h1>
          <p style={{ fontSize: 12, color: "var(--text-muted)" }}>Liên tỉnh · Ghép khách · Giá tốt</p>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
          {error && (
            <div style={{
              padding: "10px 14px", borderRadius: 8, marginBottom: 12,
              background: "var(--danger-bg)", border: "1px solid var(--danger-border)",
              color: "var(--danger)", fontSize: 13,
            }}>⚠️ {error}</div>
          )}

          {/* Route inputs */}
          <form onSubmit={search}>
            <div style={{
              background: "var(--bg-overlay)", borderRadius: 16,
              padding: 16, marginBottom: 12,
            }}>
              {/* Pickup */}
              <div style={{ marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--brand-secondary)", textTransform: "uppercase", letterSpacing: .5 }}>
                    Điểm đón
                  </div>
                  <button
                    type="button"
                    onClick={useMyLocation}
                    disabled={locating}
                    title="Lấy vị trí hiện tại"
                    style={{
                      display: "flex", alignItems: "center", gap: 5,
                      padding: "3px 10px", borderRadius: 99,
                      cursor: locating ? "wait" : "pointer",
                      background: locating ? "var(--bg-elevated)" : "var(--info-bg)",
                      border: "1px solid var(--info-border)",
                      color: "var(--info)",
                      fontSize: 11, fontWeight: 600,
                      transition: "all .2s",
                      opacity: locating ? 0.7 : 1,
                    }}
                  >
                    {locating ? (
                      <>
                        <span style={{ width: 10, height: 10, border: "1.5px solid rgba(34,211,238,.3)", borderTopColor: "#22d3ee", borderRadius: "50%", display: "inline-block", animation: "spin .7s linear infinite" }} />
                        Đang định vị...
                      </>
                    ) : (
                      <>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
                        </svg>
                        Vị trí của tôi
                      </>
                    )}
                  </button>
                </div>
                <PlaceAutocomplete
                  placeholder="Nhập địa chỉ đón..."
                  value={pickupInput}
                  onChange={setPickupInput}
                  onSelect={onPickupSelect}
                  autoFocus
                  icon={
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="5" fill="#22d3ee"/>
                      <circle cx="12" cy="12" r="9" stroke="#22d3ee" strokeWidth="1.5" strokeOpacity=".4"/>
                    </svg>
                  }
                />
              </div>

              {/* Connector */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0 8px 12px" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                  <div style={{ width: 2, height: 4, background: "var(--border-medium)", borderRadius: 2 }} />
                  <div style={{ width: 2, height: 4, background: "var(--border-medium)", borderRadius: 2 }} />
                  <div style={{ width: 2, height: 4, background: "var(--border-medium)", borderRadius: 2 }} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const p = pickup; const pi = pickupInput;
                    setPickup(dropoff); setPickupInput(dropoffInput);
                    setDropoff(p); setDropoffInput(pi);
                  }}
                  title="Đổi chiều"
                  style={{
                    background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)",
                    borderRadius: 8, width: 28, height: 28, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "var(--text-muted)", fontSize: 14, transition: "all .2s",
                  }}
                >⇅</button>
              </div>

              {/* Dropoff */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#f472b6", marginBottom: 6, textTransform: "uppercase", letterSpacing: .5 }}>
                  Điểm trả
                </div>
                <PlaceAutocomplete
                  placeholder="Nhập địa chỉ trả..."
                  value={dropoffInput}
                  onChange={setDropoffInput}
                  onSelect={onDropoffSelect}
                  icon={
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#f472b6"/>
                      <circle cx="12" cy="9" r="2.5" fill="#fff"/>
                    </svg>
                  }
                />
              </div>
            </div>

            {/* Options */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: .5 }}>
                  Giờ khởi hành
                </label>
                <input
                  type="datetime-local"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  required
                  style={{
                    width: "100%", padding: "11px 12px",
                    background: "var(--bg-overlay)", border: "1px solid var(--border-subtle)",
                    borderRadius: 10, color: "var(--text-primary)", fontSize: 13, outline: "none",
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: .5 }}>
                  Số ghế
                </label>
                <div style={{ display: "flex", gap: 4 }}>
                  {[1,2,3,4].map((n) => (
                    <button
                      key={n} type="button"
                      onClick={() => setSeats(n)}
                      style={{
                        flex: 1, padding: "10px 0", borderRadius: 8, cursor: "pointer",
                        border: `1px solid ${seats === n ? "var(--brand-primary)" : "var(--border-subtle)"}`,
                        background: seats === n ? "var(--bg-active)" : "var(--bg-overlay)",
                        color: seats === n ? "var(--brand-primary)" : "var(--text-muted)",
                        fontWeight: seats === n ? 700 : 400, fontSize: 14,
                        boxShadow: seats === n ? "var(--glow-sm)" : "none",
                        transition: "all .15s",
                      }}
                    >{n}</button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!canSearch || loading}
              style={{
                width: "100%", padding: "13px",
                background: canSearch ? "var(--grad-primary)" : "var(--bg-overlay)",
                border: "none", borderRadius: 12, cursor: canSearch ? "pointer" : "not-allowed",
                color: canSearch ? "#fff" : "var(--text-muted)",
                fontWeight: 600, fontSize: 15,
                boxShadow: canSearch ? "var(--glow-primary)" : "none",
                transition: "all .2s",
              }}
            >
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                  <span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin .7s linear infinite" }} />
                  Đang tìm tài xế...
                </span>
              ) : "🔍 Tìm tài xế phù hợp"}
            </button>
          </form>

          {/* Auto quote — hiện ngay khi chọn đủ 2 điểm */}
          {(quoteLoading || quote) && pickup && dropoff && (
            <div style={{
              marginTop: 12, borderRadius: 14,
              background: quote
                ? "linear-gradient(135deg,rgba(99,102,241,.12),rgba(34,211,238,.06))"
                : "var(--bg-overlay)",
              border: `1px solid ${quote ? "rgba(99,102,241,.3)" : "var(--border-subtle)"}`,
              overflow: "hidden",
            }}>
              {quoteLoading ? (
                <div style={{ padding: "16px", display: "flex", alignItems: "center", gap: 10, color: "var(--text-muted)", fontSize: 13 }}>
                  <span style={{ width: 14, height: 14, border: "2px solid rgba(99,102,241,.3)", borderTopColor: "#6366f1", borderRadius: "50%", display: "inline-block", animation: "spin .6s linear infinite", flexShrink: 0 }} />
                  Đang tính giá...
                </div>
              ) : quote && (
                <>
                  {/* Price highlight */}
                  <div style={{ padding: "14px 16px 10px", borderBottom: "1px solid rgba(99,102,241,.1)" }}>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4, textTransform: "uppercase", letterSpacing: .5 }}>Giá ước tính (theo cấu hình admin)</div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                      <span style={{ fontSize: 28, fontWeight: 800, color: "var(--brand-emerald, #34d399)", letterSpacing: -1 }}>
                        {quote.quotedPrice.toLocaleString("vi-VN")}đ
                      </span>
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>/ {seats} ghế</span>
                    </div>
                  </div>
                  {/* Stats row */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "10px 16px" }}>
                    <StatChip icon="📏" label="Khoảng cách" value={`${quote.distanceKm.toFixed(1)} km`} />
                    <StatChip icon="⏱️" label="Thời gian" value={`~${quote.durationMin} phút`} />
                    <StatChip icon="💺" label="Mỗi ghế" value={`${Math.round(quote.quotedPrice / seats).toLocaleString("vi-VN")}đ`} />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Drivers */}
          {step === "results" && (
            <div style={{ marginTop: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>
                  {drivers.length > 0 ? `${drivers.length} tài xế phù hợp` : "Chưa có tài xế"}
                </span>
                <button
                  onClick={() => book("OPEN_WAIT")}
                  disabled={loading}
                  style={{
                    padding: "6px 14px", borderRadius: 8, cursor: "pointer",
                    background: "var(--info-bg)", border: "1px solid var(--info-border)",
                    color: "var(--info)", fontSize: 12, fontWeight: 600,
                  }}
                >
                  Chờ ghép tự động
                </button>
              </div>

              {drivers.length === 0 ? (
                <div style={{
                  textAlign: "center", padding: "32px 20px",
                  background: "var(--bg-overlay)", borderRadius: 14,
                  border: "1px dashed var(--border-subtle)",
                }}>
                  <div style={{ fontSize: 32, marginBottom: 10 }}>🔍</div>
                  <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 16 }}>
                    Chưa có tài xế nào trên tuyến này.
                  </p>
                  <button
                    onClick={() => book("OPEN_WAIT")}
                    disabled={loading}
                    style={{
                      padding: "10px 20px", background: "var(--grad-primary)",
                      border: "none", borderRadius: 10, color: "#fff",
                      fontWeight: 600, cursor: "pointer",
                      boxShadow: "var(--glow-sm)",
                    }}
                  >
                    Đặt chuyến chờ ghép
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {drivers.map((d) => (
                    <DriverCard key={d.driverProfileId} driver={d} onBook={() => book("DIRECT_BOOK", d)} loading={loading} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Map ─────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, position: "relative" }}>
        <RouteMap
          pickup={pickup ? { lat: pickup.lat, lng: pickup.lng } : null}
          dropoff={dropoff ? { lat: dropoff.lat, lng: dropoff.lng } : null}
          style={{ width: "100%", height: "100%" }}
        />

        {/* Map overlay hint */}
        {!pickup && !dropoff && (
          <div style={{
            position: "absolute", top: 20, left: "50%", transform: "translateX(-50%)",
            background: "rgba(15,23,42,.85)", backdropFilter: "blur(12px)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 999, padding: "8px 18px",
            color: "var(--text-secondary)", fontSize: 13,
            pointerEvents: "none", whiteSpace: "nowrap",
          }}>
            🗺️ Nhập địa chỉ để hiển thị tuyến đường
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          .booking-map { display: none; }
        }
      `}</style>
    </div>
  );
}

/* ── Driver card component ─────────────────────────────────────────────────── */
function DriverCard({ driver: d, onBook, loading }: {
  driver: DriverCard; onBook: () => void; loading: boolean;
}) {
  const stars = Math.round(d.rating);
  return (
    <div style={{
      background: "var(--bg-overlay)", border: "1px solid var(--border-subtle)",
      borderRadius: 14, padding: "14px 14px 12px",
      transition: "border-color .2s, box-shadow .2s",
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "var(--brand-primary)";
        e.currentTarget.style.boxShadow = "var(--glow-sm)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "var(--border-subtle)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
        {/* Avatar */}
        <div style={{
          width: 42, height: 42, borderRadius: 12, flexShrink: 0,
          background: "var(--grad-primary)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 700, fontSize: 18, color: "#fff",
          boxShadow: "var(--glow-sm)",
        }}>
          {d.name.charAt(0)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: 2, fontSize: 14 }}>
            {d.name}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={{
              background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)",
              borderRadius: 6, padding: "2px 8px", fontSize: 11, color: "var(--text-muted)",
            }}>{d.vehicleType}</span>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{d.plate}</span>
          </div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: "var(--brand-emerald, #34d399)" }}>
            {d.quotedPrice.toLocaleString("vi-VN")}đ
          </div>
          <div style={{ fontSize: 11, color: "var(--text-muted)" }}>ước tính</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
        <Chip icon="⭐">{"★".repeat(stars)}{"☆".repeat(5 - stars)} {d.rating.toFixed(1)}</Chip>
        <Chip icon="🪑">{d.seatsAvailable} ghế trống</Chip>
        <Chip icon="🕐">{new Date(d.departureTime).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</Chip>
        {d.detourKm > 0 && <Chip icon="🔀">+{d.detourKm.toFixed(1)} km vòng</Chip>}
      </div>

      <button
        onClick={onBook}
        disabled={loading}
        style={{
          width: "100%", padding: "9px",
          background: "var(--grad-primary)",
          border: "none", borderRadius: 9, cursor: "pointer",
          color: "#fff", fontWeight: 600, fontSize: 14,
          boxShadow: "var(--glow-sm)", transition: "opacity .2s",
          opacity: loading ? .6 : 1,
        }}
      >
        Đặt ngay
      </button>
    </div>
  );
}

function Chip({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 4,
      background: "var(--bg-elevated)", borderRadius: 6,
      padding: "3px 8px", fontSize: 11, color: "var(--text-secondary)",
    }}>
      <span>{icon}</span>{children}
    </div>
  );
}

function StatChip({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 16, marginBottom: 2 }}>{icon}</div>
      <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>{value}</div>
    </div>
  );
}
