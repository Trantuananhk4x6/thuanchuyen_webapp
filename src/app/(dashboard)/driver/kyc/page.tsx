"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

interface KycData {
  verificationStatus: string;
  rejectReason: string | null;
  vehicleType: string;
  vehiclePlate: string;
  seats: number;
  cccdNumber: string;
  address: string;
  allowCargo: boolean;
  cargoCapacityKg: number | null;
  documents: Array<{ id: string; type: string; url: string }>;
}

const STATUS_INFO: Record<string, { label: string; cls: string; msg: string }> = {
  NONE:     { label: "Chưa gửi",   cls: "badge-gray",  msg: "Chưa có hồ sơ. Điền thông tin bên dưới để gửi duyệt." },
  PENDING:  { label: "Đang duyệt", cls: "badge-amber", msg: "Hồ sơ đang được admin xem xét. Vui lòng chờ." },
  APPROVED: { label: "Đã duyệt",   cls: "badge-green", msg: "Hồ sơ hợp lệ. Bạn có thể bắt đầu nhận chuyến." },
  REJECTED: { label: "Bị từ chối", cls: "badge-red",   msg: "Hồ sơ bị từ chối. Cập nhật và gửi lại." },
};

export default function DriverKycPage() {
  const [kyc, setKyc] = useState<KycData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [docType, setDocType] = useState("CCCD_FRONT");

  const [form, setForm] = useState({
    vehicleType: "CAR",
    vehiclePlate: "",
    seats: 4,
    cccdNumber: "",
    address: "",
    allowCargo: false,
    cargoCapacityKg: "",
  });

  useEffect(() => {
    api.get<KycData>("/driver/kyc")
      .then((r) => {
        setKyc(r.data);
        setForm({
          vehicleType: r.data.vehicleType,
          vehiclePlate: r.data.vehiclePlate,
          seats: r.data.seats,
          cccdNumber: r.data.cccdNumber,
          address: r.data.address,
          allowCargo: r.data.allowCargo,
          cargoCapacityKg: String(r.data.cargoCapacityKg ?? ""),
        });
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      await api.post("/driver/kyc", {
        ...form,
        seats: Number(form.seats),
        cargoCapacityKg: form.cargoCapacityKg ? Number(form.cargoCapacityKg) : undefined,
      });
      const r = await api.get<KycData>("/driver/kyc");
      setKyc(r.data);
    } catch (e) { setError((e as Error).message); }
    finally { setSaving(false); }
  };

  const addDocument = async () => {
    if (!docUrl.trim()) return;
    try {
      await api.post("/driver/kyc/documents", { type: docType, url: docUrl.trim() });
      setDocUrl("");
      const r = await api.get<KycData>("/driver/kyc");
      setKyc(r.data);
    } catch (e) { alert((e as Error).message); }
  };

  if (loading) return <div style={{ padding: 24 }}>Đang tải...</div>;

  const status = kyc?.verificationStatus ?? "NONE";
  const info = STATUS_INFO[status] ?? STATUS_INFO.NONE;
  const canEdit = status === "NONE" || status === "REJECTED";

  return (
    <div style={{ maxWidth: 680 }}>
      <h1 className="font-semibold mb-6" style={{ fontSize: 22 }}>Hồ sơ KYC tài xế</h1>

      <div className={`alert ${status === "APPROVED" ? "alert-success" : status === "REJECTED" ? "alert-error" : "alert-info"} mb-4`}>
        <span className={`badge ${info.cls}`} style={{ marginRight: 8 }}>{info.label}</span>
        {info.msg}
        {status === "REJECTED" && kyc?.rejectReason && (
          <p className="mt-2" style={{ fontWeight: 600 }}>Lý do: {kyc.rejectReason}</p>
        )}
      </div>

      {error && <div className="alert alert-error mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="card mb-4">
        <div className="card-header">Thông tin xe & tài xế</div>
        <div className="card-body">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Loại xe</label>
              <select className="form-input" value={form.vehicleType} disabled={!canEdit}
                onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>
                <option value="CAR">Xe ô tô</option>
                <option value="VAN">Xe van</option>
                <option value="TRUCK">Xe tải</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Biển số xe</label>
              <input className="form-input" value={form.vehiclePlate} disabled={!canEdit}
                onChange={(e) => setForm({ ...form, vehiclePlate: e.target.value.toUpperCase() })}
                placeholder="51A-12345" required />
            </div>
            <div className="form-group">
              <label className="form-label">Số ghế</label>
              <input className="form-input" type="number" min={1} max={45} value={form.seats} disabled={!canEdit}
                onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Số CCCD (12 chữ số)</label>
              <input className="form-input" value={form.cccdNumber} disabled={!canEdit}
                onChange={(e) => setForm({ ...form, cccdNumber: e.target.value.replace(/\D/g, "") })}
                placeholder="012345678901" maxLength={12} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Địa chỉ thường trú</label>
            <input className="form-input" value={form.address} disabled={!canEdit}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Số nhà, đường, phường, quận, tỉnh" required />
          </div>
          <div className="flex gap-4 items-center mb-4">
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={form.allowCargo} disabled={!canEdit}
                onChange={(e) => setForm({ ...form, allowCargo: e.target.checked })} />
              Chấp nhận chở hàng hoá
            </label>
          </div>
          {form.allowCargo && (
            <div className="form-group">
              <label className="form-label">Tải trọng tối đa (kg)</label>
              <input className="form-input" type="number" min={0} value={form.cargoCapacityKg} disabled={!canEdit}
                onChange={(e) => setForm({ ...form, cargoCapacityKg: e.target.value })} placeholder="500" />
            </div>
          )}
          {canEdit && (
            <button className="btn btn-primary" disabled={saving}>
              {saving ? "Đang gửi..." : status === "REJECTED" ? "Gửi lại hồ sơ" : "Gửi hồ sơ KYC"}
            </button>
          )}
        </div>
      </form>

      <div className="card">
        <div className="card-header">Tài liệu đính kèm</div>
        <div className="card-body">
          {kyc?.documents && kyc.documents.length > 0 && (
            <div className="table-wrapper mb-4">
              <table>
                <thead><tr><th>Loại giấy tờ</th><th>URL</th></tr></thead>
                <tbody>
                  {kyc.documents.map((d) => (
                    <tr key={d.id}>
                      <td>{d.type.replace(/_/g, " ")}</td>
                      <td style={{ fontSize: 12 }}>
                        <a href={d.url} target="_blank" rel="noreferrer" style={{ color: "#2563eb" }}>Xem ảnh</a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-sm text-gray mb-3">Upload ảnh lên Supabase Storage rồi dán URL vào đây.</p>
          <div style={{ display: "grid", gridTemplateColumns: "160px 1fr auto", gap: 8 }}>
            <select className="form-input" value={docType} onChange={(e) => setDocType(e.target.value)}>
              <option value="CCCD_FRONT">CCCD mặt trước</option>
              <option value="CCCD_BACK">CCCD mặt sau</option>
              <option value="DRIVER_LICENSE">Bằng lái</option>
              <option value="VEHICLE_REGISTRATION">Đăng ký xe</option>
              <option value="SELFIE">Ảnh selfie</option>
            </select>
            <input className="form-input" value={docUrl} onChange={(e) => setDocUrl(e.target.value)}
              placeholder="https://..." />
            <button className="btn btn-primary" type="button" onClick={addDocument}>Thêm</button>
          </div>
        </div>
      </div>
    </div>
  );
}
