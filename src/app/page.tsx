"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Leaf,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  Package,
  Truck,
  Store,
  TrendingUp,
  Warehouse,
  Sprout,
  Briefcase,
} from "lucide-react";

const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const DEMO_ACCOUNTS = [
  {
    role: "Owner",
    username: "owner",
    name: "Muhammad Royhan",
    desc: "Ringkasan bisnis, margin, piutang & keputusan strategis",
    icon: Briefcase,
  },
  {
    role: "Admin",
    username: "admin",
    name: "M. Abdul Mu'ti Andriansyah",
    desc: "Pesanan harian, pengadaan pasokan, pembayaran & piutang",
    icon: ShieldCheck,
  },
  {
    role: "Marketing",
    username: "marketing",
    name: "Ozi & Rohim",
    desc: "CRM pelanggan, katalog harga & input pesanan lapangan",
    icon: TrendingUp,
  },
  {
    role: "Kepala Gudang",
    username: "kepala_gudang",
    name: "Sofian Hadi (Tosen)",
    desc: "Persediaan lot FIFO, mutasi stok & kontrol barang rusak",
    icon: Warehouse,
  },
  {
    role: "Staf Packing / Gudang",
    username: "gudang",
    name: "M. Abdun Nadzif",
    desc: "Penerimaan & inspeksi QC, serta pengemasan FIFO",
    icon: Package,
  },
  {
    role: "Kurir",
    username: "kurir",
    name: "Maco (Armada Internal)",
    desc: "Daftar pengiriman & unggah foto bukti serah terima (POD)",
    icon: Truck,
  },
  {
    role: "Pemasok Lembang",
    username: "pemasok",
    name: "Bapak Indra (Utama)",
    desc: "Konfirmasi permintaan pasokan (PO) & jadwal kirim ke Jakarta",
    icon: Sprout,
  },
  {
    role: "Pelanggan B2B",
    username: "pelanggan",
    name: "Dapur Hijau Kemang",
    desc: "Katalog segar, limit kredit, checkout, lacak & bayar VA",
    icon: Store,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function doLogin(u: string, p: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u, password: p }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Koneksi gagal. Pastikan server berjalan.");
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    doLogin(username, password);
  }

  return (
    <div className="min-h-screen bg-[#f6f8f5] flex flex-col">
      {/* Header Banner */}
      <div className="bg-[#14532d] text-white px-6 py-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Leaf className="h-7 w-7 text-[#a3d65c]" />
            <div>
              <h1 className="font-heading font-bold text-2xl leading-none">
                RY Lettuce
              </h1>
              <p className="text-xs text-[#cdebd6] mt-1">
                Sistem Manajemen Rantai Pasok Sayuran Segar • Jakarta Timur
              </p>
            </div>
          </div>
          <div className="text-xs text-[#cdebd6]">
            Jl. Cipinang Muara Raya RT.15/RW.3 • Selada Keriting & Kyuri
          </div>
        </div>
      </div>

      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 py-10 ${
          IS_DEMO
            ? "max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            : "max-w-md flex items-center justify-center"
        }`}
      >
        {/* Form Login */}
        <section
          className={`${
            IS_DEMO ? "lg:col-span-5" : "w-full"
          } bg-white border border-[#d9e2db] rounded-[12px] p-6 sm:p-8 shadow-xs`}
        >
          <h2 className="font-heading font-bold text-2xl text-[#1a2b20]">
            Masuk ke Sistem
          </h2>
          <p className="text-sm text-[#5b6b61] mt-1">
            Fondasi yang segar. Operasi yang jelas. Silakan masuk menggunakan
            akun RY Lettuce Anda.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1a2b20] mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-[#5b6b61] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full h-[44px] pl-10 pr-3 rounded-[8px] border border-[#d9e2db] text-sm focus:outline-none focus:border-[#1e7a3c]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1a2b20] mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#5b6b61] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-[44px] pl-10 pr-3 rounded-[8px] border border-[#d9e2db] text-sm focus:outline-none focus:border-[#1e7a3c]"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="rounded-[8px] bg-[#fdecec] px-3 py-2 text-xs font-medium text-[#d32f2f]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 h-[44px] w-full rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <span>{loading ? "Memproses..." : "Masuk"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {!IS_DEMO && (
            <p className="mt-5 text-[11px] text-[#5b6b61] text-center">
              Lupa kata sandi? Hubungi Admin RY Lettuce (0895-2990-5271).
            </p>
          )}
        </section>

        {/* Quick Demo Role Switcher (Hanya tampil jika NEXT_PUBLIC_DEMO_MODE=true) */}
        {IS_DEMO && (
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div>
              <h2 className="font-heading font-bold text-xl text-[#1a2b20]">
                Akses Cepat 8 Peran Rantai Pasok (Mode Demo)
              </h2>
              <p className="text-sm text-[#5b6b61] mt-0.5">
                Klik salah satu peran untuk mencoba antarmuka sesuai desain
                Figma.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.username}
                    disabled={loading}
                    onClick={() => doLogin(acc.username, "ry123456")}
                    className="text-left bg-white border border-[#d9e2db] hover:border-[#1e7a3c] hover:bg-[#e8f5ec]/40 rounded-[12px] p-4 transition-all flex items-start gap-3 group disabled:opacity-60"
                  >
                    <div className="h-10 w-10 rounded-[8px] bg-[#e8f5ec] text-[#1e7a3c] flex items-center justify-center shrink-0 group-hover:bg-[#1e7a3c] group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading font-bold text-sm text-[#1a2b20]">
                          {acc.role}
                        </span>
                        <span className="text-[11px] font-semibold text-[#1e7a3c] bg-[#e8f5ec] px-2 py-0.5 rounded">
                          @{acc.username}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#1a2b20] mt-0.5 truncate">
                        {acc.name}
                      </p>
                      <p className="text-xs text-[#5b6b61] mt-1 line-clamp-2">
                        {acc.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
