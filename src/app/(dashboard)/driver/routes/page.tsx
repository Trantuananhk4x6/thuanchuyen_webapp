"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

interface Route {
  id: string;
  originAddress: string;
  destAddress: string;
  departureTime: string;
  availableSeats: number;
  maxDetourKm: number;
  status: string;
  allowCargo: boolean;
}

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: "badge-green", PAUSED: "badge-amber", COMPLETED: "badge-gray",
};

export default function DriverRoutesPage() {
  const [items, setItems] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    originAddress: "", originLat: "", originLng: "",
    destAddress: "", destLat: "", destLng: "",
    departureTime: "",
    availableSeats: 3,
    maxDetourKm: 10,
    allowCargo: false,
    cargoCapacityKg: "",
  });

  const load = () => {
    setLoading(true);
    api.get<{ items: Route[] }>("/driver/routes")
      .then((r) => setItems(r.data.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      await api.post("/driver/routes", {
        origin: { lat: Number(form.originLat), lng: Number(form.originLng), address: form.originAddress },
        dest:   { lat: Number(form.destLat),   lng: Number(form.destLng),   address: form.destAddress },
        departureTime: new Date(form.departureTime).toISOString(),
        availableSeats: Number(form.availableSeats),
        maxDetourKm: Number(form.maxDetourKm),
        allowCargo: form.allowCargo,
        cargoCapacityKg: form.cargoCapacityKg ? Number(form.cargoCapacityKg) : undefined,
      });
      setShowForm(false);
      load();
    } catch (e) { setError((e as Error).message); }
    finally { setSaving(false); }
  };

  const toggle = async (r: Route) => {
    try {
      await api.patch(`/driver/routes/${r.id}`, {
        status: r.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
      });
      load();
    } catch (e) { alert((e as Error).message); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-semibold" style={{ fontSize: 22 }}>Lộ trình của tôi</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Huỷ" : "+ Tạo lộ trình"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-4">
          <div className="card-header">Tạo lộ trình mới</div>
          <div className="card-body">
            {error && <div className="alert alert-error mb-4">{error}</div>}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Điểm xuất phát (địa chỉ)</label>
                <input className="form-input" value={form.originAddress} required
                  onChange={(e) => setForm({ ...form, originAddress: e.target.value })}
                  placeholder="VD: Bến xe Miền Đông, TP.HCM" />
              </div>
              <div className="form-group">
                <label className="form-label">Điểm đến (địa chỉ)</label>
                <input className="form-input" value={form.destAddress} required
                  onChange={(e) => setForm({ ...form, destAddress: e.target.value })}
                  placeholder="VD: Bến xe Trung tâm Đà Lạt" />
              </div>
              <div className="form-group">
                <label className="form-label">Tọa độ xuất phát (lat, lng)</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input className="form-input" type="number" step="any" value={form.originLat} required
                    onChange={(e) => setForm({ ...form, originLat: e.target.value })} placeholder="10.8231" />
                  <input className="form-input" type="number" step="any" value={form.originLng} required
                    onChange={(e) => setForm({ ...form, originLng: e.target.value })} placeholder="106.6297" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Tọa độ điểm đến (lat, lng)</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input className="form-input" type="number" step="any" value={form.destLat} required
                    onChange={(e) => setForm({ ...form, destLat: e.target.value })} placeholder="11.9404" />
                  <input className="form-input" type="number" step="any" value={form.destLng} required
                    onChange={(e) => setForm({ ...form, destLng: e.target.value })} placeholder="108.4583" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Giờ khởi hành</label>
                <input className="form-input" type="datetime-local" value={form.departureTime} required
                  onChange={(e) => setForm({ ...form, departureTime: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Số ghế trống</label>
                <input className="form-input" type="number" min={1} max={45} value={form.availableSeats}
                  onChange={(e) => setForm({ ...form, availableSeats: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Detour tối đa (km)</label>
                <input className="form-input" type="number" min={0} max={50} value={form.maxDetourKm}
                  onChange={(e) => setForm({ ...form, maxDetourKm: Number(e.target.value) })} />
              </div>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer" }}>
              <input type="checkbox" checked={form.allowCargo}
                onChange={(e) => setForm({ ...form, allowCargo: e.target.checked })} />
              Chấp nhận hàng hoá
            </label>
            {form.allowCargo && (
              <div className="form-group">
                <label className="form-label">Tải trọng tối đa (kg)</label>
                <input className="form-input" type="number" value={form.cargoCapacityKg}
                  onChange={(e) => setForm({ ...form, cargoCapacityKg: e.target.value })} placeholder="200" />
              </div>
            )}
            <button className="btn btn-primary" disabled={saving}>
              {saving ? "Đang tạo..." : "Tạo lộ trình"}
            </button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>Xuất phát</th><th>Điểm đến</th><th>Giờ đi</th><th>Ghế</th><th>Detour</th><th>Trạng thái</th><th></th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: "center", padding: 24 }}>Đang tải...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: "center", padding: 24, color: "#9ca3af" }}>Chưa có lộ trình nào</td></tr>
              ) : items.map((r) => (
                <tr key={r.id}>
                  <td style={{ maxWidth: 180 }}>{r.originAddress}</td>
                  <td style={{ maxWidth: 180 }}>{r.destAddress}</td>
                  <td style={{ fontSize: 12, whiteSpace: "nowrap" }}>{new Date(r.departureTime).toLocaleString("vi-VN")}</td>
                  <td>{r.availableSeats}</td>
                  <td>{r.maxDetourKm} km</td>
                  <td><span className={`badge ${STATUS_BADGE[r.status] ?? "badge-gray"}`}>{r.status}</span></td>
                  <td>
                    {r.status !== "COMPLETED" && (
                      <button className="btn btn-outline btn-sm" onClick={() => toggle(r)}>
                        {r.status === "ACTIVE" ? "Tạm dừng" : "Kích hoạt"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
