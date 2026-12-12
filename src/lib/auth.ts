import crypto from "crypto";
import { cookies } from "next/headers";

export type UserRole =
  | "Owner"
  | "Admin"
  | "Marketing"
  | "Kepala Gudang"
  | "Staf Packing"
  | "Kurir"
  | "Pemasok"
  | "Pelanggan";

export interface SessionUser {
  id: number;
  username: string;
  nama: string;
  role: UserRole;
  userType: "karyawan" | "pelanggan" | "pemasok";
}

const COOKIE_NAME = "ry_lettuce_session";
const SECRET = process.env.AUTH_SECRET || "ry-lettuce-scm-secret-key-2026";

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", SECRET)
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(user: SessionUser): string {
  const payload = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 hari
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): SessionUser | null {
  try {
    const [payloadB64, sig] = token.split(".");
    if (!payloadB64 || !sig) return null;
    const expected = signPayload(payloadB64);
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return null;
    }
    const data = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (data.exp && Date.now() > data.exp) return null;
    return {
      id: data.id,
      username: data.username,
      nama: data.nama,
      role: data.role,
      userType: data.userType,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case "Owner":
      return "/owner";
    case "Admin":
      return "/admin";
    case "Marketing":
      return "/marketing";
    case "Kepala Gudang":
      return "/kepala-gudang";
    case "Staf Packing":
      return "/gudang";
    case "Kurir":
      return "/kurir";
    case "Pemasok":
      return "/pemasok";
    case "Pelanggan":
      return "/pelanggan";
    default:
      return "/";
  }
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
