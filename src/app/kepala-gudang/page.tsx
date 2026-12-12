"use client";

import React, { useEffect, useState, useCallback } from "react";
import { DesktopShell, NavItem } from "@/components/ui/DesktopShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatKg, formatDateId, formatDateTimeId } from "@/lib/format";
import { AlertTriangle, Boxes, Trash2 } from "lucide-react";

const NAV_ITEMS: NavItem[] = [
  { id: "persediaan", label: "Persediaan & Lot", icon: "boxes" },
  { id: "mutasi", label: "Riwayat Mutasi", icon: "chart" },
];

interface Barang {
  id_barang: number;
  nama_sayuran: string;
  stok_sistem_kg: number;
  stok_rusak_kg: number;
}

interface Lot {
  id_lot: number;
  kode_lot: string;
  tgl_panen: string;
  tgl_masuk: string;
  tgl_batas_layak: string;
  qty_awal_kg: number;
  qty_sisa_kg: number;
  status_lot: string;
  barang: { nama_sayuran: string };
}

interface Mutasi {
  id_mutasi: number;
  jenis_mutasi: string;
  qty_kg: number;
  keterangan: string;
  petugas: string;
  tgl_mutasi: string;
  barang: { nama_sayuran: string };
  lot?: { kode_lot: string } | null;
}

export default function KepalaGudangPage() {
  const [tab, setTab] = useState("persediaan");
  const [barang, setBarang] = useState<Barang[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);
  const [mutasi, setMutasi] = useState<Mutasi[]>([]);
  const [adjustLot, setAdjustLot] = useState<Lot | null>(null);
  const [qtyRusak, setQtyRusak] = useState("");
  const [ket, setKet] = useState("");
  const [msg, setMsg] = useState("");

  const loadData = useCallback(async () => {
    const res = await fetch("/api/inventory");
    if (res.ok) {
      const d = await res.json();
      setBarang(d.barang || []);
      setLots(d.lots || []);
      setMutasi(d.mutasi || []);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAdjustSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustLot) return;
    const res = await fetch("/api/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "adjust_lot",
        id_lot: adjustLot.id_lot,
        qty_rusak: Number(qtyRusak),
        keterangan: ket || "Sortir layu/busuk oleh Kepala Gudang",
      }),
    });
    if (res.ok) {
      setMsg(`Mutasi rusak pada lot ${adjustLot.kode_lot} berhasil dicatat.`);
      setAdjustLot(null);
      setQtyRusak("");
      setKet("");
      await loadData();
    }
  }

  return (
    <DesktopShell
      userName="Sofian Hadi (Tosen)"
      userRole="Kepala Gudang"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
            Persediaan & mutasi gudang
          </h1>
          <p className="text-sm text-[#5b6b61]">
            Pantau umur simpan sayuran (maks. 1–3 hari), rotasi lot FIFO, dan
            pengendalian barang rusak.
          </p>
        </div>

        {msg && (
          <div className="rounded-[8px] bg-[#e8f5ec] border border-[#cdebd6] px-4 py-3 text-sm text-[#14532d]">
            {msg}
          </div>
        )}

        {/* KPI Ringkas Komoditas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {barang.map((b) => (
            <div
              key={b.id_barang}
              className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-[#5b6b61] uppercase">
                  {b.nama_sayuran}
                </p>
                <p className="font-heading font-bold text-2xl text-[#1a2b20] mt-1 tabular-nums">
                  {formatKg(b.stok_sistem_kg)}
                </p>
                <p className="text-xs text-[#d32f2f] mt-1 tabular-nums">
                  Akumulasi rusak/retur: {formatKg(b.stok_rusak_kg)}
                </p>
              </div>
              <div className="h-12 w-12 rounded-[10px] bg-[#e8f5ec] text-[#1e7a3c] flex items-center justify-center">
                <Boxes className="h-6 w-6" />
              </div>
            </div>
          ))}
        </div>

        {tab === "persediaan" ? (
          <div className="bg-white border border-[#d9e2db] rounded-[12px] overflow-hidden">
            <div className="p-5 border-b border-[#d9e2db] flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-[#1a2b20]">
                Daftar Lot FIFO Aktif
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#92400e] bg-[#fef3c7] px-3 py-1.5 rounded-[8px] font-semibold">
                <AlertTriangle className="h-3.5 w-3.5" />
                Urutan keluar otomatis dari tanggal masuk tertua
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f6f8f5] text-xs font-bold text-[#5b6b61] uppercase">
                  <tr>
                    <th className="px-4 py-3">Kode Lot</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Masuk</th>
                    <th className="px-4 py-3">Batas Layak</th>
                    <th className="px-4 py-3 text-right">Sisa (kg)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e2db]">
                  {lots.map((l) => (
                    <tr key={l.id_lot} className="hover:bg-[#f6f8f5]/60">
                      <td className="px-4 py-3 font-bold text-[#1a2b20]">
                        {l.kode_lot}
                      </td>
                      <td className="px-4 py-3">{l.barang.nama_sayuran}</td>
                      <td className="px-4 py-3 text-[#5b6b61]">
                        {formatDateId(l.tgl_masuk)}
                      </td>
                      <td className="px-4 py-3 text-[#92400e] font-medium">
                        {formatDateId(l.tgl_batas_layak)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {formatKg(l.qty_sisa_kg)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={l.status_lot} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {l.qty_sisa_kg > 0 && (
                          <button
                            onClick={() => {
                              setAdjustLot(l);
                              setQtyRusak("1");
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#d32f2f] hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Catat Rusak</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {adjustLot && (
              <form
                onSubmit={handleAdjustSubmit}
                className="p-5 bg-[#fdecec]/40 border-t border-[#d9e2db] flex flex-wrap items-end gap-4"
              >
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Lot: {adjustLot.kode_lot} (Sisa{" "}
                    {formatKg(adjustLot.qty_sisa_kg)})
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max={adjustLot.qty_sisa_kg}
                    value={qtyRusak}
                    onChange={(e) => setQtyRusak(e.target.value)}
                    className="h-[40px] w-36 px-3 rounded-[8px] border border-[#d9e2db] bg-white text-sm"
                    required
                  />
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-bold mb-1">
                    Keterangan Kerusakan
                  </label>
                  <input
                    type="text"
                    value={ket}
                    onChange={(e) => setKet(e.target.value)}
                    placeholder="Daun menguning / busuk inap >2 hari"
                    className="h-[40px] w-full px-3 rounded-[8px] border border-[#d9e2db] bg-white text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="h-[40px] px-4 rounded-[8px] bg-[#d32f2f] text-white text-xs font-semibold"
                  >
                    Simpan Mutasi Rusak
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustLot(null)}
                    className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] bg-white text-xs"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="bg-white border border-[#d9e2db] rounded-[12px] overflow-hidden">
            <div className="p-5 border-b border-[#d9e2db]">
              <h2 className="font-heading font-bold text-lg text-[#1a2b20]">
                Log Mutasi Stok Terbaru
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f6f8f5] text-xs font-bold text-[#5b6b61] uppercase">
                  <tr>
                    <th className="px-4 py-3">Waktu</th>
                    <th className="px-4 py-3">Jenis</th>
                    <th className="px-4 py-3">Produk / Lot</th>
                    <th className="px-4 py-3 text-right">Berat</th>
                    <th className="px-4 py-3">Keterangan & Petugas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e2db]">
                  {mutasi.map((m) => (
                    <tr key={m.id_mutasi}>
                      <td className="px-4 py-3 text-xs text-[#5b6b61]">
                        {formatDateTimeId(m.tgl_mutasi)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-xs">
                        {m.jenis_mutasi}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {m.barang.nama_sayuran}{" "}
                        {m.lot ? `(${m.lot.kode_lot})` : ""}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {formatKg(m.qty_kg)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5b6b61]">
                        {m.keterangan} • <strong>{m.petugas}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DesktopShell>
  );
}
