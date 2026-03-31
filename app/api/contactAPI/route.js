import { NextResponse } from "next/server";
import pool from "@/db/connectDB";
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

// ── GET /api/contacts ────────────────────────────────────────────────────────
export async function GET(request) {
  // 1. Verify token
  const user = getUserFromRequest(request);
  if (!user) {
    return Response.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    // 2. Fetch only this user's contacts
    const [rows] = await pool.execute(
      `SELECT id, name, phone, source, created_at, updated_at
       FROM contacts
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [user.user_id]
    );

    return Response.json(
      {
        success: true,
        message: "Contacts fetched successfully",
        data: rows,
        user: {
          user_id:             user.user_id,
          email:               user.email,
          subscription_status: user.subscription_status,
        },
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("[/api/contacts] DB error:", error);
    return Response.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}

// DELETE /api/contactAPI - Bulk delete
// body: { ids: number[] }
export async function DELETE(request) {
  try {
    const body = await request.json();
    const { ids } = body;

    console.log("[bulkDelete] Deleting contacts:", ids);

    // ── Validation ────────────────────────────────────────────────────────
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { success: false, message: "No contact IDs provided" },
        { status: 400 }
      );
    }

    // ── DELETE ────────────────────────────────────────────────────────────
    const placeholders = ids.map(() => "?").join(", ");
    const [result] = await pool.query(
      `DELETE FROM contacts WHERE id IN (${placeholders})`,
      ids
    );

    console.log("[bulkDelete] Deleted contacts:", result.affectedRows);

    return NextResponse.json(
      {
        success: true,
        message: `${result.affectedRows} contact(s) deleted successfully`,
        deletedCount: result.affectedRows,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("[bulkDelete] DB error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}