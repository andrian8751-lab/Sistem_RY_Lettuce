import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  verifySessionTokenEdge,
  getRoleHomePathEdge,
} from "@/lib/auth-edge";

const ROUTE_ROLES: Array<{ prefix: string; roles: string[] }> = [
  { prefix: "/owner", roles: ["Owner"] },
  { prefix: "/admin", roles: ["Admin", "Owner"] },
  { prefix: "/marketing", roles: ["Marketing", "Admin", "Owner"] },
  { prefix: "/kepala-gudang", roles: ["Kepala Gudang", "Admin", "Owner"] },
  { prefix: "/gudang", roles: ["Staf Packing", "Kepala Gudang", "Admin"] },
  { prefix: "/kurir", roles: ["Kurir"] },
  { prefix: "/pemasok", roles: ["Pemasok"] },
  { prefix: "/pelanggan", roles: ["Pelanggan"] },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const matched = ROUTE_ROLES.find(
    (r) => pathname === r.prefix || pathname.startsWith(r.prefix + "/")
  );
  if (!matched) {
    return NextResponse.next();
  }

  const token = request.cookies.get("ry_lettuce_session")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const user = await verifySessionTokenEdge(token);
  if (!user) {
    const res = NextResponse.redirect(new URL("/", request.url));
    res.cookies.delete("ry_lettuce_session");
    return res;
  }

  if (!matched.roles.includes(user.role)) {
    return NextResponse.redirect(
      new URL(getRoleHomePathEdge(user.role), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/owner/:path*",
    "/admin/:path*",
    "/marketing/:path*",
    "/kepala-gudang/:path*",
    "/gudang/:path*",
    "/kurir/:path*",
    "/pemasok/:path*",
    "/pelanggan/:path*",
  ],
};
