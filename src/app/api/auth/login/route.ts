import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getRoleHomePath,
  SESSION_COOKIE_NAME,
  UserRole,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    let sessionUser = null as null | {
      id: number;
      username: string;
      nama: string;
      role: UserRole;
      userType: "karyawan" | "pelanggan" | "pemasok";
    };

    const karyawan = await prisma.karyawan.findUnique({ where: { username } });
    if (karyawan && karyawan.status_aktif) {
      const ok = await bcrypt.compare(password, karyawan.password_hash);
      if (ok) {
        sessionUser = {
          id: karyawan.id_karyawan,
          username: karyawan.username,
          nama: karyawan.nama_karyawan,
          role: karyawan.peran_akses as UserRole,
          userType: "karyawan",
        };
      }
    }

    if (!sessionUser) {
      const pelanggan = await prisma.pelanggan.findUnique({ where: { username } });
      if (pelanggan) {
        const ok = await bcrypt.compare(password, pelanggan.password_hash);
        if (ok) {
          sessionUser = {
            id: pelanggan.id_pelanggan,
            username: pelanggan.username,
            nama: pelanggan.nama_institusi,
            role: "Pelanggan",
            userType: "pelanggan",
          };
        }
      }
    }

    if (!sessionUser) {
      const pemasok = await prisma.pemasok.findUnique({ where: { username } });
      if (pemasok) {
        const ok = await bcrypt.compare(password, pemasok.password_hash);
        if (ok) {
          sessionUser = {
            id: pemasok.id_pemasok,
            username: pemasok.username,
            nama: pemasok.nama_pemasok,
            role: "Pemasok",
            userType: "pemasok",
          };
        }
      }
    }

    if (!sessionUser) {
      return NextResponse.json(
        { error: "Username atau kata sandi salah." },
        { status: 401 }
      );
    }

    const token = createSessionToken(sessionUser);
    const res = NextResponse.json({
      user: sessionUser,
      redirectTo: getRoleHomePath(sessionUser.role),
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat masuk ke sistem." },
      { status: 500 }
    );
  }
}
