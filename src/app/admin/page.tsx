"use client";

import React, { useEffect, useState, useCallback } from "react";
import { DesktopShell, NavItem } from "@/components/ui/DesktopShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatRupiah,
  formatKg,
  formatDateId,
  formatDateTimeId,
  getCreditStatus,
} from "@/lib/format";
import {
  ShoppingBag,
  Scale,
  Wallet,
  Truck,
  Search,
  Plus,
  AlertTriangle,
  Printer,
  Download,
  Check,
  X,
} from "lucide-react";

const NAV_ITEMS: NavItem[] = [
  { id: "ringkasan", label: "Ringkasan & Pesanan", icon: "bag" },
  { id: "pengadaan", label: "Pengadaan Pasokan", icon: "package" },
  { id: "piutang", label: "Pembayaran & Piutang", icon: "wallet" },
  { id: "katalog", label: "Katalog & Harga", icon: "chart" },
  { id: "master", label: "Master Data Akun", icon: "users" },
];

interface Order {
  id_pesanan: string;
  tgl_pesan: string;
  total_qty_kg: number;
  total_tagihan_jual: number;
  metode_bayar: string;
  status_sistem: string;
  alasan_tolak?: string | null;
  nama_penerima?: string | null;
  bukti_foto_digital?: string | null;
  pelanggan: {
    id_pelanggan: number;
    nama_institusi: string;
    nama_kontak: string;
    alamat_pengiriman: string;
    limit_kredit: number;
    saldo_piutang_aktif: number;
  };
  details: Array<{
    id_detail: number;
    qty_order: number;
    subtotal: number;
    kode_lot_alokasi?: string | null;
    barang: { nama_sayuran: string };
  }>;
}

interface Customer {
  id_pelanggan: number;
  username: string;
  nama_institusi: string;
  nama_kontak: string;
  kategori: string;
  no_telp: string;
  no_virtual_account: string;
  limit_kredit: number;
  saldo_piutang_aktif: number;
}

interface Karyawan {
  id_karyawan: number;
  username: string;
  nama_karyawan: string;
  peran_akses: string;
  no_telp: string;
  status_aktif: boolean;
}

interface Payment {
  id_pembayaran: number;
  tgl_pembayaran: string;
  nominal_bayar: number;
  metode: string;
  status_bayar: string;
  bukti_transfer_url?: string | null;
  keterangan: string;
  pelanggan: { nama_institusi: string };
}

interface PO {
  id_po: string;
  qty_pesan_kg: number;
  harga_beli_kg: number;
  tgl_pesan: string;
  tgl_estimasi_tiba: string;
  status_po: string;
  pemasok: { nama_pemasok: string };
  barang: { nama_sayuran: string };
}

interface Barang {
  id_barang: number;
  nama_sayuran: string;
  harga_jual_kg: number;
  harga_beli_kg: number;
  stok_sistem_kg: number;
  stok_rusak_kg: number;
}

interface Lot {
  id_lot: number;
  kode_lot: string;
  qty_sisa_kg: number;
  tgl_batas_layak: string;
  status_lot: string;
  barang: { nama_sayuran: string };
}

export default function AdminPage() {
  const [tab, setTab] = useState("ringkasan");
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [karyawanList, setKaryawanList] = useState<Karyawan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [poList, setPoList] = useState<PO[]>([]);
  const [pemasokList, setPemasokList] = useState<
    Array<{ id_pemasok: number; nama_pemasok: string; kategori_pemasok: string }>
  >([]);
  const [barangList, setBarangList] = useState<Barang[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);

  // Form PO
  const [poPemasok, setPoPemasok] = useState("");
  const [poBarang, setPoBarang] = useState("");
  const [poQty, setPoQty] = useState("100");
  const [poCatatan, setPoCatatan] = useState("");

  // Form Pelunasan Piutang
  const [payCustomer, setPayCustomer] = useState("");
  const [payNominal, setPayNominal] = useState("");
  const [payMetode, setPayMetode] = useState("Virtual Account");

  // Form Harga
  const [priceEdits, setPriceEdits] = useState<Record<number, string>>({});

  // Form Master Data Pelanggan & Karyawan
  const [newCust, setNewCust] = useState({
    username: "",
    nama_institusi: "",
    nama_kontak: "",
    kategori: "Resto",
    alamat_pengiriman: "",
    no_telp: "",
    limit_kredit: "10000000",
  });
  const [newEmp, setNewEmp] = useState({
    username: "",
    nama_karyawan: "",
    peran_akses: "Kurir",
    no_telp: "",
  });
  const [limitEdits, setLimitEdits] = useState<Record<number, string>>({});

  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadAll = useCallback(async () => {
    const [ordRes, payRes, procRes, invRes, usrRes] = await Promise.all([
      fetch("/api/orders"),
      fetch("/api/payments"),
      fetch("/api/procurement"),
      fetch("/api/inventory"),
      fetch("/api/users"),
    ]);
    if (ordRes.ok) {
      const d = await ordRes.json();
      setOrders(d.orders || []);
      if (d.orders?.length > 0 && !selectedOrder) {
        setSelectedOrder(d.orders[0]);
      }
    }
    if (payRes.ok) {
      const d = await payRes.json();
      setCustomers(d.pelanggan || []);
      setPayments(d.pembayaran || []);
    }
    if (procRes.ok) {
      const d = await procRes.json();
      setPoList(d.pengadaan || []);
      setPemasokList(d.pemasok || []);
    }
    if (invRes.ok) {
      const d = await invRes.json();
      setBarangList(d.barang || []);
      setLots(d.lots || []);
    }
    if (usrRes.ok) {
      const d = await usrRes.json();
      setKaryawanList(d.karyawan || []);
    }
  }, [selectedOrder]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreatePo(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/procurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_po",
        id_pemasok: Number(poPemasok),
        id_barang: Number(poBarang),
        qty_pesan_kg: Number(poQty),
        catatan: poCatatan,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg({ type: "ok", text: `PO ${d.po.id_po} berhasil dikirim ke pemasok!` });
      setPoCatatan("");
      await loadAll();
    } else {
      setMsg({ type: "err", text: d.error || "Gagal membuat PO." });
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id_pelanggan: Number(payCustomer),
        nominal_bayar: Number(payNominal),
        metode: payMetode,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg({
        type: "ok",
        text: `Pembayaran ${formatRupiah(Number(payNominal))} dicatat! Piutang diperbarui.`,
      });
      setPayNominal("");
      await loadAll();
    } else {
      setMsg({ type: "err", text: d.error || "Gagal mencatat pembayaran." });
    }
  }

  async function handleVerifyPayment(id_pembayaran: number, approve: boolean) {
    const res = await fetch("/api/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id_pembayaran, approve }),
    });
    if (res.ok) {
      setMsg({
        type: "ok",
        text: approve
          ? "Pembayaran disetujui & saldo piutang otomatis dipotong."
          : "Pembayaran ditolak.",
      });
      await loadAll();
    }
  }

  async function handleUpdatePrice(id_barang: number) {
    const val = Number(priceEdits[id_barang]);
    if (!val || val <= 0) return;
    const res = await fetch("/api/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_price", id_barang, harga_jual_kg: val }),
    });
    if (res.ok) {
      setMsg({ type: "ok", text: "Harga jual harian berhasil diperbarui!" });
      await loadAll();
    }
  }

  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "pelanggan", ...newCust }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg({
        type: "ok",
        text: `Pelanggan ${d.user.nama_institusi} berhasil ditambahkan (password awal: ry123456).`,
      });
      setNewCust({
        username: "",
        nama_institusi: "",
        nama_kontak: "",
        kategori: "Resto",
        alamat_pengiriman: "",
        no_telp: "",
        limit_kredit: "10000000",
      });
      await loadAll();
    } else {
      setMsg({ type: "err", text: d.error || "Gagal menambah pelanggan." });
    }
  }

  async function handleCreateEmployee(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "karyawan", ...newEmp }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg({
        type: "ok",
        text: `Karyawan ${d.user.nama_karyawan} (${d.user.peran_akses}) ditambahkan (password awal: ry123456).`,
      });
      setNewEmp({
        username: "",
        nama_karyawan: "",
        peran_akses: "Kurir",
        no_telp: "",
      });
      await loadAll();
    } else {
      setMsg({ type: "err", text: d.error || "Gagal menambah karyawan." });
    }
  }

  async function handleUpdateLimit(id_pelanggan: number) {
    const val = Number(limitEdits[id_pelanggan]);
    if (isNaN(val) || val < 0) return;
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_credit_limit",
        id_pelanggan,
        limit_kredit: val,
      }),
    });
    if (res.ok) {
      setMsg({ type: "ok", text: "Limit kredit pelanggan diperbarui." });
      await loadAll();
    }
  }

  async function handleToggleKaryawan(id_karyawan: number, current: boolean) {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_karyawan",
        id_karyawan,
        status_aktif: !current,
      }),
    });
    if (res.ok) {
      await loadAll();
    }
  }

  function exportOrdersCsv() {
    const headers = [
      "ID Pesanan",
      "Tanggal",
      "Pelanggan",
      "Berat (kg)",
      "Total Tagihan",
      "Metode",
      "Status",
    ];
    const rows = orders.map((o) => [
      o.id_pesanan,
      new Date(o.tgl_pesan).toISOString(),
      `"${o.pelanggan.nama_institusi}"`,
      o.total_qty_kg,
      o.total_tagihan_jual,
      o.metode_bayar,
      o.status_sistem,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ry-lettuce-pesanan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredOrders = orders.filter((o) => {
    const matchStatus =
      statusFilter === "Semua" || o.status_sistem === statusFilter;
    const q = search.toLowerCase();
    const matchQ =
      !q ||
      o.id_pesanan.toLowerCase().includes(q) ||
      o.pelanggan.nama_institusi.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const validOrders = orders.filter((o) => o.status_sistem !== "Ditolak");
  const totalVol = validOrders.reduce((s, o) => s + o.total_qty_kg, 0);
  const totalVal = validOrders.reduce((s, o) => s + o.total_tagihan_jual, 0);
  const doneCount = orders.filter((o) => o.status_sistem === "Selesai").length;
  const pendingPayments = payments.filter(
    (p) => p.status_bayar === "Menunggu Verifikasi"
  );

  return (
    <DesktopShell
      userName="Admin"
      userRole="Admin"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      {msg && (
        <div
          className={`mb-5 rounded-[8px] px-4 py-3 text-sm font-medium print:hidden ${
            msg.type === "ok"
              ? "bg-[#e8f5ec] text-[#14532d] border border-[#cdebd6]"
              : "bg-[#fdecec] text-[#d32f2f]"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Area Cetak Surat Jalan / Nota Fisik (Hanya tampil saat print) */}
      {selectedOrder && (
        <div className="hidden print:block p-6 border border-black bg-white text-black">
          <div className="flex justify-between border-b-2 border-black pb-3 mb-4">
            <div>
              <h1 className="text-xl font-bold">RY LETTUCE — SURAT JALAN & NOTA</h1>
              <p className="text-xs">
                Jl. Cipinang Muara Raya RT.15/RW.3, Jakarta Timur • 0895-2990-5271
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold text-sm">{selectedOrder.id_pesanan}</p>
              <p>{formatDateId(selectedOrder.tgl_pesan)}</p>
            </div>
          </div>
          <div className="mb-4 text-xs">
            <p className="font-bold">Kepada: {selectedOrder.pelanggan.nama_institusi}</p>
            <p>UP: {selectedOrder.pelanggan.nama_kontak}</p>
            <p>{selectedOrder.pelanggan.alamat_pengiriman}</p>
          </div>
          <table className="w-full text-xs border-collapse border border-black mb-4">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-black p-2 text-left">Komoditas</th>
                <th className="border border-black p-2 text-right">Berat</th>
                <th className="border border-black p-2 text-left">Lot FIFO</th>
                <th className="border border-black p-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {selectedOrder.details.map((d) => (
                <tr key={d.id_detail}>
                  <td className="border border-black p-2">{d.barang.nama_sayuran}</td>
                  <td className="border border-black p-2 text-right">
                    {formatKg(d.qty_order)}
                  </td>
                  <td className="border border-black p-2">
                    {d.kode_lot_alokasi || "-"}
                  </td>
                  <td className="border border-black p-2 text-right">
                    {formatRupiah(d.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-between text-xs font-bold mb-8">
            <span>Metode: {selectedOrder.metode_bayar}</span>
            <span>TOTAL: {formatRupiah(selectedOrder.total_tagihan_jual)}</span>
          </div>
          <div className="grid grid-cols-2 gap-8 text-xs text-center pt-6">
            <div>
              <p>Pengirim / Kurir RY Lettuce</p>
              <div className="h-14" />
              <p>( ........................................ )</p>
            </div>
            <div>
              <p>Penerima & Stempel Perusahaan</p>
              <div className="h-14" />
              <p>( ........................................ )</p>
            </div>
          </div>
        </div>
      )}

      {tab === "ringkasan" && (
        <div className="flex flex-col gap-6 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
                Ringkasan & pesanan
              </h1>
              <p className="text-sm text-[#5b6b61]">
                Pantau pesanan masuk, validasi kredit, dan prioritas lot FIFO.
              </p>
            </div>
            <button
              onClick={exportOrdersCsv}
              className="h-[40px] px-4 rounded-[8px] border border-[#1e7a3c] text-[#1e7a3c] hover:bg-[#e8f5ec] text-xs font-semibold flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              <span>Ekspor CSV Pesanan</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                label: "Total Pesanan",
                val: `${orders.length} pesanan`,
                icon: ShoppingBag,
              },
              { label: "Volume Pesanan", val: formatKg(totalVol), icon: Scale },
              {
                label: "Nilai Pesanan",
                val: formatRupiah(totalVal),
                icon: Wallet,
              },
              {
                label: "Pengiriman Selesai",
                val: `${doneCount} selesai`,
                icon: Truck,
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs text-[#5b6b61]">{kpi.label}</p>
                    <p className="font-heading font-bold text-xl text-[#1a2b20] mt-1 tabular-nums">
                      {kpi.val}
                    </p>
                  </div>
                  <div className="h-10 w-10 rounded-[8px] bg-[#e8f5ec] text-[#1e7a3c] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              );
            })}
          </div>

          {lots.filter((l) => l.status_lot === "Menipis").length > 0 && (
            <div className="bg-[#fef3c7] border border-[#f59e0b]/40 rounded-[12px] p-4 flex items-start gap-3 text-xs text-[#92400e]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">Prioritas Lot FIFO</p>
                <p>
                  Lot tertua{" "}
                  {lots
                    .filter((l) => l.status_lot === "Menipis")
                    .map((l) => `${l.kode_lot} (${formatKg(l.qty_sisa_kg)})`)
                    .join(", ")}{" "}
                  perlu segera diprioritaskan keluar sebelum batas layak.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 bg-white border border-[#d9e2db] rounded-[12px] overflow-hidden">
              <div className="p-4 border-b border-[#d9e2db] flex flex-wrap items-center gap-3 justify-between">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="h-4 w-4 text-[#5b6b61] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nomor pesanan atau pelanggan..."
                    className="w-full h-[40px] pl-9 pr-3 rounded-[8px] border border-[#d9e2db] text-xs"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs bg-white"
                >
                  <option value="Semua">Semua Status</option>
                  <option value="Packing FIFO">Packing FIFO</option>
                  <option value="Dikirim">Dikirim</option>
                  <option value="Selesai">Selesai</option>
                  <option value="Ditolak">Ditolak</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#f6f8f5] text-[#5b6b61] font-bold uppercase">
                    <tr>
                      <th className="px-4 py-3">Pesanan</th>
                      <th className="px-4 py-3">Pelanggan</th>
                      <th className="px-4 py-3 text-right">Berat</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9e2db]">
                    {filteredOrders.map((o) => (
                      <tr
                        key={o.id_pesanan}
                        onClick={() => setSelectedOrder(o)}
                        className={`cursor-pointer transition-colors ${
                          selectedOrder?.id_pesanan === o.id_pesanan
                            ? "bg-[#e8f5ec]/60"
                            : "hover:bg-[#f6f8f5]"
                        }`}
                      >
                        <td className="px-4 py-3 font-bold text-[#1a2b20]">
                          {o.id_pesanan}
                        </td>
                        <td className="px-4 py-3">{o.pelanggan.nama_institusi}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatKg(o.total_qty_kg)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatRupiah(o.total_tagihan_jual)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={o.status_sistem} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="xl:col-span-4 bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-4">
              {selectedOrder ? (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading font-bold text-base text-[#1a2b20]">
                      {selectedOrder.id_pesanan}
                    </h2>
                    <StatusBadge status={selectedOrder.status_sistem} />
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-[#1a2b20]">
                      {selectedOrder.pelanggan.nama_institusi}
                    </p>
                    <p className="text-[#5b6b61] mt-0.5">
                      {selectedOrder.pelanggan.alamat_pengiriman}
                    </p>
                  </div>
                  <div className="border-t border-[#d9e2db] pt-3 flex flex-col gap-1.5 text-xs">
                    {selectedOrder.details.map((d) => (
                      <div key={d.id_detail} className="flex justify-between">
                        <span>
                          {d.barang.nama_sayuran} ({formatKg(d.qty_order)})
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatRupiah(d.subtotal)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between font-bold text-sm pt-2 border-t border-[#d9e2db]">
                      <span>Total ({selectedOrder.metode_bayar})</span>
                      <span className="text-[#1e7a3c] tabular-nums">
                        {formatRupiah(selectedOrder.total_tagihan_jual)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-[38px] rounded-[8px] border border-[#d9e2db] hover:bg-[#f6f8f5] text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Cetak Surat Jalan / Nota Fisik</span>
                  </button>
                  {selectedOrder.alasan_tolak && (
                    <div className="rounded-[8px] bg-[#fdecec] p-3 text-xs text-[#d32f2f]">
                      {selectedOrder.alasan_tolak}
                    </div>
                  )}
                  {selectedOrder.bukti_foto_digital && (
                    <div>
                      <p className="text-xs font-bold mb-1">
                        Bukti Terima ({selectedOrder.nama_penerima})
                      </p>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selectedOrder.bukti_foto_digital}
                        alt="POD"
                        className="w-full h-36 object-cover rounded-[8px] border border-[#d9e2db]"
                      />
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-[#5b6b61]">
                  Pilih salah satu pesanan untuk melihat detail.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "pengadaan" && (
        <div className="flex flex-col gap-6 print:hidden">
          <div>
            <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
              Pengadaan pasokan ke Lembang
            </h1>
            <p className="text-sm text-[#5b6b61]">
              Buat Purchase Order (PO) ke pemasok utama atau cadangan.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreatePo}
              className="lg:col-span-5 bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-4"
            >
              <h2 className="font-heading font-bold text-lg text-[#1a2b20]">
                Buat Permintaan Pasokan (PO)
              </h2>
              <div>
                <label className="block text-xs font-bold mb-1">Pemasok</label>
                <select
                  value={poPemasok}
                  onChange={(e) => setPoPemasok(e.target.value)}
                  className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
                  required
                >
                  <option value="">Pilih pemasok</option>
                  {pemasokList.map((p) => (
                    <option key={p.id_pemasok} value={p.id_pemasok}>
                      {p.nama_pemasok} ({p.kategori_pemasok})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Komoditas</label>
                <select
                  value={poBarang}
                  onChange={(e) => setPoBarang(e.target.value)}
                  className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
                  required
                >
                  <option value="">Pilih sayuran</option>
                  {barangList.map((b) => (
                    <option key={b.id_barang} value={b.id_barang}>
                      {b.nama_sayuran} (Stok: {formatKg(b.stok_sistem_kg)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Jumlah Pesan (kg)
                </label>
                <input
                  type="number"
                  min="5"
                  step="5"
                  value={poQty}
                  onChange={(e) => setPoQty(e.target.value)}
                  className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Catatan</label>
                <input
                  type="text"
                  value={poCatatan}
                  onChange={(e) => setPoCatatan(e.target.value)}
                  placeholder="Contoh: Kirim pagi sebelum jam 06.00"
                  className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                />
              </div>
              <button
                type="submit"
                className="h-[44px] rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>Kirim PO ke Pemasok</span>
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#d9e2db] rounded-[12px] overflow-hidden">
              <div className="p-4 border-b border-[#d9e2db]">
                <h2 className="font-heading font-bold text-base">
                  Daftar Purchase Order (PO)
                </h2>
              </div>
              <div className="divide-y divide-[#d9e2db]">
                {poList.map((po) => (
                  <div
                    key={po.id_po}
                    className="p-4 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-sm text-[#1a2b20]">
                        {po.id_po} • {po.barang.nama_sayuran} (
                        {formatKg(po.qty_pesan_kg)})
                      </p>
                      <p className="text-[#5b6b61]">
                        {po.pemasok.nama_pemasok} • Estimasi tiba{" "}
                        {formatDateId(po.tgl_estimasi_tiba)}
                      </p>
                    </div>
                    <StatusBadge status={po.status_po} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "piutang" && (
        <div className="flex flex-col gap-6 print:hidden">
          <div>
            <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
              Pembayaran & piutang (Nota Gantung)
            </h1>
            <p className="text-sm text-[#5b6b61]">
              Verifikasi bukti transfer pelanggan, monitor limit kredit, dan
              catat pelunasan.
            </p>
          </div>

          {pendingPayments.length > 0 && (
            <div className="bg-[#fef3c7] border border-[#f59e0b]/40 rounded-[12px] p-5 flex flex-col gap-3">
              <h2 className="font-heading font-bold text-base text-[#92400e]">
                Menunggu Verifikasi Pembayaran ({pendingPayments.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingPayments.map((p) => (
                  <div
                    key={p.id_pembayaran}
                    className="bg-white rounded-[8px] p-4 border border-[#d9e2db] flex flex-col gap-2 text-xs"
                  >
                    <div className="flex justify-between font-bold text-sm">
                      <span>{p.pelanggan.nama_institusi}</span>
                      <span className="text-[#1e7a3c] tabular-nums">
                        {formatRupiah(p.nominal_bayar)}
                      </span>
                    </div>
                    <p className="text-[#5b6b61]">
                      {p.metode} • {formatDateTimeId(p.tgl_pembayaran)}
                    </p>
                    {p.bukti_transfer_url && (
                      <a
                        href={p.bukti_transfer_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#1976d2] font-semibold underline"
                      >
                        Lihat Foto Bukti Transfer →
                      </a>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => handleVerifyPayment(p.id_pembayaran, true)}
                        className="flex-1 h-[36px] rounded-[8px] bg-[#1e7a3c] text-white font-semibold flex items-center justify-center gap-1"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Setujui Lunas</span>
                      </button>
                      <button
                        onClick={() =>
                          handleVerifyPayment(p.id_pembayaran, false)
                        }
                        className="h-[36px] px-3 rounded-[8px] border border-[#d32f2f] text-[#d32f2f] font-semibold flex items-center justify-center gap-1"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Tolak</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-4">
              <h2 className="font-heading font-bold text-base">
                Status Piutang Pelanggan
              </h2>
              {customers.map((c) => {
                const info = getCreditStatus(
                  c.saldo_piutang_aktif,
                  c.limit_kredit
                );
                return (
                  <div
                    key={c.id_pelanggan}
                    className="border border-[#d9e2db] rounded-[8px] p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>
                        {c.nama_institusi}{" "}
                        <span className="font-normal text-[#5b6b61]">
                          (VA: {c.no_virtual_account})
                        </span>
                      </span>
                      <span style={{ color: info.textColor }}>
                        {info.ratio}% ({info.label})
                      </span>
                    </div>
                    <div className="h-2 bg-[#f6f8f5] rounded overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${info.ratio}%`,
                          backgroundColor: info.barColor,
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-[#5b6b61] tabular-nums">
                      <span>
                        Piutang: {formatRupiah(c.saldo_piutang_aktif)}
                      </span>
                      <span>Limit: {formatRupiah(c.limit_kredit)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-5 flex flex-col gap-5">
              <form
                onSubmit={handleRecordPayment}
                className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-3"
              >
                <h2 className="font-heading font-bold text-base">
                  Catat Pembayaran Langsung (Admin)
                </h2>
                <select
                  value={payCustomer}
                  onChange={(e) => setPayCustomer(e.target.value)}
                  className="h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
                  required
                >
                  <option value="">Pilih pelanggan</option>
                  {customers.map((c) => (
                    <option key={c.id_pelanggan} value={c.id_pelanggan}>
                      {c.nama_institusi} (Piutang:{" "}
                      {formatRupiah(c.saldo_piutang_aktif)})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1000"
                  step="1000"
                  value={payNominal}
                  onChange={(e) => setPayNominal(e.target.value)}
                  placeholder="Nominal bayar (Rp)"
                  className="h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                  required
                />
                <select
                  value={payMetode}
                  onChange={(e) => setPayMetode(e.target.value)}
                  className="h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm bg-white"
                >
                  <option value="Virtual Account">Virtual Account</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="COD">COD (Kurir)</option>
                </select>
                <button
                  type="submit"
                  className="h-[44px] rounded-[8px] bg-[#1e7a3c] text-white text-sm font-semibold"
                >
                  Simpan Pelunasan
                </button>
              </form>

              <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-2">
                <h3 className="font-heading font-bold text-sm">
                  Riwayat Pembayaran Terakhir
                </h3>
                {payments.slice(0, 6).map((p) => (
                  <div
                    key={p.id_pembayaran}
                    className="flex items-center justify-between text-xs py-2 border-b border-[#f6f8f5] last:border-0"
                  >
                    <div>
                      <p className="font-semibold">
                        {p.pelanggan.nama_institusi}
                      </p>
                      <p className="text-[#5b6b61]">
                        {p.metode} • {p.status_bayar}
                      </p>
                    </div>
                    <span className="font-bold text-[#1e7a3c] tabular-nums">
                      +{formatRupiah(p.nominal_bayar)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "katalog" && (
        <div className="flex flex-col gap-6 print:hidden">
          <div>
            <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
              Katalog & pengaturan harga harian
            </h1>
            <p className="text-sm text-[#5b6b61]">
              Sesuaikan harga jual per kg berdasarkan fluktuasi pasar Lembang.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {barangList.map((b) => (
              <div
                key={b.id_barang}
                className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-3"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="font-heading font-bold text-lg">
                      {b.nama_sayuran}
                    </h2>
                    <p className="text-xs text-[#5b6b61]">
                      Stok Tersedia: {formatKg(b.stok_sistem_kg)} • Harga Beli:{" "}
                      {formatRupiah(b.harga_beli_kg)}/kg
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#1e7a3c] tabular-nums">
                    {formatRupiah(b.harga_jual_kg)}/kg
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="500"
                    placeholder={String(b.harga_jual_kg)}
                    value={priceEdits[b.id_barang] ?? ""}
                    onChange={(e) =>
                      setPriceEdits((p) => ({
                        ...p,
                        [b.id_barang]: e.target.value,
                      }))
                    }
                    className="flex-1 h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                  />
                  <button
                    onClick={() => handleUpdatePrice(b.id_barang)}
                    className="h-[40px] px-4 rounded-[8px] bg-[#1e7a3c] text-white text-xs font-semibold"
                  >
                    Perbarui Harga
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "master" && (
        <div className="flex flex-col gap-6 print:hidden">
          <div>
            <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
              Master data pelanggan & karyawan
            </h1>
            <p className="text-sm text-[#5b6b61]">
              Kelola akun operasional perusahaan, atur limit kredit resmi, dan
              status aktif karyawan.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Form Tambah Pelanggan */}
            <form
              onSubmit={handleCreateCustomer}
              className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-3"
            >
              <h2 className="font-heading font-bold text-base">
                Tambah Pelanggan Baru
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Username login"
                  value={newCust.username}
                  onChange={(e) =>
                    setNewCust((p) => ({ ...p, username: e.target.value }))
                  }
                  className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                  required
                />
                <select
                  value={newCust.kategori}
                  onChange={(e) =>
                    setNewCust((p) => ({ ...p, kategori: e.target.value }))
                  }
                  className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs bg-white"
                >
                  <option value="Resto">Resto / Kafe</option>
                  <option value="Industri">Industri / Pabrik</option>
                  <option value="Retail">Retail / Kebab</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Nama Institusi / Toko"
                value={newCust.nama_institusi}
                onChange={(e) =>
                  setNewCust((p) => ({ ...p, nama_institusi: e.target.value }))
                }
                className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Nama Kontak"
                  value={newCust.nama_kontak}
                  onChange={(e) =>
                    setNewCust((p) => ({ ...p, nama_kontak: e.target.value }))
                  }
                  className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                  required
                />
                <input
                  type="text"
                  placeholder="No. Telp / WA"
                  value={newCust.no_telp}
                  onChange={(e) =>
                    setNewCust((p) => ({ ...p, no_telp: e.target.value }))
                  }
                  className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                  required
                />
              </div>
              <input
                type="text"
                placeholder="Alamat Pengiriman Lengkap"
                value={newCust.alamat_pengiriman}
                onChange={(e) =>
                  setNewCust((p) => ({
                    ...p,
                    alamat_pengiriman: e.target.value,
                  }))
                }
                className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                required
              />
              <input
                type="number"
                placeholder="Limit Kredit (Rp)"
                value={newCust.limit_kredit}
                onChange={(e) =>
                  setNewCust((p) => ({ ...p, limit_kredit: e.target.value }))
                }
                className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                required
              />
              <button
                type="submit"
                className="h-[40px] rounded-[8px] bg-[#1e7a3c] text-white text-xs font-semibold"
              >
                Simpan Pelanggan
              </button>
            </form>

            {/* Form Tambah Karyawan */}
            <form
              onSubmit={handleCreateEmployee}
              className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-3"
            >
              <h2 className="font-heading font-bold text-base">
                Tambah Karyawan Baru
              </h2>
              <input
                type="text"
                placeholder="Username login"
                value={newEmp.username}
                onChange={(e) =>
                  setNewEmp((p) => ({ ...p, username: e.target.value }))
                }
                className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                required
              />
              <input
                type="text"
                placeholder="Nama Lengkap Karyawan"
                value={newEmp.nama_karyawan}
                onChange={(e) =>
                  setNewEmp((p) => ({ ...p, nama_karyawan: e.target.value }))
                }
                className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                required
              />
              <select
                value={newEmp.peran_akses}
                onChange={(e) =>
                  setNewEmp((p) => ({ ...p, peran_akses: e.target.value }))
                }
                className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs bg-white"
              >
                <option value="Staf Packing">Staf Packing / Gudang</option>
                <option value="Kepala Gudang">Kepala Gudang</option>
                <option value="Kurir">Kurir</option>
                <option value="Marketing">Marketing</option>
                <option value="Admin">Admin</option>
              </select>
              <input
                type="text"
                placeholder="No. Telp / WA"
                value={newEmp.no_telp}
                onChange={(e) =>
                  setNewEmp((p) => ({ ...p, no_telp: e.target.value }))
                }
                className="h-[40px] px-3 rounded-[8px] border border-[#d9e2db] text-xs"
                required
              />
              <button
                type="submit"
                className="h-[40px] rounded-[8px] bg-[#1e7a3c] text-white text-xs font-semibold mt-auto"
              >
                Simpan Karyawan
              </button>
            </form>
          </div>

          {/* Daftar Pelanggan & Edit Limit Kredit */}
          <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-3">
            <h2 className="font-heading font-bold text-base">
              Atur Limit Kredit Pelanggan
            </h2>
            <div className="divide-y divide-[#d9e2db]">
              {customers.map((c) => (
                <div
                  key={c.id_pelanggan}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-sm">
                      {c.nama_institusi} (@{c.username})
                    </p>
                    <p className="text-[#5b6b61]">
                      Limit saat ini: {formatRupiah(c.limit_kredit)} • Piutang:{" "}
                      {formatRupiah(c.saldo_piutang_aktif)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="500000"
                      placeholder={String(c.limit_kredit)}
                      value={limitEdits[c.id_pelanggan] ?? ""}
                      onChange={(e) =>
                        setLimitEdits((p) => ({
                          ...p,
                          [c.id_pelanggan]: e.target.value,
                        }))
                      }
                      className="h-[36px] w-36 px-2.5 rounded-[8px] border border-[#d9e2db] text-xs"
                    />
                    <button
                      onClick={() => handleUpdateLimit(c.id_pelanggan)}
                      className="h-[36px] px-3 rounded-[8px] bg-[#1e7a3c] text-white font-semibold"
                    >
                      Ubah Limit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Daftar Karyawan */}
          <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-3">
            <h2 className="font-heading font-bold text-base">
              Daftar Karyawan Internal
            </h2>
            <div className="divide-y divide-[#d9e2db]">
              {karyawanList.map((k) => (
                <div
                  key={k.id_karyawan}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold">
                      {k.nama_karyawan} (@{k.username})
                    </p>
                    <p className="text-[#5b6b61]">
                      {k.peran_akses} • {k.no_telp}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      handleToggleKaryawan(k.id_karyawan, k.status_aktif)
                    }
                    className={`px-3 py-1.5 rounded-[8px] font-semibold ${
                      k.status_aktif
                        ? "bg-[#e8f5ec] text-[#1e7a3c]"
                        : "bg-[#fdecec] text-[#d32f2f]"
                    }`}
                  >
                    {k.status_aktif ? "Aktif" : "Nonaktif"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DesktopShell>
  );
}
