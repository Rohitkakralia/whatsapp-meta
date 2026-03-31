// lib/jwt-utils.js
import { createHmac } from "crypto";

const JWT_SECRET = "b8b95135dc7791823879e91382f9c5ae2f0d0545196d950102050e6cc89ac0be";

export function verifyJWT(token) {
  try {
    const [header, payload, signature] = token.split(".");
    if (!header || !payload || !signature) return null;

    // Verify signature
    const expectedSignature = createHmac("sha256", JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    if (signature !== expectedSignature) return null;

    // Decode payload
    const decoded = JSON.parse(
      Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString()
    );

    // Check expiry
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;

    return decoded;
  } catch {
    return null;
  }
}

export function getUserFromRequest(request) {
  // Get token from cookie (preferred) or Authorization header
  const tokenFromCookie = request.cookies.get("access_token")?.value;
  const tokenFromHeader = request.headers.get("authorization")?.replace("Bearer ", "");
  const token = tokenFromCookie || tokenFromHeader;

  if (!token) return null;

  return verifyJWT(token);
}