import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !["Admin", "Owner"].includes(session.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const [karyawan, pelanggan, pemasok] = await Promise.all([
    prisma.karyawan.findMany({
      select: {
        id_karyawan: true,
        username: true,
        nama_karyawan: true,
        peran_akses: true,
        no_telp: true,
        status_aktif: true,
      },
      orderBy: { id_karyawan: "asc" },
    }),
    prisma.pelanggan.findMany({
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
      orderBy: { id_pelanggan: "asc" },
    }),
    prisma.pemasok.findMany({
      select: {
        id_pemasok: true,
        username: true,
        nama_pemasok: true,
        kategori_pemasok: true,
        alamat_pemasok: true,
        no_telp: true,
      },
      orderBy: { id_pemasok: "asc" },
    }),
  ]);

  return NextResponse.json({ karyawan, pelanggan, pemasok });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !["Admin", "Owner"].includes(session.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const kind = String(body.kind || "");
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "ry123456");

    if (!username || password.length < 6) {
      return NextResponse.json(
        { error: "Username wajib diisi dan password minimal 6 karakter." },
        { status: 400 }
      );
    }

    const password_hash = await bcrypt.hash(password, 10);

    if (kind === "karyawan") {
      const created = await prisma.karyawan.create({
        data: {
          username,
          password_hash,
          nama_karyawan: String(body.nama_karyawan || "").trim(),
          peran_akses: String(body.peran_akses || "Staf Packing"),
          no_telp: String(body.no_telp || "").trim(),
          status_aktif: true,
        },
        select: {
          id_karyawan: true,
          username: true,
          nama_karyawan: true,
          peran_akses: true,
          no_telp: true,
          status_aktif: true,
        },
      });
      return NextResponse.json({ user: created }, { status: 201 });
    }

    if (kind === "pelanggan") {
      const va =
        String(body.no_virtual_account || "").trim() ||
        `8801001${Math.floor(100000 + Math.random() * 899999)}`;
      const created = await prisma.pelanggan.create({
        data: {
          username,
          password_hash,
          nama_institusi: String(body.nama_institusi || "").trim(),
          nama_kontak: String(body.nama_kontak || "").trim(),
          kategori: String(body.kategori || "Resto"),
          alamat_pengiriman: String(body.alamat_pengiriman || "").trim(),
          no_telp: String(body.no_telp || "").trim(),
          no_virtual_account: va,
          limit_kredit: Number(body.limit_kredit || 5000000),
          saldo_piutang_aktif: 0,
        },
        select: {
          id_pelanggan: true,
          username: true,
          nama_institusi: true,
          limit_kredit: true,
          no_virtual_account: true,
        },
      });
      return NextResponse.json({ user: created }, { status: 201 });
    }

    if (kind === "pemasok") {
      const created = await prisma.pemasok.create({
        data: {
          username,
          password_hash,
          nama_pemasok: String(body.nama_pemasok || "").trim(),
          kategori_pemasok: String(body.kategori_pemasok || "Cadangan"),
          alamat_pemasok: String(body.alamat_pemasok || "").trim(),
          no_telp: String(body.no_telp || "").trim(),
        },
        select: {
          id_pemasok: true,
          username: true,
          nama_pemasok: true,
          kategori_pemasok: true,
        },
      });
      return NextResponse.json({ user: created }, { status: 201 });
    }

    return NextResponse.json({ error: "Jenis akun tidak valid." }, { status: 400 });
  } catch (error) {
    console.error("Create user error:", error);
    return NextResponse.json(
      { error: "Username atau nomor VA sudah terdaftar." },
      { status: 400 }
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
    const action = String(body.action || "");

    if (action === "update_credit_limit") {
      const id_pelanggan = Number(body.id_pelanggan);
      const limit_kredit = Number(body.limit_kredit);
      if (!id_pelanggan || limit_kredit < 0) {
        return NextResponse.json(
          { error: "Limit kredit tidak valid." },
          { status: 400 }
        );
      }
      const updated = await prisma.pelanggan.update({
        where: { id_pelanggan },
        data: { limit_kredit },
      });
      return NextResponse.json({ pelanggan: updated });
    }

    if (action === "toggle_karyawan") {
      const id_karyawan = Number(body.id_karyawan);
      const status_aktif = Boolean(body.status_aktif);
      const updated = await prisma.karyawan.update({
        where: { id_karyawan },
        data: { status_aktif },
      });
      return NextResponse.json({ karyawan: updated });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (error) {
    console.error("Update user error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data akun." },
      { status: 500 }
    );
  }
}
