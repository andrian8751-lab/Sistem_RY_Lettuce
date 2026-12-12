"use client";

import React, { useEffect, useState, useCallback } from "react";
import { MobileHeader } from "@/components/ui/MobileHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatRupiah,
  formatKg,
  formatDateTimeId,
  getCreditStatus,
} from "@/lib/format";
import {
  Sprout,
  ClipboardList,
  UserRound,
  Minus,
  Plus,
  ShoppingBag,
  Package,
  Truck,
  CircleCheck,
  CreditCard,
  Copy,
  Check,
  ArrowLeft,
  AlertTriangle,
  Camera,
} from "lucide-react";

interface Barang {
  id_barang: number;
  nama_sayuran: string;
  deskripsi: string;
  harga_jual_kg: number;
  stok_sistem_kg: number;
}

interface PelangganInfo {
  id_pelanggan: number;
  nama_institusi: string;
  nama_kontak: string;
  alamat_pengiriman: string;
  no_telp: string;
  no_virtual_account: string;
  limit_kredit: number;
  saldo_piutang_aktif: number;
}

interface OrderDetail {
  id_detail: number;
  qty_order: number;
  harga_satuan_saat_pesan: number;
  subtotal: number;
  barang: { nama_sayuran: string };
}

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
  kurir?: { nama_karyawan: string; no_telp: string } | null;
  details: OrderDetail[];
}

interface Payment {
  id_pembayaran: number;
  tgl_pembayaran: string;
  nominal_bayar: number;
  metode: string;
  status_bayar: string;
  bukti_transfer_url?: string | null;
  keterangan: string;
}

export default function PelangganPage() {
  const [tab, setTab] = useState<"katalog" | "pesanan" | "akun">("katalog");
  const [confirmStep, setConfirmStep] = useState(false);
  const [barang, setBarang] = useState<Barang[]>([]);
  const [pelanggan, setPelanggan] = useState<PelangganInfo | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [metodeBayar, setMetodeBayar] = useState("Nota Gantung");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [buktiTransferUrl, setBuktiTransferUrl] = useState("");
  const [uploadingBukti, setUploadingBukti] = useState(false);
  const [copiedVa, setCopiedVa] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  const loadData = useCallback(async () => {
    try {
      const [invRes, ordRes, payRes] = await Promise.all([
        fetch("/api/inventory"),
        fetch("/api/orders"),
        fetch("/api/payments"),
      ]);
      if (invRes.ok) {
        const inv = await invRes.json();
        setBarang(inv.barang || []);
      }
      if (ordRes.ok) {
        const ord = await ordRes.json();
        const list = ord.orders || [];
        setOrders(list);
        if (list.length > 0 && !selectedOrder) {
          setSelectedOrder(list[0]);
        }
      }
      if (payRes.ok) {
        const pay = await payRes.json();
        setPelanggan(pay.pelanggan?.[0] || null);
        setPayments(pay.pembayaran || []);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedOrder]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function adjustQty(id: number, delta: number, maxStock: number) {
    setCart((prev) => {
      const cur = prev[id] || 0;
      const next = Math.max(0, Math.min(maxStock, Number((cur + delta).toFixed(1))));
      return { ...prev, [id]: next };
    });
  }

  const cartItems = barang
    .filter((b) => (cart[b.id_barang] || 0) > 0)
    .map((b) => ({
      ...b,
      qty: cart[b.id_barang],
      subtotal: cart[b.id_barang] * b.harga_jual_kg,
    }));

  const totalQty = cartItems.reduce((s, i) => s + i.qty, 0);
  const totalPrice = cartItems.reduce((s, i) => s + i.subtotal, 0);

  async function handleCheckout() {
    if (cartItems.length === 0) return;
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems.map((i) => ({
            id_barang: i.id_barang,
            qty_order: i.qty,
          })),
          metode_bayar: metodeBayar,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ type: "err", msg: data.error || "Gagal membuat pesanan." });
      } else if (data.rejected) {
        setToast({
          type: "err",
          msg: `Pesanan ${data.order.id_pesanan} otomatis DITOLAK: ${data.order.alasan_tolak}`,
        });
        setCart({});
        setConfirmStep(false);
        setSelectedOrder(data.order);
        setTab("pesanan");
        await loadData();
      } else {
        setToast({
          type: "ok",
          msg: `Pesanan ${data.order.id_pesanan} berhasil dibuat dan masuk antrean Packing FIFO!`,
        });
        setCart({});
        setConfirmStep(false);
        setSelectedOrder(data.order);
        setTab("pesanan");
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUploadBukti(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBukti(true);
    setToast(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "transfer");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: d.error } as unknown as {
          type: "ok" | "err";
          msg: string;
        });
      } else {
        setBuktiTransferUrl(d.url);
      }
    } finally {
      setUploadingBukti(false);
    }
  }

  async function handlePayVA(e: React.FormEvent) {
    e.preventDefault();
    const nominal = Number(payAmount);
    if (!nominal || nominal <= 0 || !buktiTransferUrl) return;
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nominal_bayar: nominal,
          metode: "Transfer / VA",
          bukti_transfer_url: buktiTransferUrl,
          keterangan: `Bukti transfer ke VA ${pelanggan?.no_virtual_account}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ type: "err", msg: data.error || "Pembayaran gagal." });
      } else {
        setToast({
          type: "ok",
          msg: `Bukti pembayaran ${formatRupiah(
            nominal
          )} terkirim dan menunggu verifikasi Admin RY Lettuce.`,
        });
        setPayAmount("");
        setBuktiTransferUrl("");
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const creditInfo = pelanggan
    ? getCreditStatus(pelanggan.saldo_piutang_aktif, pelanggan.limit_kredit)
    : null;
  const sisaLimit = pelanggan
    ? Math.max(0, pelanggan.limit_kredit - pelanggan.saldo_piutang_aktif)
    : 0;
  const wouldExceed =
    metodeBayar === "Nota Gantung" && totalPrice > sisaLimit && totalPrice > 0;

  return (
    <div className="min-h-screen bg-[#f6f8f5] flex justify-center">
      <div className="w-full max-w-[440px] min-h-screen bg-[#f6f8f5] border-x border-[#d9e2db] flex flex-col pb-20">
        <MobileHeader
          title={
            tab === "katalog"
              ? confirmStep
                ? "Konfirmasi pesanan"
                : "Katalog segar"
              : tab === "pesanan"
              ? "Lacak pesanan"
              : "Tagihan & akun"
          }
          subtitle={`${pelanggan?.nama_institusi || "Memuat..."} • harga per kg`}
        />

        {toast && (
          <div
            className={`mx-4 mt-3 rounded-[8px] px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
              toast.type === "ok"
                ? "bg-[#e8f5ec] text-[#14532d] border border-[#cdebd6]"
                : "bg-[#fdecec] text-[#d32f2f] border border-[#f5c2c2]"
            }`}
          >
            <span>{toast.msg}</span>
          </div>
        )}

        <div className="flex-1 p-4 flex flex-col gap-3">
          {loading ? (
            <div className="bg-white border border-[#d9e2db] rounded-[12px] p-6 text-center text-sm text-[#5b6b61]">
              Memuat data katalog & akun...
            </div>
          ) : tab === "katalog" && !confirmStep ? (
            <>
              {pelanggan && creditInfo && (
                <div className="bg-white border border-[#d9e2db] rounded-[12px] p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span className="text-[#1a2b20]">Limit kredit</span>
                    <span style={{ color: creditInfo.textColor }}>
                      {creditInfo.ratio}% ({creditInfo.label})
                    </span>
                  </div>
                  <p className="text-xs text-[#1a2b20] tabular-nums">
                    Terpakai {formatRupiah(pelanggan.saldo_piutang_aktif)} /{" "}
                    {formatRupiah(pelanggan.limit_kredit)}
                  </p>
                  <div className="h-2 w-full rounded-[8px] bg-[#f6f8f5] overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${creditInfo.ratio}%`,
                        backgroundColor: creditInfo.barColor,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-[#5b6b61]">
                    Sisa limit tersedia:{" "}
                    <strong className="text-[#1a2b20]">
                      {formatRupiah(sisaLimit)}
                    </strong>
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <h2 className="font-heading font-bold text-lg text-[#1a2b20]">
                  Pilihan hari ini
                </h2>
                <span className="text-xs text-[#5b6b61]">
                  {barang.length} produk
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {barang.map((item) => {
                  const qty = cart[item.id_barang] || 0;
                  const isLettuce = item.nama_sayuran
                    .toLowerCase()
                    .includes("selada");
                  return (
                    <div
                      key={item.id_barang}
                      className={`bg-white rounded-[12px] overflow-hidden flex flex-col border transition-colors ${
                        qty > 0 ? "border-[#1e7a3c]" : "border-[#d9e2db]"
                      }`}
                    >
                      <div
                        className={`h-20 flex items-center justify-center ${
                          isLettuce ? "bg-[#e8f5ec]" : "bg-[#f0f7e6]"
                        }`}
                      >
                        <Sprout
                          className={`h-9 w-9 ${
                            isLettuce ? "text-[#1e7a3c]" : "text-[#4d7c0f]"
                          }`}
                        />
                      </div>
                      <div className="p-3 flex flex-col gap-1.5 flex-1">
                        <p className="font-bold text-sm text-[#1a2b20] leading-snug">
                          {item.nama_sayuran}
                        </p>
                        <p className="text-xs text-[#5b6b61] tabular-nums">
                          Stok {formatKg(item.stok_sistem_kg)}
                        </p>
                        <p className="text-xs font-bold text-[#1a2b20] tabular-nums">
                          {formatRupiah(item.harga_jual_kg)} / kg
                        </p>

                        <div className="mt-auto pt-2">
                          <div className="bg-[#e8f5ec] h-[40px] rounded-[8px] flex items-center justify-between px-1">
                            <button
                              type="button"
                              onClick={() =>
                                adjustQty(
                                  item.id_barang,
                                  -0.5,
                                  item.stok_sistem_kg
                                )
                              }
                              className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-[#cdebd6] text-[#14532d]"
                              aria-label="Kurangi"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="text-xs font-bold text-[#1a2b20] tabular-nums">
                              {formatKg(qty)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                adjustQty(
                                  item.id_barang,
                                  0.5,
                                  item.stok_sistem_kg
                                )
                              }
                              className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-[#cdebd6] text-[#14532d]"
                              aria-label="Tambah"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {totalQty > 0 && (
                <div className="mt-2 bg-white border border-[#1e7a3c] rounded-[12px] p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#5b6b61]">
                      Total muatan ({formatKg(totalQty)})
                    </span>
                    <span className="font-bold text-[#1a2b20] tabular-nums">
                      {formatRupiah(totalPrice)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmStep(true)}
                    className="h-[44px] w-full rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Lanjut Konfirmasi Pesanan</span>
                  </button>
                </div>
              )}
            </>
          ) : tab === "katalog" && confirmStep ? (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setConfirmStep(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e7a3c]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Ubah pilihan katalog</span>
              </button>

              <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-2">
                <p className="font-heading font-bold text-sm text-[#1a2b20]">
                  Alamat Pengiriman
                </p>
                <p className="text-xs font-semibold text-[#1a2b20]">
                  {pelanggan?.nama_institusi}
                </p>
                <p className="text-xs text-[#5b6b61]">
                  {pelanggan?.alamat_pengiriman}
                </p>
              </div>

              <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-2">
                <p className="font-heading font-bold text-sm text-[#1a2b20]">
                  Rincian Barang
                </p>
                {cartItems.map((i) => (
                  <div
                    key={i.id_barang}
                    className="flex items-center justify-between text-xs py-1 border-b border-[#f6f8f5]"
                  >
                    <span>
                      {i.nama_sayuran} • {formatKg(i.qty)}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatRupiah(i.subtotal)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between text-sm font-bold pt-1">
                  <span>Total Tagihan</span>
                  <span className="text-[#1e7a3c] tabular-nums">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-2">
                <p className="font-heading font-bold text-sm text-[#1a2b20]">
                  Metode Pembayaran
                </p>
                {["Nota Gantung", "Virtual Account", "COD"].map((m) => (
                  <label
                    key={m}
                    className={`flex items-center justify-between p-3 rounded-[8px] border text-xs cursor-pointer ${
                      metodeBayar === m
                        ? "border-[#1e7a3c] bg-[#e8f5ec]/50 font-semibold"
                        : "border-[#d9e2db]"
                    }`}
                  >
                    <span>{m}</span>
                    <input
                      type="radio"
                      name="metode"
                      checked={metodeBayar === m}
                      onChange={() => setMetodeBayar(m)}
                      className="accent-[#1e7a3c]"
                    />
                  </label>
                ))}
              </div>

              {wouldExceed && (
                <div className="bg-[#fef3c7] border border-[#f59e0b]/40 rounded-[8px] p-3 text-xs text-[#92400e] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Melebihi Sisa Limit Kredit</p>
                    <p>
                      Total {formatRupiah(totalPrice)} melebihi sisa limit{" "}
                      {formatRupiah(sisaLimit)}. Jika tetap dikirim dengan Nota
                      Gantung, sistem akan otomatis menolak pesanan.
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleCheckout}
                className="h-[44px] w-full rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>{submitting ? "Memproses..." : "Kirim Pesanan"}</span>
              </button>
            </div>
          ) : tab === "pesanan" ? (
            <div className="flex flex-col gap-3">
              {orders.length === 0 ? (
                <div className="bg-white border border-[#d9e2db] rounded-[12px] p-6 text-center text-xs text-[#5b6b61]">
                  Belum ada pesanan.
                </div>
              ) : (
                <>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {orders.map((o) => (
                      <button
                        key={o.id_pesanan}
                        onClick={() => setSelectedOrder(o)}
                        className={`px-3 py-2 rounded-[8px] text-xs font-semibold whitespace-nowrap border ${
                          selectedOrder?.id_pesanan === o.id_pesanan
                            ? "bg-[#14532d] text-white border-[#14532d]"
                            : "bg-white text-[#1a2b20] border-[#d9e2db]"
                        }`}
                      >
                        {o.id_pesanan}
                      </button>
                    ))}
                  </div>

                  {selectedOrder && (
                    <>
                      <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-[#1a2b20]">
                            {selectedOrder.id_pesanan}
                          </span>
                          <StatusBadge status={selectedOrder.status_sistem} />
                        </div>
                        <p className="text-xs text-[#5b6b61]">
                          Dipesan {formatDateTimeId(selectedOrder.tgl_pesan)} •{" "}
                          {selectedOrder.metode_bayar}
                        </p>
                        {selectedOrder.alasan_tolak && (
                          <div className="mt-1 rounded-[8px] bg-[#fdecec] p-2.5 text-xs text-[#d32f2f]">
                            <strong>Alasan Ditolak:</strong>{" "}
                            {selectedOrder.alasan_tolak}
                          </div>
                        )}
                      </div>

                      {selectedOrder.status_sistem !== "Ditolak" && (
                        <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-3">
                          <p className="font-heading font-bold text-sm text-[#1a2b20]">
                            Perjalanan pesanan
                          </p>
                          {[
                            {
                              label: "Packing FIFO",
                              desc: "Gudang mengalokasikan lot segar tertua",
                              icon: Package,
                              done: true,
                            },
                            {
                              label: "Dikirim",
                              desc: selectedOrder.kurir
                                ? `Kurir: ${selectedOrder.kurir.nama_karyawan}`
                                : "Menunggu armada pengiriman",
                              icon: Truck,
                              done:
                                selectedOrder.status_sistem === "Dikirim" ||
                                selectedOrder.status_sistem === "Selesai",
                            },
                            {
                              label: "Selesai",
                              desc: selectedOrder.nama_penerima
                                ? `Diterima oleh ${selectedOrder.nama_penerima}`
                                : "Menunggu konfirmasi serah terima",
                              icon: CircleCheck,
                              done: selectedOrder.status_sistem === "Selesai",
                            },
                          ].map((step, idx) => {
                            const Icon = step.icon;
                            return (
                              <div key={idx} className="flex items-start gap-3">
                                <div
                                  className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                                    step.done
                                      ? "bg-[#e8f5ec] text-[#1e7a3c]"
                                      : "bg-[#f6f8f5] text-[#5b6b61]"
                                  }`}
                                >
                                  <Icon className="h-4 w-4" />
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-[#1a2b20]">
                                    {step.label}
                                  </p>
                                  <p className="text-xs text-[#5b6b61]">
                                    {step.desc}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-1.5">
                        {selectedOrder.details.map((d) => (
                          <div
                            key={d.id_detail}
                            className="flex items-center justify-between text-xs"
                          >
                            <span>
                              {d.barang.nama_sayuran} • {formatKg(d.qty_order)}
                            </span>
                            <span className="tabular-nums">
                              {formatRupiah(d.subtotal)}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between text-sm font-bold pt-2 border-t border-[#d9e2db] mt-1">
                          <span>Total Tagihan</span>
                          <span className="tabular-nums">
                            {formatRupiah(selectedOrder.total_tagihan_jual)}
                          </span>
                        </div>
                      </div>

                      {selectedOrder.bukti_foto_digital && (
                        <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-2">
                          <p className="text-xs font-bold text-[#1a2b20]">
                            Bukti Serah Terima (POD)
                          </p>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={selectedOrder.bukti_foto_digital}
                            alt="Bukti serah terima"
                            className="w-full h-44 object-cover rounded-[8px] border border-[#d9e2db]"
                          />
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {pelanggan && (
                <>
                  <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#5b6b61]">
                        Virtual Account / Rekening Tujuan
                      </span>
                      <CreditCard className="h-4 w-4 text-[#1e7a3c]" />
                    </div>
                    <div className="flex items-center justify-between bg-[#f6f8f5] px-3 py-2.5 rounded-[8px]">
                      <span className="font-mono font-bold text-base text-[#14532d]">
                        {pelanggan.no_virtual_account}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            pelanggan.no_virtual_account
                          );
                          setCopiedVa(true);
                          setTimeout(() => setCopiedVa(false), 1500);
                        }}
                        className="text-xs font-semibold text-[#1e7a3c] flex items-center gap-1"
                      >
                        {copiedVa ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedVa ? "Tersalin" : "Salin"}</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-[#5b6b61]">
                        Saldo Piutang Aktif:
                      </span>
                      <span className="font-bold text-[#d32f2f] tabular-nums">
                        {formatRupiah(pelanggan.saldo_piutang_aktif)}
                      </span>
                    </div>
                  </div>

                  <form
                    onSubmit={handlePayVA}
                    className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-3"
                  >
                    <p className="font-heading font-bold text-sm text-[#1a2b20]">
                      Konfirmasi Transfer Pembayaran
                    </p>
                    <input
                      type="number"
                      min="1000"
                      step="1000"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder="Masukkan nominal transfer (Rp)"
                      className="h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                      required
                    />
                    {pelanggan.saldo_piutang_aktif > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPayAmount(String(pelanggan.saldo_piutang_aktif))
                        }
                        className="self-start px-3 py-1.5 rounded-[8px] bg-[#e8f5ec] text-[#1e7a3c] text-xs font-semibold"
                      >
                        Lunasi Semua ({formatRupiah(pelanggan.saldo_piutang_aktif)})
                      </button>
                    )}

                    <label className="border-2 border-dashed border-[#d9e2db] hover:border-[#1e7a3c] rounded-[8px] p-3 flex items-center gap-3 cursor-pointer">
                      <div className="h-12 w-12 rounded-[8px] bg-[#e8f5ec] flex items-center justify-center shrink-0 overflow-hidden">
                        {buktiTransferUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={buktiTransferUrl}
                            alt="Bukti transfer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Camera className="h-5 w-5 text-[#1e7a3c]" />
                        )}
                      </div>
                      <div className="text-xs">
                        <p className="font-semibold text-[#1a2b20]">
                          {uploadingBukti
                            ? "Mengunggah bukti..."
                            : buktiTransferUrl
                            ? "Bukti transfer terunggah"
                            : "Unggah foto bukti transfer (Wajib)"}
                        </p>
                        <p className="text-[#5b6b61]">JPG/PNG/WEBP maks 5 MB</p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadBukti}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={submitting || uploadingBukti || !buktiTransferUrl}
                      className="h-[44px] w-full rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white font-semibold text-sm disabled:opacity-50"
                    >
                      {submitting ? "Mengirim..." : "Kirim Bukti Pembayaran"}
                    </button>
                  </form>

                  <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-2">
                    <p className="font-heading font-bold text-sm text-[#1a2b20]">
                      Riwayat Pembayaran
                    </p>
                    {payments.length === 0 ? (
                      <p className="text-xs text-[#5b6b61]">
                        Belum ada riwayat pembayaran.
                      </p>
                    ) : (
                      payments.map((p) => (
                        <div
                          key={p.id_pembayaran}
                          className="flex items-center justify-between py-2 border-b border-[#f6f8f5] last:border-0 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#1a2b20]">
                              {p.metode}
                            </p>
                            <p className="text-[#5b6b61]">
                              {formatDateTimeId(p.tgl_pembayaran)} •{" "}
                              <span className="font-medium">{p.status_bayar}</span>
                            </p>
                          </div>
                          <span className="font-bold text-[#1e7a3c] tabular-nums">
                            +{formatRupiah(p.nominal_bayar)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <nav className="fixed bottom-0 w-full max-w-[440px] bg-white border-t border-[#d9e2db] h-16 grid grid-cols-3 items-center">
          {[
            { id: "katalog" as const, label: "Katalog", icon: Sprout },
            { id: "pesanan" as const, label: "Pesanan", icon: ClipboardList },
            { id: "akun" as const, label: "Akun", icon: UserRound },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setConfirmStep(false);
                }}
                className={`flex flex-col items-center justify-center gap-1 h-full text-xs ${
                  active
                    ? "text-[#1e7a3c] font-bold"
                    : "text-[#5b6b61] font-medium"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
