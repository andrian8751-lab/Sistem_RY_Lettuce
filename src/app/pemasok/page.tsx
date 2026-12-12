"use client";

import React, { useEffect, useState, useCallback } from "react";
import { DesktopShell, NavItem } from "@/components/ui/DesktopShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatKg, formatDateId, formatRupiah } from "@/lib/format";
import { Truck, Check, X } from "lucide-react";

const NAV_ITEMS: NavItem[] = [
  { id: "po", label: "Permintaan Pasokan", icon: "package" },
];

interface PO {
  id_po: string;
  qty_pesan_kg: number;
  harga_beli_kg: number;
  tgl_pesan: string;
  tgl_estimasi_tiba: string;
  status_po: string;
  catatan?: string | null;
  barang: { nama_sayuran: string };
}

export default function PemasokPage() {
  const [tab, setTab] = useState("po");
  const [poList, setPoList] = useState<PO[]>([]);
  const [msg, setMsg] = useState("");

  const loadData = useCallback(async () => {
    const res = await fetch("/api/procurement");
    if (res.ok) {
      const d = await res.json();
      setPoList(d.pengadaan || []);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function updateStatus(id_po: string, status_po: string) {
    const res = await fetch("/api/procurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_po_status", id_po, status_po }),
    });
    if (res.ok) {
      setMsg(`Status ${id_po} diperbarui menjadi "${status_po}".`);
      await loadData();
    }
  }

  return (
    <DesktopShell
      userName="Bapak Indra (Lembang)"
      userRole="Pemasok"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
            Permintaan pasokan dari RY Lettuce
          </h1>
          <p className="text-sm text-[#5b6b61]">
            Konfirmasi pesanan pembelian (PO) dan perbarui status pengiriman dari
            kebun Lembang ke gudang Cipinang Muara.
          </p>
        </div>

        {msg && (
          <div className="rounded-[8px] bg-[#e8f5ec] border border-[#cdebd6] px-4 py-3 text-sm text-[#14532d]">
            {msg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">
          {poList.length === 0 ? (
            <div className="bg-white border border-[#d9e2db] rounded-[12px] p-6 text-sm text-[#5b6b61]">
              Belum ada permintaan pasokan untuk akun Anda.
            </div>
          ) : (
            poList.map((po) => (
              <div
                key={po.id_po}
                className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-base text-[#1a2b20]">
                      {po.id_po}
                    </span>
                    <StatusBadge status={po.status_po} />
                  </div>
                  <p className="text-sm font-semibold text-[#1e7a3c]">
                    {po.barang.nama_sayuran} • {formatKg(po.qty_pesan_kg)} (
                    {formatRupiah(po.qty_pesan_kg * po.harga_beli_kg)})
                  </p>
                  <p className="text-xs text-[#5b6b61]">
                    Dipesan: {formatDateId(po.tgl_pesan)} • Estimasi tiba:{" "}
                    {formatDateId(po.tgl_estimasi_tiba)}
                  </p>
                  {po.catatan && (
                    <p className="text-xs text-[#1a2b20] bg-[#f6f8f5] px-2.5 py-1.5 rounded mt-1">
                      Catatan: {po.catatan}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {po.status_po === "Menunggu Konfirmasi" && (
                    <>
                      <button
                        onClick={() =>
                          updateStatus(po.id_po, "Disetujui Pemasok")
                        }
                        className="h-[40px] px-4 rounded-[8px] bg-[#1e7a3c] text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Check className="h-4 w-4" />
                        <span>Setujui PO</span>
                      </button>
                      <button
                        onClick={() => updateStatus(po.id_po, "Ditolak")}
                        className="h-[40px] px-3 rounded-[8px] border border-[#d32f2f] text-[#d32f2f] text-xs font-semibold flex items-center gap-1"
                      >
                        <X className="h-4 w-4" />
                        <span>Tolak</span>
                      </button>
                    </>
                  )}
                  {po.status_po === "Disetujui Pemasok" && (
                    <button
                      onClick={() => updateStatus(po.id_po, "Dalam Pengiriman")}
                      className="h-[40px] px-4 rounded-[8px] bg-[#1976d2] text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Truck className="h-4 w-4" />
                      <span>Kirim ke Gudang Jakarta</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DesktopShell>
  );
}
