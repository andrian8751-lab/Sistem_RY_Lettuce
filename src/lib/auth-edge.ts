export interface EdgeSessionUser {
  id: number;
  username: string;
  nama: string;
  role: string;
  userType: string;
  exp?: number;
}

const SECRET = process.env.AUTH_SECRET || "ry-lettuce-scm-secret-key-2026";

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function verifySessionTokenEdge(
  token: string
): Promise<EdgeSessionUser | null> {
  try {
    const [payloadB64, sigB64] = token.split(".");
    if (!payloadB64 || !sigB64) return null;

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const sigBytes = base64UrlToUint8Array(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      enc.encode(payloadB64)
    );
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(
      base64UrlToUint8Array(payloadB64)
    );
    const data = JSON.parse(payloadJson) as EdgeSessionUser;
    if (data.exp && Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

export function getRoleHomePathEdge(role: string): string {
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
