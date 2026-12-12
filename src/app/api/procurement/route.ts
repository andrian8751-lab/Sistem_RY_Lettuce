import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "Pelanggan" || session.role === "Kurir") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const wherePo = session.role === "Pemasok" ? { id_pemasok: session.id } : {};

  const [pengadaan, penerimaan, pemasok, barang] = await Promise.all([
    prisma.pengadaanPasokan.findMany({
      where: wherePo,
      include: { pemasok: true, barang: true },
      orderBy: { tgl_pesan: "desc" },
    }),
    prisma.penerimaanPasokan.findMany({
      include: { pemasok: true, barang: true, po: true },
      orderBy: { tgl_terima: "desc" },
    }),
    prisma.pemasok.findMany({
      select: {
        id_pemasok: true,
        nama_pemasok: true,
        kategori_pemasok: true,
        alamat_pemasok: true,
        no_telp: true,
      },
    }),
    prisma.barang.findMany(),
  ]);

  return NextResponse.json({ pengadaan, penerimaan, pemasok, barang });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action || "");

    if (action === "create_po") {
      if (!["Admin", "Owner"].includes(session.role)) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      const id_pemasok = Number(body.id_pemasok);
      const id_barang = Number(body.id_barang);
      const qty_pesan_kg = Number(body.qty_pesan_kg);
      const catatan = String(body.catatan || "").trim();

      const barang = await prisma.barang.findUnique({ where: { id_barang } });
      if (!barang || !id_pemasok || qty_pesan_kg <= 0) {
        return NextResponse.json(
          { error: "Data pengadaan pasokan tidak valid." },
          { status: 400 }
        );
      }

      const now = new Date();
      const ymd = `${String(now.getFullYear()).slice(-2)}${String(
        now.getMonth() + 1
      ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
      const id_po = `PO-${ymd}-${Math.floor(100 + Math.random() * 900)}`;

      const po = await prisma.pengadaanPasokan.create({
        data: {
          id_po,
          id_pemasok,
          id_barang,
          qty_pesan_kg,
          harga_beli_kg: barang.harga_beli_kg,
          tgl_estimasi_tiba: body.tgl_estimasi_tiba
            ? new Date(body.tgl_estimasi_tiba)
            : new Date(now.getTime() + 24 * 60 * 60 * 1000),
          status_po: "Menunggu Konfirmasi",
          catatan: catatan || null,
        },
        include: { pemasok: true, barang: true },
      });

      return NextResponse.json({ po }, { status: 201 });
    }

    if (action === "update_po_status") {
      if (!["Pemasok", "Admin", "Owner"].includes(session.role)) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      const id_po = String(body.id_po || "");
      const status_po = String(body.status_po || "");
      const allowed = ["Disetujui Pemasok", "Dalam Pengiriman", "Ditolak"];
      if (!allowed.includes(status_po)) {
        return NextResponse.json(
          { error: "Status PO tidak valid." },
          { status: 400 }
        );
      }

      if (session.role === "Pemasok") {
        const existing = await prisma.pengadaanPasokan.findUnique({
          where: { id_po },
        });
        if (!existing || existing.id_pemasok !== session.id) {
          return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
        }
      }

      const po = await prisma.pengadaanPasokan.update({
        where: { id_po },
        data: { status_po },
        include: { pemasok: true, barang: true },
      });

      return NextResponse.json({ po });
    }

    if (action === "receive_inspection") {
      if (
        !["Staf Packing", "Kepala Gudang", "Admin", "Owner"].includes(
          session.role
        )
      ) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      const id_po = body.id_po ? String(body.id_po) : null;
      const id_pemasok = Number(body.id_pemasok);
      const id_barang = Number(body.id_barang);
      const qty_aktual_scan = Number(body.qty_aktual_scan);
      const qty_retur_rusak = Number(body.qty_retur_rusak || 0);
      const catatan_inspeksi = String(body.catatan_inspeksi || "").trim();

      if (
        qty_aktual_scan <= 0 ||
        qty_retur_rusak < 0 ||
        qty_retur_rusak > qty_aktual_scan
      ) {
        return NextResponse.json(
          { error: "Angka timbang/scan dan retur rusak tidak valid." },
          { status: 400 }
        );
      }

      const barang = await prisma.barang.findUnique({ where: { id_barang } });
      if (!barang) {
        return NextResponse.json(
          { error: "Barang tidak ditemukan." },
          { status: 404 }
        );
      }

      const qty_layak = qty_aktual_scan - qty_retur_rusak;
      const total_tagihan_beli = qty_layak * barang.harga_beli_kg;

      const now = new Date();
      const ymd = `${String(now.getFullYear()).slice(-2)}${String(
        now.getMonth() + 1
      ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
      const prefix = barang.nama_sayuran.toLowerCase().includes("selada")
        ? "S"
        : "K";
      const kode_lot = `${prefix}-${ymd}-${String(
        Math.floor(10 + Math.random() * 89)
      )}`;

      const result = await prisma.$transaction(async (tx) => {
        const penerimaan = await tx.penerimaanPasokan.create({
          data: {
            id_po,
            id_pemasok,
            id_barang,
            qty_aktual_scan,
            qty_retur_rusak,
            qty_layak,
            total_tagihan_beli,
            petugas_nama: session.nama,
            catatan_inspeksi: catatan_inspeksi || null,
          },
        });

        const lot = await tx.stokLot.create({
          data: {
            kode_lot,
            id_barang,
            id_penerimaan: penerimaan.id_penerimaan,
            tgl_panen: now,
            tgl_masuk: now,
            tgl_batas_layak: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
            qty_awal_kg: qty_layak,
            qty_sisa_kg: qty_layak,
            status_lot: qty_layak > 0 ? "Tersedia" : "Habis",
          },
        });

        await tx.barang.update({
          where: { id_barang },
          data: {
            stok_sistem_kg: { increment: qty_layak },
            stok_rusak_kg: { increment: qty_retur_rusak },
          },
        });

        await tx.mutasiStok.create({
          data: {
            id_barang,
            id_lot: lot.id_lot,
            jenis_mutasi: "Masuk",
            qty_kg: qty_layak,
            keterangan: `Penerimaan & QC ${
              id_po ? `(${id_po})` : "langsung"
            } -> Lot ${kode_lot}`,
            petugas: session.nama,
          },
        });

        if (qty_retur_rusak > 0) {
          await tx.mutasiStok.create({
            data: {
              id_barang,
              id_lot: lot.id_lot,
              jenis_mutasi: "Retur Pemasok",
              qty_kg: qty_retur_rusak,
              keterangan: `Sortir rusak saat penerimaan (${
                catatan_inspeksi || "QC awal"
              })`,
              petugas: session.nama,
            },
          });
        }

        if (id_po) {
          await tx.pengadaanPasokan.update({
            where: { id_po },
            data: { status_po: "Diterima" },
          });
        }

        return { penerimaan, lot };
      });

      return NextResponse.json(result, { status: 201 });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (error) {
    console.error("Procurement error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pengadaan/penerimaan." },
      { status: 500 }
    );
  }
}
