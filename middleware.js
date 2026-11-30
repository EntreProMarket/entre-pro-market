// middleware.js  (goes in the MAIN project folder, next to package.json — NOT inside pages)
// Locks the admin-only server routes: the caller must send their login token AND be an admin.
// Without this, anyone who knows an address like /api/admin-set-role-tier could call it.
import { NextResponse } from "next/server";

export const config = { matcher: "/api/:path*" };

const PROTECTED_PREFIXES = ["/api/admin-"];
const PROTECTED_EXACT = ["/api/send-business-email", "/api/review-manual-sale"];

export async function middleware(req) {
  const path = req.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((p) => path.startsWith(p)) || PROTECTED_EXACT.includes(path);
  if (!isProtected) return NextResponse.next();

  const deny = (status, error) => NextResponse.json({ error }, { status });
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return deny(401, "Not logged in.");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    const userRes = await fetch(`${url}/auth/v1/user`, { headers: { apikey: service, Authorization: `Bearer ${token}` } });
    if (!userRes.ok) return deny(401, "Not logged in.");
    const user = await userRes.json();
    const profRes = await fetch(`${url}/rest/v1/profiles?id=eq.${user.id}&select=is_admin`, { headers: { apikey: service, Authorization: `Bearer ${service}` } });
    const rows = profRes.ok ? await profRes.json() : [];
    if (!rows[0] || rows[0].is_admin !== true) return deny(403, "Admins only.");
  } catch (e) {
    return deny(500, "Could not verify your login.");
  }
  return NextResponse.next();
}
