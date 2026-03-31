// app/api/login/route.js  (Next.js App Router)
//
// No external libraries — uses only Node.js built-ins
// JWT is signed manually using Node's built-in crypto module

import { createHmac } from "crypto";
import mysql from "mysql2/promise";

// ── DB connection pool ───────────────────────────────────────────────────────
const pool = mysql.createPool({
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT     || 3306,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

// ── Minimal JWT using Node crypto (no jsonwebtoken library) ──────────────────
function base64urlEncode(str) {
  return Buffer.from(str)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function createJWT(payload, secret, expiresInDays = 7) {
  const header = base64urlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const exp    = Math.floor(Date.now() / 1000) + expiresInDays * 24 * 60 * 60;
  const body   = base64urlEncode(JSON.stringify({ ...payload, exp }));
  const signature = createHmac("sha256", secret)
    .update(`${header}.${body}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  return `${header}.${body}.${signature}`;
}

// ── POST /api/login ──────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const { email, password } = await request.json();

    // 1. Basic validation
    if (!email || !password) {
      return Response.json(
        { message: "Email and password are required." },
        { status: 400 }
      );
    }

    // 2. Look up user by email
    const [rows] = await pool.execute(
      "SELECT user_id, email, password, subscription_status FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (rows.length === 0) {
      return Response.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    const user = rows[0];

    // 3. Direct password comparison (plain text)
    if (password !== user.password) {
      return Response.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    // 4. Sign JWT using built-in crypto
    const access_token = createJWT(
      {
        user_id:             user.user_id,
        email:               user.email,
        subscription_status: user.subscription_status,
      },
      "b8b95135dc7791823879e91382f9c5ae2f0d0545196d950102050e6cc89ac0be",
      7 // expires in 7 days
    );

    // 5. Return token + safe user info
    return Response.json(
      {
        access_token,
        user: {
          user_id:             user.user_id,
          email:               user.email,
          subscription_status: user.subscription_status,
        },
      },
      { status: 200 }
    );

  } catch (err) {
    console.error("[/api/login]", err);
    return Response.json(
      { message: "Internal server error." },
      { status: 500 }
    );
  }
}