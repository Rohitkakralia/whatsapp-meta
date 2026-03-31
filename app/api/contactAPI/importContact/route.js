
import pool from "@/db/connectDB";
// app/api/contactAPI/importContact/route.js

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

// ── POST /api/contactAPI/importContact ───────────────────────────────────────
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

  const { contacts } = body;

  // 3. Validation
  if (!Array.isArray(contacts) || contacts.length === 0) {
    return Response.json(
      { success: false, message: "No contacts provided." },
      { status: 400 }
    );
  }

  const valid = contacts.filter((c) => c.name?.trim() && c.phone?.trim());

  if (valid.length === 0) {
    return Response.json(
      { success: false, message: "No valid contacts (name + phone required)." },
      { status: 400 }
    );
  }

  try {
    // 4. Check duplicates only within this user's contacts
    const phoneNumbers  = valid.map((c) => c.phone.trim());
    const placeholders  = phoneNumbers.map(() => "?").join(", ");

    const [existingContacts] = await pool.execute(
      `SELECT phone FROM contacts 
       WHERE user_id = ? AND phone IN (${placeholders})`,
      [user.user_id, ...phoneNumbers]   // ← scoped to this user only
    );

    const existingPhones  = new Set(existingContacts.map((c) => c.phone));
    const newContacts     = valid.filter((c) => !existingPhones.has(c.phone.trim()));
    const duplicateContacts = valid.filter((c) =>  existingPhones.has(c.phone.trim()));

    console.log(`[importContact] user_id=${user.user_id} — new: ${newContacts.length}, duplicates: ${duplicateContacts.length}`);

    let insertedContacts = [];

    // 5. Bulk INSERT new contacts with user_id
    if (newContacts.length > 0) {
      const rowPlaceholders = newContacts.map(() => "(?, ?, ?, ?, NOW(), NOW())").join(", ");
      const values = newContacts.flatMap((c) => [
        user.user_id,             // ← from JWT, never from body
        c.name.trim(),
        c.phone.trim(),
        c.source?.trim() || "csv",
      ]);

      const [result] = await pool.execute(
        `INSERT INTO contacts (user_id, name, phone, source, created_at, updated_at)
         VALUES ${rowPlaceholders}`,
        values
      );

      // 6. Fetch inserted rows
      const firstId = result.insertId;
      const count   = result.affectedRows;

      const [rows] = await pool.execute(
        `SELECT id, user_id, name, phone, source, created_at, updated_at
         FROM contacts
         WHERE id >= ? AND id < ?`,
        [firstId, firstId + count]
      );

      insertedContacts = rows;
    }

    // 7. Build response message
    const message = newContacts.length > 0
      ? `${newContacts.length} contact(s) imported successfully${
          duplicateContacts.length > 0
            ? `, ${duplicateContacts.length} duplicate(s) skipped`
            : ""
        }`
      : `No new contacts imported — all ${duplicateContacts.length} already exist`;

    return Response.json(
      {
        success: true,
        message,
        data: insertedContacts,
        summary: {
          total:           valid.length,
          imported:        newContacts.length,
          duplicates:      duplicateContacts.length,
          duplicatePhones: duplicateContacts.map((c) => c.phone.trim()),
        },
      },
      { status: newContacts.length > 0 ? 201 : 200 }
    );

  } catch (error) {
    console.error("[/api/contactAPI/importContact]", error);
    return Response.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}