import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const action = String(body.action || "");

    const order = await prisma.pesananPenjualan.findUnique({
      where: { id_pesanan: id },
      include: { details: true },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (action === "confirm_fifo") {
      if (
        !["Staf Packing", "Kepala Gudang", "Admin", "Owner"].includes(
          session.role
        )
      ) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      if (order.status_sistem !== "Packing FIFO") {
        return NextResponse.json(
          { error: "Pesanan tidak dalam status Packing FIFO." },
          { status: 400 }
        );
      }

      const id_kurir = body.id_kurir ? Number(body.id_kurir) : order.id_kurir;

      const updated = await prisma.$transaction(async (tx) => {
        for (const detail of order.details) {
          let remaining = detail.qty_order;
          const lots = await tx.stokLot.findMany({
            where: {
              id_barang: detail.id_barang,
              qty_sisa_kg: { gt: 0 },
              status_lot: { in: ["Tersedia", "Menipis"] },
            },
            orderBy: { tgl_masuk: "asc" },
          });

          const allocatedCodes: string[] = [];

          for (const lot of lots) {
            if (remaining <= 0) break;
            const take = Math.min(lot.qty_sisa_kg, remaining);
            const newSisa = Math.max(0, lot.qty_sisa_kg - take);
            const newStatus =
              newSisa <= 0 ? "Habis" : newSisa <= 15 ? "Menipis" : "Tersedia";

            await tx.stokLot.update({
              where: { id_lot: lot.id_lot },
              data: { qty_sisa_kg: newSisa, status_lot: newStatus },
            });

            await tx.mutasiStok.create({
              data: {
                id_barang: detail.id_barang,
                id_lot: lot.id_lot,
                jenis_mutasi: "Keluar Packing",
                qty_kg: take,
                keterangan: `Alokasi FIFO pesanan ${order.id_pesanan}`,
                petugas: session.nama,
              },
            });

            allocatedCodes.push(`${lot.kode_lot} (${take.toFixed(1)} kg)`);
            remaining -= take;
          }

          await tx.detailPesanan.update({
            where: { id_detail: detail.id_detail },
            data: {
              kode_lot_alokasi: allocatedCodes.join(", ") || "Stok Sistem",
            },
          });

          await tx.barang.update({
            where: { id_barang: detail.id_barang },
            data: { stok_sistem_kg: { decrement: detail.qty_order } },
          });
        }

        return tx.pesananPenjualan.update({
          where: { id_pesanan: order.id_pesanan },
          data: {
            status_sistem: "Dikirim",
            checklist_fifo_ok: true,
            id_kurir,
            tgl_dikirim: new Date(),
          },
          include: {
            pelanggan: true,
            kurir: true,
            details: { include: { barang: true } },
          },
        });
      });

      return NextResponse.json({ order: updated });
    }

    if (action === "complete_delivery") {
      if (!["Kurir", "Admin", "Owner"].includes(session.role)) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      if (order.status_sistem !== "Dikirim") {
        return NextResponse.json(
          { error: "Pesanan belum berstatus Dikirim." },
          { status: 400 }
        );
      }

      const nama_penerima = String(body.nama_penerima || "").trim();
      const bukti_foto_digital = String(body.bukti_foto_digital || "").trim();

      if (!nama_penerima || !bukti_foto_digital) {
        return NextResponse.json(
          { error: "Nama penerima dan foto bukti serah terima wajib diisi." },
          { status: 400 }
        );
      }

      const updated = await prisma.pesananPenjualan.update({
        where: { id_pesanan: order.id_pesanan },
        data: {
          status_sistem: "Selesai",
          nama_penerima,
          bukti_foto_digital,
          tgl_selesai: new Date(),
        },
        include: {
          pelanggan: true,
          kurir: true,
          details: { include: { barang: true } },
        },
      });

      return NextResponse.json({ order: updated });
    }

    if (action === "record_customer_return") {
      if (!["Admin", "Owner"].includes(session.role)) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      const nominal_potongan = Number(body.nominal_potongan || 0);
      const catatan_retur = String(body.catatan_retur || "").trim();

      if (nominal_potongan <= 0 || nominal_potongan > order.total_tagihan_jual) {
        return NextResponse.json(
          { error: "Nominal potongan retur tidak valid." },
          { status: 400 }
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        const resOrder = await tx.pesananPenjualan.update({
          where: { id_pesanan: order.id_pesanan },
          data: {
            nominal_potongan_retur: { increment: nominal_potongan },
            catatan_retur: catatan_retur || "Potongan retur kualitas <5%",
          },
          include: {
            pelanggan: true,
            kurir: true,
            details: { include: { barang: true } },
          },
        });

        if (order.metode_bayar === "Nota Gantung") {
          await tx.pelanggan.update({
            where: { id_pelanggan: order.id_pelanggan },
            data: {
              saldo_piutang_aktif: { decrement: nominal_potongan },
            },
          });
        }

        return resOrder;
      });

      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (error) {
    console.error("Update order error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status pesanan." },
      { status: 500 }
    );
  }
}
