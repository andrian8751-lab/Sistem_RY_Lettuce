"use client";

import React, { useEffect, useState, useCallback } from "react";
import { MobileHeader } from "@/components/ui/MobileHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatKg, formatDateTimeId } from "@/lib/format";
import {
  Phone,
  Camera,
  Check,
  MapPin,
  ArrowLeft,
  Truck,
  CheckCircle2,
} from "lucide-react";

interface Order {
  id_pesanan: string;
  tgl_pesan: string;
  total_qty_kg: number;
  total_tagihan_jual: number;
  metode_bayar: string;
  status_sistem: string;
  nama_penerima?: string | null;
  bukti_foto_digital?: string | null;
  pelanggan: {
    nama_institusi: string;
    nama_kontak: string;
    alamat_pengiriman: string;
    no_telp: string;
  };
  details: Array<{
    id_detail: number;
    qty_order: number;
    subtotal: number;
    barang: { nama_sayuran: string };
  }>;
}

export default function KurirPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [kurirName, setKurirName] = useState("Tim Pengantaran");
  const [selected, setSelected] = useState<Order | null>(null);
  const [namaPenerima, setNamaPenerima] = useState("");
  const [fotoUrl, setFotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadOrders = useCallback(async () => {
    try {
      const [ordRes, meRes] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/auth/me"),
      ]);
      if (ordRes.ok) {
        const data = await ordRes.json();
        setOrders(data.orders || []);
      }
      if (meRes.ok) {
        const me = await meRes.json();
        if (me.user?.nama) setKurirName(me.user.nama);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setMsg({ type: "err", text: "Ukuran foto maksimal 5 MB." });
      return;
    }
    setUploading(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "pod");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Gagal mengunggah foto." });
      } else {
        setFotoUrl(data.url);
      }
    } catch {
      setMsg({ type: "err", text: "Gagal terhubung saat unggah foto." });
    } finally {
      setUploading(false);
    }
  }

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/orders/${selected.id_pesanan}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_delivery",
          nama_penerima: namaPenerima,
          bukti_foto_digital: fotoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Gagal menyelesaikan." });
      } else {
        setMsg({
          type: "ok",
          text: `Pengiriman ${selected.id_pesanan} selesai! Bukti POD tersimpan.`,
        });
        setSelected(null);
        setNamaPenerima("");
        setFotoUrl("");
        await loadOrders();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const activeDeliveries = orders.filter((o) => o.status_sistem === "Dikirim");
  const doneDeliveries = orders.filter((o) => o.status_sistem === "Selesai");

  return (
    <div className="min-h-screen bg-[#f6f8f5] flex justify-center">
      <div className="w-full max-w-[440px] min-h-screen bg-[#f6f8f5] border-x border-[#d9e2db] flex flex-col">
        <MobileHeader
          title={selected ? "Detail pengiriman" : "Daftar pengiriman"}
          subtitle={`${kurirName} • Armada RY Lettuce`}
        />

        {msg && (
          <div
            className={`mx-4 mt-3 rounded-[8px] px-3.5 py-2.5 text-xs font-medium ${
              msg.type === "ok"
                ? "bg-[#e8f5ec] text-[#14532d]"
                : "bg-[#fdecec] text-[#d32f2f]"
            }`}
          >
            {msg.text}
          </div>
        )}

        <div className="flex-1 p-4 flex flex-col gap-3">
          {loading ? (
            <div className="bg-white border border-[#d9e2db] rounded-[12px] p-6 text-center text-sm text-[#5b6b61]">
              Memuat daftar pengiriman...
            </div>
          ) : selected ? (
            <form onSubmit={handleComplete} className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e7a3c]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali ke daftar pengiriman</span>
              </button>

              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#1a2b20]">
                  {selected.id_pesanan}
                </span>
                <StatusBadge status={selected.status_sistem} />
              </div>

              <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-2">
                <h2 className="font-heading font-bold text-base text-[#1a2b20]">
                  {selected.pelanggan.nama_institusi}
                </h2>
                <div className="flex items-start gap-2 text-xs text-[#5b6b61]">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[#1e7a3c]" />
                  <span>{selected.pelanggan.alamat_pengiriman}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#1a2b20]">
                  <Phone className="h-4 w-4 shrink-0 text-[#1e7a3c]" />
                  <span>
                    {selected.pelanggan.nama_kontak} •{" "}
                    {selected.pelanggan.no_telp}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-[#d9e2db] rounded-[12px] p-3.5 flex flex-col gap-1.5">
                {selected.details.map((d) => (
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
                  <span>Total ({selected.metode_bayar})</span>
                  <span className="tabular-nums">
                    {formatRupiah(selected.total_tagihan_jual)}
                  </span>
                </div>
              </div>

              {selected.status_sistem === "Dikirim" && (
                <>
                  <div className="bg-white border border-[#d9e2db] rounded-[12px] p-4 flex flex-col gap-3">
                    <label className="text-xs font-bold text-[#1a2b20]">
                      Foto Bukti Serah Terima (Wajib)
                    </label>
                    <label className="border-2 border-dashed border-[#d9e2db] hover:border-[#1e7a3c] rounded-[8px] p-4 flex items-center gap-3 cursor-pointer">
                      <div className="h-14 w-14 rounded-[8px] bg-[#e8f5ec] flex items-center justify-center shrink-0 overflow-hidden">
                        {fotoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={fotoUrl}
                            alt="Preview POD"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Camera className="h-6 w-6 text-[#1e7a3c]" />
                        )}
                      </div>
                      <div className="text-xs">
                        <p className="font-semibold text-[#1a2b20]">
                          {uploading
                            ? "Mengunggah foto..."
                            : fotoUrl
                            ? "Foto bukti terunggah"
                            : "Ambil / pilih foto bukti terima"}
                        </p>
                        <p className="text-[#5b6b61]">
                          JPG/PNG/WEBP maksimal 5 MB
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>

                    <div>
                      <label className="block text-xs font-bold text-[#1a2b20] mb-1">
                        Nama Penerima di Lokasi
                      </label>
                      <input
                        type="text"
                        value={namaPenerima}
                        onChange={(e) => setNamaPenerima(e.target.value)}
                        placeholder={selected.pelanggan.nama_kontak}
                        className="w-full h-[44px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || uploading || !fotoUrl || !namaPenerima}
                    className="h-[44px] w-full rounded-[8px] bg-[#1e7a3c] hover:bg-[#14532d] text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    <span>
                      {submitting ? "Menyimpan..." : "Selesaikan pengiriman"}
                    </span>
                  </button>
                </>
              )}
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-heading font-bold text-base text-[#1a2b20] flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[#1976d2]" />
                  <span>Perlu Diantar ({activeDeliveries.length})</span>
                </h2>
              </div>

              {activeDeliveries.length === 0 ? (
                <div className="bg-white border border-[#d9e2db] rounded-[12px] p-5 text-center text-xs text-[#5b6b61]">
                  Semua pengiriman aktif sudah selesai.
                </div>
              ) : (
                activeDeliveries.map((o) => (
                  <button
                    key={o.id_pesanan}
                    onClick={() => {
                      setSelected(o);
                      setNamaPenerima(o.pelanggan.nama_kontak);
                      setFotoUrl("");
                    }}
                    className="text-left bg-white border border-[#d9e2db] hover:border-[#1e7a3c] rounded-[12px] p-4 flex flex-col gap-2 transition-colors"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-bold text-xs text-[#1a2b20]">
                        {o.id_pesanan}
                      </span>
                      <StatusBadge status={o.status_sistem} />
                    </div>
                    <p className="font-heading font-bold text-sm text-[#1a2b20]">
                      {o.pelanggan.nama_institusi}
                    </p>
                    <p className="text-xs text-[#5b6b61] line-clamp-2">
                      {o.pelanggan.alamat_pengiriman}
                    </p>
                    <div className="flex items-center justify-between text-xs font-semibold text-[#1e7a3c] pt-1">
                      <span>{formatKg(o.total_qty_kg)}</span>
                      <span>Buka & Unggah POD →</span>
                    </div>
                  </button>
                ))
              )}

              {doneDeliveries.length > 0 && (
                <>
                  <h2 className="font-heading font-bold text-base text-[#1a2b20] flex items-center gap-1.5 pt-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1e7a3c]" />
                    <span>Selesai ({doneDeliveries.length})</span>
                  </h2>
                  {doneDeliveries.map((o) => (
                    <div
                      key={o.id_pesanan}
                      className="bg-white border border-[#d9e2db] rounded-[12px] p-3.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#1a2b20]">
                          {o.id_pesanan} • {o.pelanggan.nama_institusi}
                        </p>
                        <p className="text-[#5b6b61]">
                          Diterima: {o.nama_penerima} •{" "}
                          {formatDateTimeId(o.tgl_pesan)}
                        </p>
                      </div>
                      <StatusBadge status={o.status_sistem} />
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
