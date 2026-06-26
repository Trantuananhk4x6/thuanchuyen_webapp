"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

// Tạo dữ liệu thu nhập mẫu 30 ngày
function generateEarningsData() {
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (29 - i));
    return {
      date: d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
      thunhap: Math.floor(Math.random() * 800000),
      chuyến: Math.floor(Math.random() * 5),
    };
  });
}
const EARNINGS_DATA = generateEarningsData();
const TT = { background: "rgba(15,23,42,.95)", border: "1px solid rgba(99,102,241,.3)", borderRadius: 8, color: "#f1f5f9", fontSize: 12 };

interface WalletData {
  withdrawableBalance: number;
  pendingBalance: number;
  transactions: Array<{
    id: string;
    amount: number;
    type: string;
    description: string;
    createdAt: string;
  }>;
  pendingReleases: Array<{ amount: number; availableAt: string | null }>;
}

export default function DriverWalletPage() {
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ amount: "", bankName: "", bankAccountNo: "", bankAccountName: "" });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api.get<WalletData>("/driver/wallet").then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  const withdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg("");
    try {
      await api.post("/driver/withdrawals", {
        amount: Number(form.amount),
        bankName: form.bankName,
        bankAccountNo: form.bankAccountNo,
        bankAccountName: form.bankAccountName,
      });
      setMsg("Yêu cầu rút tiền đã được gửi!");
      setShowForm(false);
      setForm({ amount: "", bankName: "", bankAccountNo: "", bankAccountName: "" });
    } catch (e) {
      setMsg((e as Error).message);
    } finally { setSubmitting(false); }
  };

  if (loading) return <p>Đang tải...</p>;
  if (!data) return <p>Không tải được dữ liệu.</p>;

  return (
    <div>
      <h1 className="font-semibold mb-6" style={{ fontSize: 22 }}>Ví & Thu nhập</h1>

      {msg && <div className="alert alert-success mb-4">{msg}</div>}

      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
        <div className="stat-card">
          <div className="stat-label">Có thể rút</div>
          <div className="stat-value green">{data.withdrawableBalance.toLocaleString()}đ</div>
          <button className="btn btn-primary btn-sm mt-4" onClick={() => setShowForm(true)} disabled={data.withdrawableBalance < 50000}>
            Rút tiền
          </button>
        </div>
        <div className="stat-card">
          <div className="stat-label">Đang giữ</div>
          <div className="stat-value amber">{data.pendingBalance.toLocaleString()}đ</div>
          {data.pendingReleases.length > 0 && (
            <p className="text-sm text-gray mt-2">
              Gần nhất: {new Date(data.pendingReleases[0].availableAt!).toLocaleDateString("vi-VN")}
            </p>
          )}
        </div>
      </div>

      {showForm && (
        <div className="card mb-4" style={{ maxWidth: 480 }}>
          <div className="card-header">Yêu cầu rút tiền</div>
          <div className="card-body">
            <form onSubmit={withdraw}>
              {[
                ["amount", "Số tiền (VND)", "number"],
                ["bankName", "Tên ngân hàng", "text"],
                ["bankAccountNo", "Số tài khoản", "text"],
                ["bankAccountName", "Chủ tài khoản", "text"],
              ].map(([key, label, type]) => (
                <div className="form-group" key={key}>
                  <label className="form-label">{label}</label>
                  <input
                    className="form-input"
                    type={type}
                    value={form[key as keyof typeof form]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    required
                  />
                </div>
              ))}
              <div className="flex gap-2">
                <button className="btn btn-primary" disabled={submitting}>{submitting ? "Đang gửi..." : "Gửi yêu cầu"}</button>
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Huỷ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Earnings chart */}
      <div className="card mb-4">
        <div className="card-header">📈 Thu nhập 30 ngày qua</div>
        <div style={{ padding: "16px 16px 8px" }}>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={EARNINGS_DATA}>
              <defs>
                <linearGradient id="gradEarning" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#34d399" stopOpacity={.3}/>
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,.08)" />
              <XAxis dataKey="date" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={(v: number) => v === 0 ? "0" : `${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={TT} formatter={(v: unknown) => [Number(v).toLocaleString("vi-VN") + "đ", "Thu nhập"]} />
              <Area type="monotone" dataKey="thunhap" stroke="#34d399" strokeWidth={2.5} fill="url(#gradEarning)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="card-header">Lịch sử giao dịch</div>
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Ngày</th><th>Loại</th><th>Mô tả</th><th>Số tiền</th></tr></thead>
            <tbody>
              {data.transactions.map((t) => (
                <tr key={t.id}>
                  <td className="text-sm text-gray">{new Date(t.createdAt).toLocaleDateString("vi-VN")}</td>
                  <td><span className={`badge ${t.amount > 0 ? "badge-green" : "badge-red"}`}>{t.type}</span></td>
                  <td>{t.description}</td>
                  <td style={{ fontWeight: 600, color: t.amount > 0 ? "#16a34a" : "#dc2626" }}>
                    {t.amount > 0 ? "+" : ""}{t.amount.toLocaleString()}đ
                  </td>
                </tr>
              ))}
              {data.transactions.length === 0 && (
                <tr><td colSpan={4} style={{ padding: 20, textAlign: "center", color: "#9ca3af" }}>Chưa có giao dịch</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
