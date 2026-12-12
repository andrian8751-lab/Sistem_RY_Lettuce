"use client";

import React, { useEffect, useState, useCallback } from "react";
import { DesktopShell, NavItem } from "@/components/ui/DesktopShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatKg, formatDateId, formatRupiah } from "@/lib/format";
import {
  ArrowDownWideNarrow,
  PackageCheck,
  QrCode,
  Check,
  AlertTriangle,
} from "lucide-react";

const NAV_ITEMS: NavItem[] = [
  { id: "fifo", label: "Pengemasan FIFO", icon: "package" },
  { id: "penerimaan", label: "Penerimaan & QC", icon: "check" },
];

interface Lot {
  id_lot: number;
  kode_lot: string;
  id_barang: number;
  tgl_panen: string;
  tgl_masuk: string;
  tgl_batas_layak: string;
  qty_sisa_kg: number;
  status_lot: string;
}

interface Order {
  id_pesanan: string;
  tgl_pesan: string;
  total_qty_kg: number;
  status_sistem: string;
  pelanggan: { nama_institusi: string; alamat_pengiriman: string };
  details: Array<{
    id_detail: number;
    id_barang: number;
    qty_order: number;
    barang: { id_barang: number; nama_sayuran: string };
  }>;
}

interface PO {
  id_po: string;
  id_pemasok: number;
  id_barang: number;
  qty_pesan_kg: number;
  status_po: string;
  tgl_estimasi_tiba: string;
  pemasok: { nama_pemasok: string };
  barang: { nama_sayuran: string; kode_qr_barcode: string; harga_beli_kg: number };
}

export default function GudangPage() {
  const [tab, setTab] = useState("fifo");
  const [orders, setOrders] = useState<Order[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);
  const [poList, setPoList] = useState<PO[]>([]);
  const [pemasokList, setPemasokList] = useState<
    Array<{ id_pemasok: number; nama_pemasok: string }>
  >([]);
  const [barangList, setBarangList] = useState<
    Array<{ id_barang: number; nama_sayuran: string; kode_qr_barcode: string }>
  >([]);

  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [checks, setChecks] = useState({
    timbang: false,
    segar: false,
    label: false,
  });

  // Form Penerimaan & Inspeksi
  const [selectedPoId, setSelectedPoId] = useState("");
  const [recPemasok, setRecPemasok] = useState("");
  const [recBarang, setRecBarang] = useState("");
  const [qtyTiba, setQtyTiba] = useState("");
  const [qtyRusak, setQtyRusak] = useState("0");
  const [catatanQc, setCatatanQc] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadData = useCallback(async () => {
    const [ordRes, invRes, procRes] = await Promise.all([
      fetch("/api/orders"),
      fetch("/api/inventory"),
      fetch("/api/procurement"),
    ]);
    if (ordRes.ok) {
      const d = await ordRes.json();
      const packing = (d.orders || []).filter(
        (o: Order) => o.status_sistem === "Packing FIFO"
      );
      setOrders(packing);
      if (packing.length > 0 && !selectedOrderId) {
        setSelectedOrderId(packing[0].id_pesanan);
      }
    }
    if (invRes.ok) {
      const d = await invRes.json();
      setLots(d.lots || []);
    }
    if (procRes.ok) {
      const d = await procRes.json();
      setPoList(d.pengadaan || []);
      setPemasokList(d.pemasok || []);
      setBarangList(d.barang || []);
    }
  }, [selectedOrderId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeOrder =
    orders.find((o) => o.id_pesanan === selectedOrderId) || orders[0] || null;
  const allChecked = checks.timbang && checks.segar && checks.label;

  function computeFifoAllocation(idBarang: number, needed: number) {
    let rem = needed;
    const itemLots = lots.filter(
      (l) => l.id_barang === idBarang && l.qty_sisa_kg > 0
    );
    return itemLots.map((l, idx) => {
      const take = rem > 0 ? Math.min(l.qty_sisa_kg, rem) : 0;
      rem -= take;
      return { ...l, take, isPriority: idx === 0 && take > 0 };
    });
  }

  async function handleConfirmPacking() {
    if (!activeOrder || !allChecked) return;
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/orders/${activeOrder.id_pesanan}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm_fifo" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Gagal konfirmasi." });
      } else {
        setMsg({
          type: "ok",
          text: `Pesanan ${activeOrder.id_pesanan} selesai dikemas FIFO & siap dikirim kurir!`,
        });
        setChecks({ timbang: false, segar: false, label: false });
        setSelectedOrderId("");
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelectPo(poId: string) {
    setSelectedPoId(poId);
    const po = poList.find((p) => p.id_po === poId);
    if (po) {
      setRecPemasok(String(po.id_pemasok));
      setRecBarang(String(po.id_barang));
      setQtyTiba(String(po.qty_pesan_kg));
    }
  }

  async function handleReceiveSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch("/api/procurement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "receive_inspection",
          id_po: selectedPoId || null,
          id_pemasok: Number(recPemasok),
          id_barang: Number(recBarang),
          qty_aktual_scan: Number(qtyTiba),
          qty_retur_rusak: Number(qtyRusak || 0),
          catatan_inspeksi: catatanQc,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Gagal menyimpan." });
      } else {
        setMsg({
          type: "ok",
          text: `Penerimaan berhasil! Lot baru ${data.lot.kode_lot} (${formatKg(
            data.lot.qty_awal_kg
          )}) telah masuk ke stok FIFO.`,
        });
        setSelectedPoId("");
        setQtyTiba("");
        setQtyRusak("0");
        setCatatanQc("");
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const layakPreview = Math.max(
    0,
    (Number(qtyTiba) || 0) - (Number(qtyRusak) || 0)
  );

  return (
    <DesktopShell
      userName="M. Abdun Nadzif"
      userRole="Staf Gudang"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      {msg && (
        <div
          className={`mb-5 rounded-[8px] px-4 py-3 text-sm font-medium ${
            msg.type === "ok"
              ? "bg-[#e8f5ec] text-[#14532d] border border-[#cdebd6]"
              : "bg-[#fdecec] text-[#d32f2f]"
          }`}
        >
          {msg.text}
        </div>
      )}

      {tab === "fifo" ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
                {activeOrder
                  ? `Siapkan pesanan ${activeOrder.id_pesanan}`
                  : "Antrean Pengemasan FIFO"}
              </h1>
              <p className="text-sm text-[#5b6b61]">
                {activeOrder
                  ? `${activeOrder.pelanggan.nama_institusi} • ${formatDateId(
                      activeOrder.tgl_pesan
                    )}`
                  : "Tidak ada pesanan menunggu pengemasan saat ini."}
              </p>
            </div>
            {activeOrder && <StatusBadge status={activeOrder.status_sistem} />}
          </div>

          {orders.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {orders.map((o) => (
                <button
                  key={o.id_pesanan}
                  onClick={() => {
                    setSelectedOrderId(o.id_pesanan);
                    setChecks({ timbang: false, segar: false, label: false });
                  }}
                  className={`px-3 py-2 rounded-[8px] text-xs font-semibold border ${
                    activeOrder?.id_pesanan === o.id_pesanan
                      ? "bg-[#14532d] text-white border-[#14532d]"
                      : "bg-white text-[#1a2b20] border-[#d9e2db]"
                  }`}
                >
                  {o.id_pesanan} • {o.pelanggan.nama_institusi}
                </button>
              ))}
            </div>
          )}

          {activeOrder && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Daftar Alokasi Lot FIFO */}
              <div className="xl:col-span-8 flex flex-col gap-4">
                <div className="bg-[#fef3c7] rounded-[8px] p-4 flex items-start gap-3 text-xs text-[#92400e]">
                  <ArrowDownWideNarrow className="h-5 w-5 shrink-0" />
                  <p>
                    Dahulukan lot yang masuk lebih awal (FIFO). Periksa batas
                    layak; jangan alokasikan lot kedaluwarsa.
                  </p>
                </div>

                {activeOrder.details.map((detail) => {
                  const allocs = computeFifoAllocation(
                    detail.id_barang,
                    detail.qty_order
                  );
                  return (
                    <div
                      key={detail.id_detail}
                      className="bg-white border border-[#d9e2db] rounded-[12px] overflow-hidden"
                    >
                      <div className="p-4 flex items-center justify-between border-b border-[#d9e2db]">
                        <h2 className="font-heading font-bold text-base text-[#1a2b20]">
                          {detail.barang.nama_sayuran}
                        </h2>
                        <span className="text-sm font-bold text-[#1e7a3c] tabular-nums">
                          Kebutuhan: {formatKg(detail.qty_order)}
                        </span>
                      </div>
                      <div className="divide-y divide-[#d9e2db]">
                        {allocs.map((lot) => (
                          <div
                            key={lot.id_lot}
                            className={`px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs ${
                              lot.isPriority ? "bg-[#fef3c7]/70" : "bg-white"
                            }`}
                          >
                            <div className="w-32 shrink-0">
                              <p className="font-bold text-[#1a2b20]">
                                {lot.kode_lot}
                              </p>
                              {lot.isPriority && (
                                <p className="text-[#92400e] font-semibold">
                                  Prioritas pertama
                                </p>
                              )}
                            </div>
                            <div className="flex-1 text-[#5b6b61]">
                              <p className="text-[#1a2b20]">
                                Panen {formatDateId(lot.tgl_panen)}
                              </p>
                              <p>Masuk {formatDateId(lot.tgl_masuk)}</p>
                              <p className="text-[#92400e]">
                                Batas {formatDateId(lot.tgl_batas_layak)}
                              </p>
                            </div>
                            <div className="text-right tabular-nums">
                              <p className="text-[#5b6b61]">
                                Sisa {formatKg(lot.qty_sisa_kg)}
                              </p>
                              {lot.take > 0 && (
                                <p className="font-bold text-[#1e7a3c]">
                                  Ambil {formatKg(lot.take)}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Panel Pemeriksaan Akhir */}
              <div className="xl:col-span-4 bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-4">
                <h2 className="font-heading font-bold text-lg text-[#1a2b20]">
                  Pemeriksaan akhir
                </h2>
                <div className="flex flex-col gap-2.5">
                  {[
                    {
                      key: "timbang" as const,
                      label: "Jumlah berat (kg) sudah ditimbang sesuai",
                    },
                    {
                      key: "segar" as const,
                      label: "Kondisi daun segar, tidak layu atau busuk",
                    },
                    {
                      key: "label" as const,
                      label: "Label lot FIFO & tujuan pengiriman tertempel",
                    },
                  ].map((item) => {
                    const checked = checks[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setChecks((p) => ({ ...p, [item.key]: !p[item.key] }))
                        }
                        className={`flex items-center gap-3 p-3 rounded-[8px] border text-left text-xs transition-colors ${
                          checked
                            ? "border-[#1e7a3c] bg-[#e8f5ec]/60 font-semibold text-[#14532d]"
                            : "border-[#d9e2db] text-[#1a2b20]"
                        }`}
                      >
                        <div
                          className={`h-5 w-5 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? "bg-[#1e7a3c] border-[#1e7a3c] text-white"
                              : "border-[#5b6b61]"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </div>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!allChecked || submitting}
                  onClick={handleConfirmPacking}
                  className="h-[44px] w-full rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
                >
                  <PackageCheck className="h-4 w-4" />
                  <span>
                    {submitting ? "Memproses..." : "Konfirmasi siap kirim"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Tab Penerimaan & Inspeksi QC */
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
              Terima & periksa pasokan
            </h1>
            <p className="text-sm text-[#5b6b61]">
              Scan QR/Barcode & input hasil timbang aktual untuk mencegah selisih
              over-delivery dari pemasok Lembang.
            </p>
          </div>

          <form
            onSubmit={handleReceiveSubmit}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-7 bg-white border border-[#d9e2db] rounded-[12px] p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading font-bold text-lg text-[#1a2b20]">
                  Pesanan vs hasil pemeriksaan
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e7a3c] bg-[#e8f5ec] px-2.5 py-1 rounded-[8px]">
                  <QrCode className="h-3.5 w-3.5" />
                  Scan QR Siap
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1a2b20] mb-1">
                  Pilih PO Terkait (Opsional)
                </label>
                <select
                  value={selectedPoId}
                  onChange={(e) => handleSelectPo(e.target.value)}
                  className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
                >
                  <option value="">-- Penerimaan Langsung / Tanpa PO --</option>
                  {poList
                    .filter((p) => p.status_po !== "Diterima")
                    .map((p) => (
                      <option key={p.id_po} value={p.id_po}>
                        {p.id_po} • {p.barang.nama_sayuran} ({formatKg(p.qty_pesan_kg)}) -{" "}
                        {p.pemasok.nama_pemasok}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#1a2b20] mb-1">
                    Pemasok
                  </label>
                  <select
                    value={recPemasok}
                    onChange={(e) => setRecPemasok(e.target.value)}
                    className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
                    required
                  >
                    <option value="">Pilih pemasok</option>
                    {pemasokList.map((p) => (
                      <option key={p.id_pemasok} value={p.id_pemasok}>
                        {p.nama_pemasok}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1a2b20] mb-1">
                    Komoditas (Scan QR)
                  </label>
                  <select
                    value={recBarang}
                    onChange={(e) => setRecBarang(e.target.value)}
                    className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
                    required
                  >
                    <option value="">Pilih sayuran</option>
                    {barangList.map((b) => (
                      <option key={b.id_barang} value={b.id_barang}>
                        {b.nama_sayuran} ({b.kode_qr_barcode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#1a2b20] mb-1">
                    Berat Tiba / Scan Aktual (kg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={qtyTiba}
                    onChange={(e) => setQtyTiba(e.target.value)}
                    placeholder="misal: 98.0"
                    className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1a2b20] mb-1">
                    Rusak / Retur Pemasok (kg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={qtyRusak}
                    onChange={(e) => setQtyRusak(e.target.value)}
                    className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1a2b20] mb-1">
                  Catatan Inspeksi QC
                </label>
                <input
                  type="text"
                  value={catatanQc}
                  onChange={(e) => setCatatanQc(e.target.value)}
                  placeholder="Contoh: Daun luar sedikit memar, masuk retur pemasok"
                  className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                />
              </div>
            </div>

            {/* Ringkasan Tanda Terima */}
            <div className="lg:col-span-5 bg-white border border-[#d9e2db] rounded-[12px] p-6 flex flex-col gap-4">
              <h2 className="font-heading font-bold text-lg text-[#1a2b20]">
                Ringkasan Tanda Terima
              </h2>
              <div className="bg-[#f6f8f5] rounded-[8px] p-4 flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5b6b61]">Berat Tiba (Scan)</span>
                  <span className="font-semibold tabular-nums">
                    {formatKg(Number(qtyTiba) || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5b6b61]">Rusak / Retur</span>
                  <span className="font-semibold text-[#d32f2f] tabular-nums">
                    -{formatKg(Number(qtyRusak) || 0)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#d9e2db] font-bold">
                  <span>Masuk Stok Layak (Lot Baru)</span>
                  <span className="text-[#1e7a3c] tabular-nums">
                    {formatKg(layakPreview)}
                  </span>
                </div>
              </div>

              {Number(qtyRusak) > 0 && Number(qtyTiba) > 0 && (
                <div className="bg-[#fef3c7] rounded-[8px] p-3 text-xs text-[#92400e] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Rasio kerusakan{" "}
                    {((Number(qtyRusak) / Number(qtyTiba)) * 100).toFixed(1)}%
                    (kebijakan retur pemasok Lembang: keringanan 10–15%).
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || layakPreview <= 0}
                className="h-[44px] w-full rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white font-semibold text-sm disabled:opacity-50"
              >
                {submitting
                  ? "Menyimpan..."
                  : "Simpan Penerimaan & Terbitkan Lot FIFO"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DesktopShell>
  );
}
