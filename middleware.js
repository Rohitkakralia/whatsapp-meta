// middleware.js  ← place this in your PROJECT ROOT (same level as package.json)

import { NextResponse } from "next/server";

const JWT_SECRET = "b8b95135dc7791823879e91382f9c5ae2f0d0545196d950102050e6cc89ac0be";

// ── Routes that require login ─────────────────────────────────────────────────
const PROTECTED = ["/user-dashboard"];

// ── Routes only for guests (redirect to dashboard if already logged in) ───────
const GUEST_ONLY = ["/", "/login"];

// ── Verify JWT signature using Web Crypto API ────────────────────────────────
async function verifyJWT(token) {
  try {
    const [header, payload, signature] = token.split(".");
    if (!header || !payload || !signature) return null;

    // Use Web Crypto API instead of Node.js crypto
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(JWT_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );

    const data = encoder.encode(`${header}.${payload}`);
    const signatureBuffer = Uint8Array.from(atob(signature.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    
    const isValid = await crypto.subtle.verify("HMAC", key, signatureBuffer, data);
    if (!isValid) return null;

    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));

    // Check expiry
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;

    return decoded;
  } catch {
    return null;
  }
}

// ── Middleware function ───────────────────────────────────────────────────────
export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Get token from cookie (preferred) or Authorization header
  const tokenFromCookie = request.cookies.get("access_token")?.value;
  const tokenFromHeader = request.headers.get("authorization")?.replace("Bearer ", "");
  const token = tokenFromCookie || tokenFromHeader;

  const user = token ? await verifyJWT(token) : null;

  // 🔒 Protected route — redirect to login if not authenticated
  if (PROTECTED.some((path) => pathname.startsWith(path))) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname); // remember where they were going
      return NextResponse.redirect(loginUrl);
    }
  }

  // 🚪 Guest-only route — redirect to dashboard if already logged in
  if (GUEST_ONLY.includes(pathname)) {
    if (user) {
      return NextResponse.redirect(new URL("/user-dashboard", request.url));
    }
  }

  return NextResponse.next();
}

// ── Apply middleware to these routes only ─────────────────────────────────────
export const config = {
  matcher: ["/", "/login", "/user-dashboard/:path*"],
};