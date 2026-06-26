"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import Link from "next/link";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line,
} from "recharts";

function generateChartData() {
  const days = 14;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1 - i));
    return {
      date: d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
      chuyến: Math.floor(20 + Math.random() * 80),
      doanhthu: Math.floor(500000 + Math.random() * 2000000),
      nguoidung: Math.floor(2 + Math.random() * 15),
    };
  });
}
const CHART_DATA = generateChartData();
const TT = { background: "rgba(15,23,42,.95)", border: "1px solid rgba(99,102,241,.3)", borderRadius: 8, color: "#f1f5f9", fontSize: 12 };

interface DashboardMetrics {
  totalUsers: number;
  totalDrivers: number;
  pendingKyc: number;
  totalTrips: number;
  activeTrips: number;
  pendingWithdrawals: number;
  openReports: number;
}

const STATS_CONFIG = [
  {
    key: "totalUsers",
    label: "Người dùng",
    icon: "👥",
    colorClass: "blue",
  },
  {
    key: "totalDrivers",
    label: "Tài xế",
    icon: "🚗",
    colorClass: "cyan",
  },
  {
    key: "pendingKyc",
    label: "KYC chờ duyệt",
    icon: "📋",
    colorClass: "amber",
  },
  {
    key: "totalTrips",
    label: "Tổng chuyến",
    icon: "🗺️",
    colorClass: "green",
  },
  {
    key: "activeTrips",
    label: "Đang chạy",
    icon: "⚡",
    colorClass: "green",
  },
  {
    key: "pendingWithdrawals",
    label: "Rút tiền chờ",
    icon: "💰",
    colorClass: "amber",
  },
  {
    key: "openReports",
    label: "Báo cáo mở",
    icon: "🚨",
    colorClass: "red",
  },
];

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<DashboardMetrics>("/admin/dashboard")
      .then((r) => setMetrics(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 16 }}>
      <div className="spinner" />
      <span style={{ color: "var(--text-muted)", fontSize: 13 }}>Đang tải dữ liệu...</span>
    </div>
  );

  if (!metrics) return (
    <div className="empty-state">
      <span className="empty-state-icon">⚠️</span>
      <p>Không tải được dữ liệu dashboard.</p>
      <button className="btn btn-outline btn-sm" onClick={() => window.location.reload()}>
        Thử lại
      </button>
    </div>
  );

  return (
    <div className="page-enter">
      {/* ── Page header ──────────────────────────────────────── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <h1 className="page-title" style={{ margin: 0 }}>
            <span className="page-title-icon">📊</span>
            Tổng quan hệ thống
          </h1>
          <div className="chip chip-primary">
            <span className="chip-dot" />
            Dữ liệu thời gian thực
          </div>
        </div>
        <div className="neon-line" style={{ marginTop: 16 }} />
      </div>

      {/* ── Stats grid ───────────────────────────────────────── */}
      <div className="stats-grid">
        {STATS_CONFIG.map((cfg, idx) => {
          const value = metrics[cfg.key as keyof DashboardMetrics];
          return (
            <div
              key={cfg.key}
              className="stat-card"
              style={{ animationDelay: `${idx * 0.06}s` }}
            >
              <span className="stat-icon">{cfg.icon}</span>
              <div className="stat-label">{cfg.label}</div>
              <div className={`stat-value ${cfg.colorClass}`}>
                {value.toLocaleString("vi-VN")}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Quick actions ─────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16, marginBottom: 24 }}>
        <QuickLinks metrics={metrics} />
        <SystemStatus metrics={metrics} />
      </div>

      {/* ── Charts ───────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">📈 Chuyến xe — 14 ngày qua</div>
          <div style={{ padding: "16px 16px 8px" }}>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={CHART_DATA}>
                <defs>
                  <linearGradient id="gradTrip" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,.08)" />
                <XAxis dataKey="date" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TT} formatter={(v: unknown) => [v + " chuyến", "Số chuyến"]} />
                <Area type="monotone" dataKey="chuyến" stroke="#6366f1" strokeWidth={2.5} fill="url(#gradTrip)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-header">👥 Người dùng mới</div>
          <div style={{ padding: "16px 16px 8px" }}>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={CHART_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,.08)" />
                <XAxis dataKey="date" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TT} formatter={(v: unknown) => [v + " người", "Mới"]} />
                <Line type="monotone" dataKey="nguoidung" stroke="#22d3ee" strokeWidth={2.5} dot={{ fill: "#22d3ee", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">💰 Doanh thu ước tính — 14 ngày qua</div>
        <div style={{ padding: "16px 16px 8px" }}>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={CHART_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,.08)" />
              <XAxis dataKey="date" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={(v: number) => `${(v/1000000).toFixed(1)}tr`} />
              <Tooltip contentStyle={TT} formatter={(v: unknown) => [Number(v).toLocaleString("vi-VN") + "đ", "Doanh thu"]} />
              <Bar dataKey="doanhthu" fill="#34d399" radius={[4,4,0,0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function QuickLinks({ metrics }: { metrics: DashboardMetrics }) {
  const links = [
    {
      href: "/admin/drivers?status=PENDING",
      label: "Duyệt KYC đang chờ",
      count: metrics.pendingKyc,
      icon: "📋",
      color: "var(--warning)",
    },
    {
      href: "/admin/withdrawals?status=PENDING",
      label: "Duyệt rút tiền",
      count: metrics.pendingWithdrawals,
      icon: "💰",
      color: "var(--brand-primary)",
    },
    {
      href: "/admin/reports?status=OPEN",
      label: "Xử lý báo cáo",
      count: metrics.openReports,
      icon: "🚨",
      color: "var(--danger)",
    },
    {
      href: "/admin/pricing",
      label: "Cấu hình bảng giá",
      count: null,
      icon: "🏷️",
      color: "var(--success)",
    },
  ];

  return (
    <div className="card">
      <div className="card-header">
        ⚡ Thao tác nhanh
      </div>
      <div className="card-body" style={{ padding: "12px 20px" }}>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "13px 0",
              borderBottom: "1px solid var(--border-subtle)",
              color: "var(--text-primary)",
              textDecoration: "none",
              transition: "all .2s",
              fontSize: 14,
              fontWeight: 500,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = l.color;
              (e.currentTarget as HTMLElement).style.paddingLeft = "8px";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = "var(--text-primary)";
              (e.currentTarget as HTMLElement).style.paddingLeft = "0";
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 16 }}>{l.icon}</span>
              {l.label}
            </span>
            {l.count !== null && l.count > 0 && (
              <span className="badge badge-amber" style={{ fontSize: 10 }}>
                {l.count}
              </span>
            )}
            {l.count === null && (
              <span style={{ color: "var(--text-muted)", fontSize: 12 }}>→</span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}

function SystemStatus({ metrics }: { metrics: DashboardMetrics }) {
  const items = [
    { label: "Chuyến đang hoạt động", value: metrics.activeTrips, icon: "🟢", ok: true },
    { label: "Yêu cầu tồn đọng", value: metrics.pendingKyc + metrics.pendingWithdrawals, icon: metrics.pendingKyc + metrics.pendingWithdrawals > 5 ? "🟡" : "🟢", ok: metrics.pendingKyc + metrics.pendingWithdrawals <= 5 },
    { label: "Báo cáo chưa xử lý", value: metrics.openReports, icon: metrics.openReports > 0 ? "🔴" : "🟢", ok: metrics.openReports === 0 },
  ];

  return (
    <div className="card">
      <div className="card-header">
        🛡️ Trạng thái hệ thống
      </div>
      <div className="card-body" style={{ padding: "12px 20px" }}>
        {items.map((item, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "13px 0",
              borderBottom: i < items.length - 1 ? "1px solid var(--border-subtle)" : "none",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "var(--text-secondary)" }}>
              <span style={{ fontSize: 14 }}>{item.icon}</span>
              {item.label}
            </div>
            <div style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
              fontSize: 18,
              color: item.ok ? "var(--success)" : item.value > 5 ? "var(--warning)" : "var(--danger)",
            }}>
              {item.value}
            </div>
          </div>
        ))}

        <div style={{
          marginTop: 12,
          padding: "10px 14px",
          borderRadius: "var(--radius)",
          background: "var(--success-bg)",
          border: "1px solid var(--success-border)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 12,
          color: "var(--success)",
        }}>
          <span>✅</span>
          Hệ thống hoạt động bình thường
        </div>
      </div>
    </div>
  );
}
