"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Leaf,
  LogOut,
  Menu,
  X,
  ShoppingBag,
  Package,
  Truck,
  Wallet,
  Users,
  BarChart3,
  ClipboardCheck,
  Boxes,
  PlusCircle,
  KeyRound,
} from "lucide-react";

export type NavIconName =
  | "bag"
  | "package"
  | "truck"
  | "wallet"
  | "users"
  | "chart"
  | "check"
  | "boxes"
  | "plus";

export interface NavItem {
  id: string;
  label: string;
  icon: NavIconName;
}

function renderIcon(name: NavIconName) {
  const cls = "h-5 w-5 shrink-0";
  switch (name) {
    case "bag":
      return <ShoppingBag className={cls} />;
    case "package":
      return <Package className={cls} />;
    case "truck":
      return <Truck className={cls} />;
    case "wallet":
      return <Wallet className={cls} />;
    case "users":
      return <Users className={cls} />;
    case "chart":
      return <BarChart3 className={cls} />;
    case "check":
      return <ClipboardCheck className={cls} />;
    case "boxes":
      return <Boxes className={cls} />;
    case "plus":
      return <PlusCircle className={cls} />;
  }
}

interface DesktopShellProps {
  userName: string;
  userRole: string;
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: React.ReactNode;
}

export function DesktopShell({
  userName,
  userRole,
  navItems,
  activeTab,
  onTabChange,
  children,
}: DesktopShellProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sessionInfo, setSessionInfo] = useState<{
    nama: string;
    role: string;
  } | null>(null);
  const [pwModal, setPwModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          setSessionInfo({ nama: d.user.nama, role: d.user.role });
        }
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleChangePw(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oldPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPwMsg({ type: "err", text: data.error || "Gagal mengubah sandi." });
    } else {
      setPwMsg({ type: "ok", text: "Kata sandi berhasil diperbarui!" });
      setOldPassword("");
      setNewPassword("");
    }
  }

  const displayName = sessionInfo?.nama || userName;
  const displayRole = sessionInfo?.role || userRole;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f6f8f5] text-[#1a2b20]">
      {/* Mobile top bar */}
      <div className="lg:hidden flex items-center justify-between bg-[#14532d] px-4 py-3 text-white print:hidden">
        <div className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-[#a3d65c]" />
          <span className="font-heading font-bold text-lg">RY Lettuce</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg hover:bg-white/10"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? "flex" : "hidden"
        } lg:flex flex-col justify-between w-full lg:w-[224px] shrink-0 bg-[#14532d] text-white p-6 lg:min-h-screen print:hidden`}
      >
        <div className="flex flex-col gap-8">
          <div className="hidden lg:flex items-center gap-2">
            <Leaf className="h-[22px] w-[22px] text-[#a3d65c]" />
            <span className="font-heading font-bold text-[20px]">RY Lettuce</span>
          </div>

          <div className="flex flex-col gap-1 text-xs">
            <p className="text-[#cdebd6] font-semibold tracking-wide uppercase">
              RANTAI PASOK SEGAR
            </p>
            <p className="text-white/90">Jakarta • {displayRole}</p>
          </div>

          <nav className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center gap-3 h-[44px] px-3 rounded-[8px] text-sm transition-colors text-left w-full ${
                    active
                      ? "bg-[#1e7a3c] text-white font-semibold"
                      : "text-white/85 hover:bg-white/10"
                  }`}
                >
                  {renderIcon(item.icon)}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 pt-4 border-t border-white/15 flex flex-col gap-2">
          <div className="text-xs mb-1">
            <p className="text-[#cdebd6] truncate">{displayRole}</p>
            <p className="font-semibold text-white truncate">{displayName}</p>
          </div>
          <button
            onClick={() => {
              setPwModal(true);
              setPwMsg(null);
            }}
            className="flex items-center gap-2 text-xs text-[#cdebd6] hover:text-white py-2 px-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <KeyRound className="h-4 w-4" />
            <span>Ganti Kata Sandi</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs text-[#cdebd6] hover:text-white py-2 px-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>

      {/* Modal Ganti Kata Sandi */}
      {pwModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-[12px] border border-[#d9e2db] w-full max-w-sm p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[#1a2b20]">
                Ganti Kata Sandi
              </h3>
              <button
                onClick={() => setPwModal(false)}
                className="text-[#5b6b61] hover:text-[#1a2b20]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleChangePw} className="flex flex-col gap-3">
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Kata sandi lama"
                className="h-[42px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                required
              />
              <input
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Kata sandi baru (min. 6 karakter)"
                className="h-[42px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                required
              />
              {pwMsg && (
                <p
                  className={`text-xs font-medium ${
                    pwMsg.type === "ok" ? "text-[#1e7a3c]" : "text-[#d32f2f]"
                  }`}
                >
                  {pwMsg.text}
                </p>
              )}
              <button
                type="submit"
                className="h-[42px] rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white text-sm font-semibold"
              >
                Simpan Kata Sandi
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
