"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/ThemeProvider";

const NAV = [
  { href: "/admin",             icon: "📊", label: "Tổng quan" },
  { href: "/admin/drivers",     icon: "🚗", label: "Tài xế & KYC" },
  { href: "/admin/trips",       icon: "🗺️", label: "Chuyến xe" },
  { href: "/admin/withdrawals", icon: "💰", label: "Rút tiền" },
  { href: "/admin/reports",     icon: "🚨", label: "Báo cáo" },
  { href: "/admin/pricing",     icon: "🏷️", label: "Bảng giá" },
  { href: "/admin/users",       icon: "👥", label: "Người dùng" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && (!user || user.role !== "ADMIN")) {
      window.location.href = "/login";
    }
  }, [user, loading]);

  useEffect(() => { setOpen(false); }, [pathname]);

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner" />
      <span style={{ color: "var(--text-muted)", fontSize: 13 }}>Đang tải...</span>
    </div>
  );
  if (!user) return null;

  /* Avatar initial */
  const initial = (user.fullName ?? user.email ?? "A").charAt(0).toUpperCase();

  const SidebarContent = () => (
    <aside className={`sidebar${open ? " open" : ""}`}>
      {/* Logo */}
      <div className="logo">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="logo-icon">🚌</span>
          <span className="logo-text">Thuận Đường</span>
        </div>
        {/* Close btn (mobile) */}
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

      {/* Role chip */}
      <div style={{ padding: "10px 16px" }}>
        <div className="chip chip-primary" style={{ fontSize: 11 }}>
          <span className="chip-dot" />
          Admin Dashboard
        </div>
      </div>

      {/* Navigation */}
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

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">{initial}</div>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
            {user.fullName ?? user.email ?? "Admin"}
          </span>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <ThemeToggle />
          <button
            className="btn btn-outline btn-sm"
            onClick={logout}
            style={{ flex: 1 }}
          >
            Đăng xuất
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="sidebar-layout">
      {/* Mobile overlay */}
      <div
        className={`sidebar-overlay${open ? " open" : ""}`}
        onClick={() => setOpen(false)}
      />

      <SidebarContent />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", marginLeft: "var(--sidebar-width)" }}>
        {/* Mobile header */}
        <div className="mobile-header">
          <button className="hamburger" onClick={() => setOpen(true)} aria-label="Mở menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
          <span className="mobile-logo">🚌 Admin</span>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <ThemeToggle />
            <button className="btn btn-ghost btn-sm" onClick={logout}>
              Thoát
            </button>
          </div>
        </div>

        <main className="main-content page-enter" style={{ marginLeft: 0 }}>
          {children}
        </main>
      </div>
    </div>
  );
}
