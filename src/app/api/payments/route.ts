import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const wherePelanggan =
    session.role === "Pelanggan" ? { id_pelanggan: session.id } : {};

  const [pelanggan, pembayaran] = await Promise.all([
    prisma.pelanggan.findMany({
      where: wherePelanggan,
      select: {
        id_pelanggan: true,
        username: true,
        nama_institusi: true,
        nama_kontak: true,
        kategori: true,
        alamat_pengiriman: true,
        no_telp: true,
        no_virtual_account: true,
        limit_kredit: true,
        saldo_piutang_aktif: true,
      },
      orderBy: { saldo_piutang_aktif: "desc" },
    }),
    prisma.riwayatPembayaran.findMany({
      where: wherePelanggan,
      include: {
        pelanggan: {
          select: { nama_institusi: true, no_virtual_account: true },
        },
      },
      orderBy: { tgl_pembayaran: "desc" },
    }),
  ]);

  return NextResponse.json({ pelanggan, pembayaran });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const isAdminOrOwner = ["Admin", "Owner"].includes(session.role);
    if (!isAdminOrOwner && session.role !== "Pelanggan") {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    const id_pelanggan =
      session.role === "Pelanggan" ? session.id : Number(body.id_pelanggan);
    const nominal_bayar = Number(body.nominal_bayar);
    const metode = String(body.metode || "Virtual Account");
    const bukti_transfer_url = body.bukti_transfer_url
      ? String(body.bukti_transfer_url)
      : null;
    const keterangan = String(
      body.keterangan || `Pembayaran via ${metode}`
    ).trim();

    if (!id_pelanggan || nominal_bayar <= 0) {
      return NextResponse.json(
        { error: "Nominal pembayaran harus lebih dari Rp0." },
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

    // Pelanggan yang upload bukti transfer menunggu verifikasi Admin agar aman di produksi;
    // Admin/Owner mencatat pembayaran langsung berstatus Lunas & memotong piutang.
    const needsVerification = session.role === "Pelanggan";
    const status_bayar = needsVerification ? "Menunggu Verifikasi" : "Lunas";
    const deduction = needsVerification
      ? 0
      : Math.min(pelanggan.saldo_piutang_aktif, nominal_bayar);

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.riwayatPembayaran.create({
        data: {
          id_pelanggan,
          id_pesanan: body.id_pesanan ? String(body.id_pesanan) : null,
          nominal_bayar,
          metode,
          status_bayar,
          bukti_transfer_url,
          diverifikasi_oleh: needsVerification ? null : session.nama,
          keterangan,
        },
      });

      const updatedCustomer = await tx.pelanggan.update({
        where: { id_pelanggan },
        data: {
          saldo_piutang_aktif: { decrement: deduction },
        },
        select: {
          id_pelanggan: true,
          nama_institusi: true,
          limit_kredit: true,
          saldo_piutang_aktif: true,
          no_virtual_account: true,
        },
      });

      return { payment, pelanggan: updatedCustomer, needsVerification };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Payment error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pembayaran." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !["Admin", "Owner"].includes(session.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id_pembayaran = Number(body.id_pembayaran);
    const approve = Boolean(body.approve);

    const payment = await prisma.riwayatPembayaran.findUnique({
      where: { id_pembayaran },
      include: { pelanggan: true },
    });
    if (!payment || payment.status_bayar !== "Menunggu Verifikasi") {
      return NextResponse.json(
        { error: "Pembayaran tidak ditemukan atau sudah diverifikasi." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.riwayatPembayaran.update({
        where: { id_pembayaran },
        data: {
          status_bayar: approve ? "Lunas" : "Ditolak",
          diverifikasi_oleh: session.nama,
        },
      });

      if (approve) {
        const deduction = Math.min(
          payment.pelanggan.saldo_piutang_aktif,
          payment.nominal_bayar
        );
        await tx.pelanggan.update({
          where: { id_pelanggan: payment.id_pelanggan },
          data: {
            saldo_piutang_aktif: { decrement: deduction },
          },
        });
      }
      return p;
    });

    return NextResponse.json({ payment: updated });
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json(
      { error: "Gagal memverifikasi pembayaran." },
      { status: 500 }
    );
  }
}
