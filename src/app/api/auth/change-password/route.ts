import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const oldPassword = String(body.oldPassword || "");
    const newPassword = String(body.newPassword || "");

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    const newHash = await bcrypt.hash(newPassword, 10);

    if (session.userType === "karyawan") {
      const user = await prisma.karyawan.findUnique({
        where: { id_karyawan: session.id },
      });
      if (!user || !(await bcrypt.compare(oldPassword, user.password_hash))) {
        return NextResponse.json(
          { error: "Kata sandi lama tidak sesuai." },
          { status: 400 }
        );
      }
      await prisma.karyawan.update({
        where: { id_karyawan: session.id },
        data: { password_hash: newHash },
      });
    } else if (session.userType === "pelanggan") {
      const user = await prisma.pelanggan.findUnique({
        where: { id_pelanggan: session.id },
      });
      if (!user || !(await bcrypt.compare(oldPassword, user.password_hash))) {
        return NextResponse.json(
          { error: "Kata sandi lama tidak sesuai." },
          { status: 400 }
        );
      }
      await prisma.pelanggan.update({
        where: { id_pelanggan: session.id },
        data: { password_hash: newHash },
      });
    } else {
      const user = await prisma.pemasok.findUnique({
        where: { id_pemasok: session.id },
      });
      if (!user || !(await bcrypt.compare(oldPassword, user.password_hash))) {
        return NextResponse.json(
          { error: "Kata sandi lama tidak sesuai." },
          { status: 400 }
        );
      }
      await prisma.pemasok.update({
        where: { id_pemasok: session.id },
        data: { password_hash: newHash },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Change password error:", error);
    return NextResponse.json(
      { error: "Gagal mengubah kata sandi." },
      { status: 500 }
    );
  }
}
