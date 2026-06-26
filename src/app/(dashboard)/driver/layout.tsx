"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/ThemeProvider";
import NotificationBell from "@/components/NotificationBell";

const NAV = [
  { href: "/driver",         icon: "🏠", label: "Trang chủ" },
  { href: "/driver/matches", icon: "📋", label: "Chuyến chờ" },
  { href: "/driver/trips",   icon: "🗺️", label: "Lịch sử" },
  { href: "/driver/wallet",  icon: "💰", label: "Ví & Thu nhập" },
  { href: "/driver/kyc",     icon: "📄", label: "Hồ sơ KYC" },
  { href: "/driver/routes",  icon: "📍", label: "Lộ trình" },
];

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) window.location.href = "/login";
  }, [user, loading]);

  useEffect(() => { setOpen(false); }, [pathname]);

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner" />
      <span style={{ color: "var(--text-muted)", fontSize: 13 }}>Đang tải...</span>
    </div>
  );
  if (!user) return null;

  const initial = (user.fullName ?? user.email ?? "T").charAt(0).toUpperCase();

  return (
    <div className="sidebar-layout">
      <div
        className={`sidebar-overlay${open ? " open" : ""}`}
        onClick={() => setOpen(false)}
      />

      {/* ── Sidebar ───────────────────────────────────────────── */}
      <aside className={`sidebar${open ? " open" : ""}`}>
        <div className="logo">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="logo-icon">🚗</span>
            <span className="logo-text">Tài xế</span>
          </div>
          <button
            className="hamburger"
            onClick={() => setOpen(false)}
            style={{ display: open ? "flex" : "none" }}
            aria-label="Đóng menu"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div style={{ padding: "10px 16px" }}>
          <div className="chip chip-primary" style={{ fontSize: 11 }}>
            <span className="chip-dot" />
            Driver Dashboard
          </div>
        </div>

        <nav>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "active" : ""}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <a href="/profile" style={{ textDecoration: "none" }}>
            <div className="sidebar-user" style={{ cursor: "pointer", borderRadius: 8, padding: "6px 8px", transition: "background .15s" }}
              onMouseEnter={(e) => e.currentTarget.style.background = "rgba(99,102,241,.1)"}
              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
            >
              <div className="sidebar-avatar">{initial}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>
                  {user.fullName ?? user.email ?? "Tài xế"}
                </div>
                <div style={{ fontSize: 10, color: "#475569" }}>Xem hồ sơ →</div>
              </div>
            </div>
          </a>
          <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 8 }}>
            <NotificationBell />
            <ThemeToggle />
            <button className="btn btn-outline btn-sm" onClick={logout} style={{ flex: 1 }}>
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main content ──────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", marginLeft: "var(--sidebar-width)" }}>
        <div className="mobile-header">
          <button className="hamburger" onClick={() => setOpen(true)} aria-label="Mở menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
          <span className="mobile-logo">🚗 Tài xế</span>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <ThemeToggle />
            <button className="btn btn-ghost btn-sm" onClick={logout}>Thoát</button>
          </div>
        </div>

        <main className="main-content page-enter" style={{ marginLeft: 0 }}>
          {children}
        </main>
      </div>
    </div>
  );
}
