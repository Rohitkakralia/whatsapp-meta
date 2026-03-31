
import pool from "@/db/connectDB";

// POST /api/contactAPI/addManually
// body: { name: string, phone: string, source?: string }
// app/api/contactAPI/addManually/route.js

import { createHmac } from "crypto";


// ── JWT secret ───────────────────────────────────────────────────────────────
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

// ── POST /api/contactAPI/addManually ─────────────────────────────────────────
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
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { success: false, message: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const { name, phone, source } = body;

  // 3. Validation
  const errors = {};
  if (!name?.trim())  errors.name  = "Name is required";
  if (!phone?.trim()) errors.phone = "Phone is required";

  if (Object.keys(errors).length) {
    return Response.json(
      { success: false, message: "Validation failed", errors },
      { status: 400 }
    );
  }

  try {
    // 4. INSERT with user_id from token
    const [result] = await pool.execute(
      `INSERT INTO contacts (user_id, name, phone, source, created_at, updated_at)
       VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [
        user.user_id,         // ← from JWT, never from frontend body
        name.trim(),
        phone.trim(),
        source?.trim() || "manual",
      ]
    );

    // 5. Fetch the newly created row
    const [rows] = await pool.execute(
      `SELECT id, user_id, name, phone, source, created_at, updated_at
       FROM contacts
       WHERE id = ?`,
      [result.insertId]
    );

    return Response.json(
      {
        success: true,
        message: "Contact added successfully",
        data: rows[0],
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("[/api/contactAPI/addManually]", error);

    if (error.code === "ER_DUP_ENTRY" && error.sqlMessage?.includes("phone")) {
      return Response.json(
        {
          success: false,
          message: "Phone number already exists",
          errors: { phone: "This phone number is already registered" },
        },
        { status: 409 }
      );
    }

    return Response.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}