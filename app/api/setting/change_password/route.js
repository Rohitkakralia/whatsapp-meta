// app/api/change_password/route.js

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

// ── Manual JWT verifier ──────────────────────────────────────────────────────
function verifyJWT(token, secret) {
  try {
    const [header, body, signature] = token.split(".");
    if (!header || !body || !signature) return null;

    const expectedSig = createHmac("sha256", secret)
      .update(`${header}.${body}`)
      .digest("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    if (expectedSig !== signature) return null;

    const payload = JSON.parse(
      Buffer.from(body.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
    );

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

// ── POST /api/change_password ────────────────────────────────────────────────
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

  const { current, next } = data;

  // 3. Validate fields
  if (!current || !next) {
    return Response.json(
      { success: false, message: "Current and new password are required." },
      { status: 400 }
    );
  }

  if (next.length < 6) {
    return Response.json(
      { success: false, message: "New password must be at least 6 characters." },
      { status: 400 }
    );
  }

  if (current === next) {
    return Response.json(
      { success: false, message: "New password must be different from current password." },
      { status: 400 }
    );
  }

  try {
    // 4. Fetch current password from DB
    const [rows] = await pool.execute(
      "SELECT password, subscription_status FROM users WHERE user_id = ? LIMIT 1",
      [user.user_id]
    );

    if (rows.length === 0) {
      return Response.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    const dbUser = rows[0];

    // 5. Check subscription — only subscribed users can change password
    if (dbUser.subscription_status !== "subscribed") {
      return Response.json(
        { success: false, message: "Upgrade your plan to change your password." },
        { status: 403 }
      );
    }

    // 6. Verify current password (plain text, same as your login)
    if (current !== dbUser.password) {
      return Response.json(
        { success: false, message: "Current password is incorrect." },
        { status: 401 }
      );
    }

    // 7. Update password
    await pool.execute(
      "UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?",
      [next, user.user_id]
    );

    return Response.json(
      { success: true, message: "Password updated successfully." },
      { status: 200 }
    );

  } catch (err) {
    console.error("[/api/change_password]", err);
    return Response.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}