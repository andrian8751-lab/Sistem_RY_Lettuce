import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [barang, lots, mutasi] = await Promise.all([
    prisma.barang.findMany({ orderBy: { id_barang: "asc" } }),
    prisma.stokLot.findMany({
      include: { barang: true },
      orderBy: { tgl_masuk: "asc" },
    }),
    prisma.mutasiStok.findMany({
      include: { barang: true, lot: true },
      orderBy: { tgl_mutasi: "desc" },
      take: 50,
    }),
  ]);

  return NextResponse.json({ barang, lots, mutasi });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action || "");

    if (action === "update_price") {
      if (!["Admin", "Owner"].includes(session.role)) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      const id_barang = Number(body.id_barang);
      const harga_jual_kg = Number(body.harga_jual_kg);
      if (!id_barang || harga_jual_kg <= 0) {
        return NextResponse.json(
          { error: "Harga jual tidak valid." },
          { status: 400 }
        );
      }
      const updated = await prisma.barang.update({
        where: { id_barang },
        data: { harga_jual_kg },
      });
      return NextResponse.json({ barang: updated });
    }

    if (action === "adjust_lot") {
      if (!["Kepala Gudang", "Staf Packing", "Admin", "Owner"].includes(session.role)) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      const id_lot = Number(body.id_lot);
      const qty_rusak = Number(body.qty_rusak);
      const keterangan = String(body.keterangan || "Sortir rusak/layu gudang");

      const lot = await prisma.stokLot.findUnique({ where: { id_lot } });
      if (!lot || qty_rusak <= 0 || qty_rusak > lot.qty_sisa_kg) {
        return NextResponse.json(
          { error: "Jumlah penyesuaian lot tidak valid." },
          { status: 400 }
        );
      }

      const newSisa = Math.max(0, lot.qty_sisa_kg - qty_rusak);
      const result = await prisma.$transaction(async (tx) => {
        const updatedLot = await tx.stokLot.update({
          where: { id_lot },
          data: {
            qty_sisa_kg: newSisa,
            status_lot:
              newSisa <= 0 ? "Habis" : newSisa <= 15 ? "Menipis" : "Tersedia",
          },
        });

        await tx.barang.update({
          where: { id_barang: lot.id_barang },
          data: {
            stok_sistem_kg: { decrement: qty_rusak },
            stok_rusak_kg: { increment: qty_rusak },
          },
        });

        await tx.mutasiStok.create({
          data: {
            id_barang: lot.id_barang,
            id_lot: lot.id_lot,
            jenis_mutasi: "Rusak/Busuk",
            qty_kg: qty_rusak,
            keterangan,
            petugas: session.nama,
          },
        });

        return updatedLot;
      });

      return NextResponse.json({ lot: result });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (error) {
    console.error("Inventory error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui persediaan." },
      { status: 500 }
    );
  }
}
