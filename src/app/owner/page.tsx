"use client";

import React, { useEffect, useState } from "react";
import { DesktopShell, NavItem } from "@/components/ui/DesktopShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatKg, getCreditStatus } from "@/lib/format";
import {
  Wallet,
  TrendingUp,
  AlertTriangle,
  Package,
  Download,
} from "lucide-react";

const NAV_ITEMS: NavItem[] = [
  { id: "ringkasan", label: "Ringkasan Bisnis", icon: "chart" },
];

export default function OwnerPage() {
  const [tab, setTab] = useState("ringkasan");
  const [orders, setOrders] = useState<
    Array<{
      id_pesanan: string;
      tgl_pesan: string;
      total_qty_kg: number;
      total_tagihan_jual: number;
      metode_bayar: string;
      status_sistem: string;
      pelanggan: { nama_institusi: string };
    }>
  >([]);
  const [customers, setCustomers] = useState<
    Array<{
      id_pelanggan: number;
      nama_institusi: string;
      limit_kredit: number;
      saldo_piutang_aktif: number;
    }>
  >([]);
  const [barang, setBarang] = useState<
    Array<{
      id_barang: number;
      nama_sayuran: string;
      stok_sistem_kg: number;
      stok_rusak_kg: number;
    }>
  >([]);
  const [penerimaan, setPenerimaan] = useState<
    Array<{ total_tagihan_beli: number }>
  >([]);

  useEffect(() => {
    async function load() {
      const [o, p, i, pr] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/payments"),
        fetch("/api/inventory"),
        fetch("/api/procurement"),
      ]);
      if (o.ok) setOrders((await o.json()).orders || []);
      if (p.ok) setCustomers((await p.json()).pelanggan || []);
      if (i.ok) setBarang((await i.json()).barang || []);
      if (pr.ok) setPenerimaan((await pr.json()).penerimaan || []);
    }
    load();
  }, []);

  function exportSummaryCsv() {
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
    a.download = `ry-lettuce-laporan-owner-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const validOrders = orders.filter((o) => o.status_sistem !== "Ditolak");
  const totalOmzet = validOrders.reduce((s, o) => s + o.total_tagihan_jual, 0);
  const totalPembelian = penerimaan.reduce(
    (s, p) => s + p.total_tagihan_beli,
    0
  );
  const totalPiutang = customers.reduce(
    (s, c) => s + c.saldo_piutang_aktif,
    0
  );
  const totalStok = barang.reduce((s, b) => s + b.stok_sistem_kg, 0);
  const totalRusak = barang.reduce((s, b) => s + b.stok_rusak_kg, 0);
  const rasioRusak =
    totalStok + totalRusak > 0
      ? ((totalRusak / (totalStok + totalRusak)) * 100).toFixed(1)
      : "0.0";

  return (
    <DesktopShell
      userName="Owner"
      userRole="Owner"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading font-bold text-2xl text-[#1a2b20]">
              Ringkasan bisnis RY Lettuce
            </h1>
            <p className="text-sm text-[#5b6b61]">
              Dasbor eksekutif arus kas penjualan, pembelian Lembang, piutang
              nota gantung, dan rasio kerusakan stok.
            </p>
          </div>
          <button
            onClick={exportSummaryCsv}
            className="h-[40px] px-4 rounded-[8px] border border-[#1e7a3c] text-[#1e7a3c] hover:bg-[#e8f5ec] text-xs font-semibold flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            <span>Ekspor Laporan CSV</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5">
            <div className="flex items-center justify-between text-xs text-[#5b6b61]">
              <span>Omzet Penjualan Aktif</span>
              <TrendingUp className="h-4 w-4 text-[#1e7a3c]" />
            </div>
            <p className="font-heading font-bold text-2xl text-[#14532d] mt-2 tabular-nums">
              {formatRupiah(totalOmzet)}
            </p>
            <p className="text-xs text-[#5b6b61] mt-1">
              Dari {validOrders.length} transaksi valid
            </p>
          </div>

          <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5">
            <div className="flex items-center justify-between text-xs text-[#5b6b61]">
              <span>Belanja Pasokan Lembang</span>
              <Package className="h-4 w-4 text-[#1976d2]" />
            </div>
            <p className="font-heading font-bold text-2xl text-[#1a2b20] mt-2 tabular-nums">
              {formatRupiah(totalPembelian)}
            </p>
            <p className="text-xs text-[#5b6b61] mt-1">
              Berdasarkan berat layak terima
            </p>
          </div>

          <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5">
            <div className="flex items-center justify-between text-xs text-[#5b6b61]">
              <span>Total Piutang (Nota Gantung)</span>
              <Wallet className="h-4 w-4 text-[#f59e0b]" />
            </div>
            <p className="font-heading font-bold text-2xl text-[#92400e] mt-2 tabular-nums">
              {formatRupiah(totalPiutang)}
            </p>
            <p className="text-xs text-[#5b6b61] mt-1">
              Tersebar di {customers.length} pelanggan B2B
            </p>
          </div>

          <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5">
            <div className="flex items-center justify-between text-xs text-[#5b6b61]">
              <span>Rasio Kerusakan Stok</span>
              <AlertTriangle className="h-4 w-4 text-[#d32f2f]" />
            </div>
            <p className="font-heading font-bold text-2xl text-[#d32f2f] mt-2 tabular-nums">
              {rasioRusak}%
            </p>
            <p className="text-xs text-[#5b6b61] mt-1">
              {formatKg(totalRusak)} rusak dari {formatKg(totalStok + totalRusak)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-3">
            <h2 className="font-heading font-bold text-base">
              Eksposur Limit Kredit Pelanggan
            </h2>
            {customers.map((c) => {
              const info = getCreditStatus(
                c.saldo_piutang_aktif,
                c.limit_kredit
              );
              return (
                <div key={c.id_pelanggan} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{c.nama_institusi}</span>
                    <span className="tabular-nums">
                      {formatRupiah(c.saldo_piutang_aktif)} /{" "}
                      {formatRupiah(c.limit_kredit)} ({info.ratio}%)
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
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5 flex flex-col gap-3">
            <h2 className="font-heading font-bold text-base">
              Pesanan Terbaru
            </h2>
            {orders.slice(0, 5).map((o) => (
              <div
                key={o.id_pesanan}
                className="flex items-center justify-between text-xs py-2 border-b border-[#f6f8f5] last:border-0"
              >
                <div>
                  <p className="font-bold">
                    {o.id_pesanan} • {o.pelanggan.nama_institusi}
                  </p>
                  <p className="text-[#5b6b61]">
                    {formatKg(o.total_qty_kg)} •{" "}
                    {formatRupiah(o.total_tagihan_jual)}
                  </p>
                </div>
                <StatusBadge status={o.status_sistem} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </DesktopShell>
  );
}
