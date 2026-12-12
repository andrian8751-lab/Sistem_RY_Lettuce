"use client";

import React, { useEffect, useState, useCallback } from "react";
import { DesktopShell, NavItem } from "@/components/ui/DesktopShell";
import { formatRupiah, formatKg, getCreditStatus } from "@/lib/format";
import { PlusCircle, Users } from "lucide-react";

const NAV_ITEMS: NavItem[] = [
  { id: "pelanggan", label: "Pelanggan & Katalog", icon: "users" },
  { id: "buat", label: "Buat Pesanan", icon: "plus" },
];

interface Customer {
  id_pelanggan: number;
  nama_institusi: string;
  nama_kontak: string;
  kategori: string;
  no_telp: string;
  limit_kredit: number;
  saldo_piutang_aktif: number;
}

interface Barang {
  id_barang: number;
  nama_sayuran: string;
  harga_jual_kg: number;
  stok_sistem_kg: number;
}

export default function MarketingPage() {
  const [tab, setTab] = useState("pelanggan");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [barang, setBarang] = useState<Barang[]>([]);
  const [selCustomer, setSelCustomer] = useState("");
  const [qtys, setQtys] = useState<Record<number, string>>({});
  const [metode, setMetode] = useState("Nota Gantung");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadData = useCallback(async () => {
    const [payRes, invRes] = await Promise.all([
      fetch("/api/payments"),
      fetch("/api/inventory"),
    ]);
    if (payRes.ok) {
      const d = await payRes.json();
      setCustomers(d.pelanggan || []);
    }
    if (invRes.ok) {
      const d = await invRes.json();
      setBarang(d.barang || []);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const items = barang
      .map((b) => ({
        id_barang: b.id_barang,
        qty_order: Number(qtys[b.id_barang] || 0),
      }))
      .filter((i) => i.qty_order > 0);

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id_pelanggan: Number(selCustomer),
        items,
        metode_bayar: metode,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: d.error || "Gagal membuat pesanan." });
    } else if (d.rejected) {
      setMsg({
        type: "err",
        text: `Pesanan ${d.order.id_pesanan} DITOLAK otomatis: ${d.order.alasan_tolak}`,
      });
    } else {
      setMsg({
        type: "ok",
        text: `Pesanan ${d.order.id_pesanan} berhasil dibuat & diteruskan ke Gudang FIFO!`,
      });
      setQtys({});
      await loadData();
    }
  }

  return (
    <DesktopShell
      userName="Ozi & Rohim"
      userRole="Marketing"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      {msg && (
        <div
          className={`mb-5 rounded-[8px] px-4 py-3 text-sm font-medium ${
            msg.type === "ok"
              ? "bg-[#e8f5ec] text-[#14532d]"
              : "bg-[#fdecec] text-[#d32f2f]"
          }`}
        >
          {msg.text}
        </div>
      )}

      {tab === "pelanggan" ? (
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
              Pelanggan & katalog harian
            </h1>
            <p className="text-sm text-[#5b6b61]">
              Pantau sisa limit kredit pelanggan B2B & retail serta harga jual
              terkini untuk penawaran lapangan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {barang.map((b) => (
              <div
                key={b.id_barang}
                className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-heading font-bold text-base">
                    {b.nama_sayuran}
                  </p>
                  <p className="text-xs text-[#5b6b61]">
                    Stok gudang: {formatKg(b.stok_sistem_kg)}
                  </p>
                </div>
                <span className="font-bold text-base text-[#1e7a3c] tabular-nums">
                  {formatRupiah(b.harga_jual_kg)} / kg
                </span>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#d9e2db] rounded-[12px] overflow-hidden">
            <div className="p-4 border-b border-[#d9e2db] flex items-center gap-2">
              <Users className="h-4 w-4 text-[#1e7a3c]" />
              <h2 className="font-heading font-bold text-base">
                Daftar Pelanggan B2B & Retail
              </h2>
            </div>
            <div className="divide-y divide-[#d9e2db]">
              {customers.map((c) => {
                const info = getCreditStatus(
                  c.saldo_piutang_aktif,
                  c.limit_kredit
                );
                return (
                  <div
                    key={c.id_pelanggan}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-sm text-[#1a2b20]">
                        {c.nama_institusi}{" "}
                        <span className="text-[11px] font-semibold bg-[#e8f5ec] text-[#1e7a3c] px-2 py-0.5 rounded ml-1">
                          {c.kategori}
                        </span>
                      </p>
                      <p className="text-[#5b6b61]">
                        {c.nama_kontak} • {c.no_telp}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold" style={{ color: info.textColor }}>
                        Terpakai {info.ratio}% ({formatRupiah(c.saldo_piutang_aktif)})
                      </p>
                      <p className="text-[#5b6b61]">
                        Sisa limit:{" "}
                        {formatRupiah(
                          Math.max(0, c.limit_kredit - c.saldo_piutang_aktif)
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-xl flex flex-col gap-6">
          <div>
            <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
              Buat pesanan lapangan
            </h1>
            <p className="text-sm text-[#5b6b61]">
              Input pesanan pelanggan langsung dari lapangan. Validasi limit
              kredit berjalan otomatis.
            </p>
          </div>

          <form
            onSubmit={handleCreateOrder}
            className="bg-white border border-[#d9e2db] rounded-[12px] p-6 flex flex-col gap-4"
          >
            <div>
              <label className="block text-xs font-bold mb-1">Pelanggan</label>
              <select
                value={selCustomer}
                onChange={(e) => setSelCustomer(e.target.value)}
                className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
                required
              >
                <option value="">Pilih pelanggan</option>
                {customers.map((c) => (
                  <option key={c.id_pelanggan} value={c.id_pelanggan}>
                    {c.nama_institusi} (Sisa limit:{" "}
                    {formatRupiah(
                      Math.max(0, c.limit_kredit - c.saldo_piutang_aktif)
                    )}
                    )
                  </option>
                ))}
              </select>
            </div>

            {barang.map((b) => (
              <div key={b.id_barang}>
                <label className="block text-xs font-bold mb-1">
                  {b.nama_sayuran} ({formatRupiah(b.harga_jual_kg)}/kg • Stok{" "}
                  {formatKg(b.stok_sistem_kg)})
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={b.stok_sistem_kg}
                  value={qtys[b.id_barang] || ""}
                  onChange={(e) =>
                    setQtys((p) => ({ ...p, [b.id_barang]: e.target.value }))
                  }
                  placeholder="0.0 kg"
                  className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                />
              </div>
            ))}

            <div>
              <label className="block text-xs font-bold mb-1">
                Metode Pembayaran
              </label>
              <select
                value={metode}
                onChange={(e) => setMetode(e.target.value)}
                className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
              >
                <option value="Nota Gantung">Nota Gantung</option>
                <option value="Virtual Account">Virtual Account</option>
                <option value="COD">COD</option>
              </select>
            </div>

            <button
              type="submit"
              className="h-[44px] rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Kirim Pesanan ke Gudang</span>
            </button>
          </form>
        </div>
      )}
    </DesktopShell>
  );
}
