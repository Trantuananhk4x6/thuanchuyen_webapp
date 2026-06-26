"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/ThemeProvider";
import NotificationBell from "@/components/NotificationBell";

const NAV = [
  { href: "/customer",       icon: "🗺️", label: "Đặt chuyến" },
  { href: "/customer/trips", icon: "🚌", label: "Chuyến của tôi" },
];

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) window.location.href = "/login";
  }, [user, loading]);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner" />
      <span style={{ color: "var(--text-muted)", fontSize: 13 }}>Đang tải...</span>
    </div>
  );
  if (!user) return null;

  const initial = (user.fullName ?? user.email ?? "U").charAt(0).toUpperCase();

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* ── Top header ─────────────────────────────────────── */}
      <header className="top-header" style={{ position: "sticky" }}>
        <div className="logo" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{
            fontSize: 22,
            filter: "drop-shadow(0 0 8px rgba(99,102,241,.8))",
            animation: "floatIcon 3s ease-in-out infinite",
          }}>🚌</span>
          Thuận Đường
        </div>

        <nav>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "active" : ""}
            >
              {item.icon} {item.label}
            </Link>
          ))}
        </nav>

        <div className="top-header-right">
          <NotificationBell />
          <ThemeToggle />
          <a href="/profile" style={{
            display: "flex", alignItems: "center", gap: 7, padding: "4px 10px",
            borderRadius: 8, textDecoration: "none", background: "var(--bg-hover)",
            border: "1px solid var(--border-subtle)", transition: "all .15s",
          }}>
            <div style={{ width: 24, height: 24, borderRadius: "50%", background: "var(--grad-primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff" }}>
              {initial}
            </div>
            <span className="top-header-user" style={{ fontSize: 13 }}>{user.fullName ?? user.email}</span>
          </a>
          <button className="btn btn-outline btn-sm" onClick={logout}>Đăng xuất</button>
        </div>
      </header>

      {/* ── Main content ────────────────────────────────────── */}
      <main style={{ padding: "24px 24px 90px" }} className="page-enter">
        {children}
      </main>

      {/* ── Mobile bottom navigation ────────────────────────── */}
      <nav className="mobile-bottom-nav">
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
        <button
          onClick={logout}
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 3,
            padding: "6px 0",
            background: "none",
            border: "none",
            color: "var(--text-muted)",
            fontSize: 10,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.3px",
            cursor: "pointer",
          }}
        >
          <span className="nav-icon">🚪</span>
          Thoát
        </button>
        <div style={{
          flex: 0,
          display: "flex",
          alignItems: "center",
          padding: "0 12px",
        }}>
          <ThemeToggle />
        </div>
      </nav>

      <style>{`
        @media (max-width: 768px) {
          .mobile-bottom-nav { display: flex !important; }
          header nav { display: none; }
          .top-header-right .chip { display: none; }
          main { padding: 16px 16px 90px !important; }
        }
      `}</style>
    </div>
  );
}
