"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

interface PricingConfig {
  id: string;
  baseFare: number;
  commissionPct: number;
  costShareCapPct: number;
  holdDays: number;
  perKmTiers: Array<{ upToKm: number; pricePerKm: number }>;
}

export default function AdminPricingPage() {
  const [config, setConfig] = useState<PricingConfig | null>(null);
  const [form, setForm] = useState({ baseFare: 0, commissionPct: 0, costShareCapPct: 0, holdDays: 3 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get<{ pricingConfig: PricingConfig }>("/admin/pricing").then((r) => {
      const c = r.data.pricingConfig;
      if (c) {
        setConfig(c);
        setForm({
          baseFare: c.baseFare,
          commissionPct: Math.round(c.commissionPct * 100),
          costShareCapPct: Math.round(c.costShareCapPct * 100),
          holdDays: c.holdDays,
        });
      }
    }).finally(() => setLoading(false));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/admin/pricing", {
        baseFare: form.baseFare,
        commissionPct: form.commissionPct / 100,
        costShareCapPct: form.costShareCapPct / 100,
        holdDays: form.holdDays,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally { setSaving(false); }
  };

  if (loading) return <p>Đang tải...</p>;

  const field = (label: string, key: keyof typeof form, suffix = "") => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div className="flex items-center gap-2">
        <input
          className="form-input"
          type="number"
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: Number(e.target.value) }))}
          style={{ maxWidth: 180 }}
        />
        {suffix && <span className="text-gray">{suffix}</span>}
      </div>
    </div>
  );

  return (
    <div>
      <h1 className="font-semibold mb-6" style={{ fontSize: 22 }}>Cấu hình giá</h1>

      {saved && <div className="alert alert-success">Đã lưu cấu hình thành công!</div>}

      <div className="card" style={{ maxWidth: 560 }}>
        <div className="card-header">Thông số chính</div>
        <div className="card-body">
          <form onSubmit={save}>
            {field("Cước tối thiểu (baseFare)", "baseFare", "VND")}
            {field("Hoa hồng nền tảng", "commissionPct", "%")}
            {field("Trần chia phí hành khách", "costShareCapPct", "% giá niêm yết")}
            {field("Thời gian giữ tiền (holdDays)", "holdDays", "ngày")}

            <button className="btn btn-primary" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu cấu hình"}
            </button>
          </form>
        </div>
      </div>

      {config?.perKmTiers && config.perKmTiers.length > 0 && (
        <div className="card mt-4" style={{ maxWidth: 560 }}>
          <div className="card-header">Bảng giá theo km</div>
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Đến (km)</th><th>Giá/km (VND)</th></tr></thead>
              <tbody>
                {config.perKmTiers.map((t, i) => (
                  <tr key={i}><td>{t.upToKm}</td><td>{t.pricePerKm.toLocaleString()}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
