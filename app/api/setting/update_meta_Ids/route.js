// app/api/update_meta_Ids/route.js

import { createHmac } from "crypto";
import mysql from "mysql2/promise";

// ── DB connection pool (same as login) ──────────────────────────────────────
const pool = mysql.createPool({
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT || 3306,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

// ── JWT secret (same as login) ───────────────────────────────────────────────
const JWT_SECRET = "b8b95135dc7791823879e91382f9c5ae2f0d0545196d950102050e6cc89ac0be";

// ── Manual JWT verifier (mirrors your createJWT logic) ──────────────────────
function verifyJWT(token, secret) {
  try {
    const [header, body, signature] = token.split(".");
    if (!header || !body || !signature) return null;

    // Re-compute signature and compare
    const expectedSig = createHmac("sha256", secret)
      .update(`${header}.${body}`)
      .digest("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    if (expectedSig !== signature) return null;

    // Decode payload
    const payload = JSON.parse(
      Buffer.from(body.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
    );

    // Check expiry
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) return null;

    return payload;
  } catch {
    return null;
  }
}

// ── Extract user from Bearer token ──────────────────────────────────────────
function getUserFromRequest(request) {
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return null;

  const token = authHeader.split(" ")[1];
  return verifyJWT(token, JWT_SECRET);
}

// ── POST /api/update_meta_Ids ────────────────────────────────────────────────
export async function POST(request) {
  // 1. Verify token
  const user = getUserFromRequest(request);
  if (!user) {
    return Response.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

  // 2. Parse body
  let data;
  try {
    data = await request.json();
  } catch {
    return Response.json(
      { success: false, message: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const {
    META_WEBHOOK_VERIFY_TOKEN:  webhook_verify_token   = "",
    FACEBOOK_CLIENT_ID:         facebook_client_id     = "",
    FACEBOOK_CLIENT_SECRET:     facebook_client_secret = "",
    PHONE_NUMBER_ID:            phone_number_id        = "",
    WABA_ID:                    waba_id                = "",
    ACCESS_TOKEN:               access_token           = "",
    FACEBOOK_ACCESS_TOKEN:      facebook_access_token  = "",
  } = data;

  // 3. Upsert into meta_settings
  try {
    await pool.execute(
      `INSERT INTO meta_settings (
          user_id,
          webhook_verify_token,
          facebook_client_id,
          facebook_client_secret,
          phone_number_id,
          waba_id,
          access_token,
          facebook_access_token
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          webhook_verify_token   = VALUES(webhook_verify_token),
          facebook_client_id     = VALUES(facebook_client_id),
          facebook_client_secret = VALUES(facebook_client_secret),
          phone_number_id        = VALUES(phone_number_id),
          waba_id                = VALUES(waba_id),
          access_token           = VALUES(access_token),
          facebook_access_token  = VALUES(facebook_access_token),
          updated_at             = CURRENT_TIMESTAMP`,
      [
        user.user_id,
        webhook_verify_token.trim(),
        facebook_client_id.trim(),
        facebook_client_secret.trim(),
        phone_number_id.trim(),
        waba_id.trim(),
        access_token.trim(),
        facebook_access_token.trim(),
      ]
    );

    return Response.json(
      { success: true, message: "Meta settings saved." },
      { status: 200 }
    );

  } catch (err) {
    console.error("[/api/update_meta_Ids]", err);
    return Response.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}