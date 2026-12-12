import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const whereClause =
    session.role === "Pelanggan"
      ? { id_pelanggan: session.id }
      : session.role === "Kurir"
      ? {
          OR: [{ id_kurir: session.id }, { status_sistem: "Dikirim" }],
        }
      : {};

  const orders = await prisma.pesananPenjualan.findMany({
    where: whereClause,
    include: {
      pelanggan: {
        select: {
          id_pelanggan: true,
          nama_institusi: true,
          nama_kontak: true,
          alamat_pengiriman: true,
          no_telp: true,
          limit_kredit: true,
          saldo_piutang_aktif: true,
          no_virtual_account: true,
        },
      },
      kurir: {
        select: { id_karyawan: true, nama_karyawan: true, no_telp: true },
      },
      details: {
        include: {
          barang: {
            select: { id_barang: true, nama_sayuran: true, harga_jual_kg: true },
          },
        },
      },
    },
    orderBy: { tgl_pesan: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id_pelanggan =
      session.role === "Pelanggan" ? session.id : Number(body.id_pelanggan);
    const items: Array<{ id_barang: number; qty_order: number }> = Array.isArray(
      body.items
    )
      ? body.items
      : [];
    const metode_bayar = String(body.metode_bayar || "Nota Gantung");

    const validItems = items.filter((i) => Number(i.qty_order) >= 0.5);
    if (!id_pelanggan || validItems.length === 0) {
      return NextResponse.json(
        { error: "Pilih pelanggan dan minimal 1 produk dengan berat >= 0,5 kg." },
        { status: 400 }
      );
    }

    const pelanggan = await prisma.pelanggan.findUnique({
      where: { id_pelanggan },
    });
    if (!pelanggan) {
      return NextResponse.json(
        { error: "Pelanggan tidak ditemukan." },
        { status: 404 }
      );
    }

    const barangList = await prisma.barang.findMany({
      where: { id_barang: { in: validItems.map((i) => Number(i.id_barang)) } },
    });
    const barangMap = new Map(barangList.map((b) => [b.id_barang, b]));

    let totalQty = 0;
    let totalTagihan = 0;
    const detailData: Array<{
      id_barang: number;
      qty_order: number;
      harga_satuan_saat_pesan: number;
      subtotal: number;
    }> = [];

    for (const item of validItems) {
      const b = barangMap.get(Number(item.id_barang));
      if (!b) continue;
      const qty = Number(item.qty_order);
      if (qty > b.stok_sistem_kg) {
        return NextResponse.json(
          {
            error: `Stok ${b.nama_sayuran} tidak mencukupi (tersedia ${b.stok_sistem_kg} kg).`,
          },
          { status: 400 }
        );
      }
      const subtotal = qty * b.harga_jual_kg;
      totalQty += qty;
      totalTagihan += subtotal;
      detailData.push({
        id_barang: b.id_barang,
        qty_order: qty,
        harga_satuan_saat_pesan: b.harga_jual_kg,
        subtotal,
      });
    }

    const sisaLimit = Math.max(
      0,
      pelanggan.limit_kredit - pelanggan.saldo_piutang_aktif
    );
    const exceedsCredit =
      metode_bayar === "Nota Gantung" && totalTagihan > sisaLimit;

    const now = new Date();
    const ymd = `${String(now.getFullYear()).slice(-2)}${String(
      now.getMonth() + 1
    ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    const rand = String(Math.floor(100 + Math.random() * 900));
    const id_pesanan = `RY-${ymd}-${rand}`;

    const defaultKurir = await prisma.karyawan.findFirst({
      where: { peran_akses: "Kurir", status_aktif: true },
    });

    const created = await prisma.$transaction(async (tx) => {
      const order = await tx.pesananPenjualan.create({
        data: {
          id_pesanan,
          id_pelanggan: pelanggan.id_pelanggan,
          id_kurir: exceedsCredit ? null : defaultKurir?.id_karyawan ?? null,
          dibuat_oleh: session.role,
          total_qty_kg: totalQty,
          total_tagihan_jual: totalTagihan,
          metode_bayar,
          status_sistem: exceedsCredit ? "Ditolak" : "Packing FIFO",
          alasan_tolak: exceedsCredit
            ? `Total tagihan ${formatRupiah(
                totalTagihan
              )} melebihi sisa limit kredit aktif (${formatRupiah(sisaLimit)}).`
            : null,
          details: {
            create: detailData,
          },
        },
        include: {
          details: { include: { barang: true } },
          pelanggan: true,
        },
      });

      if (!exceedsCredit && metode_bayar === "Nota Gantung") {
        await tx.pelanggan.update({
          where: { id_pelanggan: pelanggan.id_pelanggan },
          data: {
            saldo_piutang_aktif: { increment: totalTagihan },
          },
        });
      }

      return order;
    });

    return NextResponse.json(
      {
        order: created,
        rejected: exceedsCredit,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json(
      { error: "Gagal membuat pesanan." },
      { status: 500 }
    );
  }
}
