// app/api/whatsapp/connect/addWABA_Ph_No/route.js

import {
  getConnectedWaba,
  setConnectedWaba,
  clearConnectedWaba,
} from "../../../../../lib/whatsapp-state.js";
import pool from "../../../../../db/connectDB.js";
import { getUserFromRequest } from "../../../../../lib/jwt-utils.js";

export async function POST(req) {
  try {
    // Get authenticated user from cookies/headers (not from body)
    const user = getUserFromRequest(req);
    if (!user) {
      return Response.json(
        {
          success: false,
          error: "Authentication required",
          details: "Please log in to connect WhatsApp Business Account",
        },
        { status: 401 }
      );
    }

    const body = await req.json();

    console.log("=== WABA Phone Number Connection Request ===");
    console.log("User ID:", user.user_id);
    console.log("Full request body:", JSON.stringify(body, null, 2));

    const { wabaId, phoneData, businessId, businessName } = body;

    // Check if there's already a connected WABA (single connection policy)
    const currentConnection = getConnectedWaba();
    if (currentConnection && currentConnection.wabaId !== wabaId) {
      console.log("=== Single Connection Policy Violation ===");
      console.log("Already connected WABA:", currentConnection.wabaId);
      console.log("Attempted new WABA:", wabaId);

      return Response.json(
        {
          success: false,
          error:
            "Only one WhatsApp Business Account can be connected at a time",
          details: `Currently connected to WABA ${currentConnection.wabaId}. Please disconnect first.`,
          currentConnection: currentConnection,
        },
        { status: 409 }
      );
    }

    console.log("=== Extracted Data ===");
    console.log("WABA ID:", wabaId);
    console.log("Business ID:", businessId);
    console.log("Business Name:", businessName);
    console.log("Phone Data:", JSON.stringify(phoneData, null, 2));

    // Debug phone data structure
    if (phoneData) {
      console.log("Phone data exists");
      console.log("Phone data type:", typeof phoneData);
      console.log("Phone data keys:", Object.keys(phoneData));

      // Check both possible structures
      const phones = phoneData.data || phoneData.phones || phoneData;
      console.log("Phones array:", phones);
      console.log("Phones length:", Array.isArray(phones) ? phones.length : 0);

      if (Array.isArray(phones) && phones.length > 0) {
        console.log("Found phones array with", phones.length, "items");
        console.log("First phone:", phones[0]);
      } else {
        console.log("No phones array found or empty");
      }
    } else {
      console.log("Phone data is missing!");
    }

    // Get phones from the correct property
    const phones =
      phoneData?.data ||
      phoneData?.phones ||
      (Array.isArray(phoneData) ? phoneData : []);

    // Store the connected WABA (single connection policy)
    const wabaConnection = {
      wabaId,
      businessId,
      businessName,
      phoneNumbers:
        phones.map((phone) => ({
          id: phone.id,
          displayNumber: phone.display_phone_number,
          verifiedName: phone.verified_name,
          qualityRating: phone.quality_rating,
        })) || [],
      connectedAt: new Date().toISOString(),
    };

    setConnectedWaba(wabaConnection);

    // Store each phone number in the database
    const dbInsertPromises = [];

    if (phones && phones.length > 0) {
      console.log(`=== Storing ${phones.length} phone numbers in database ===`);

      for (const phone of phones) {
        console.log("Processing phone:", phone);

        const insertPromise = pool.execute(
          `
          INSERT INTO connected_account (
            user_id, waba_id, phone_number_id, business_id, business_name,
            verified_name, display_phone_number, code_verification_status,
            quality_rating, platform_type, throughput_level, webhook_url
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            business_name = VALUES(business_name),
            verified_name = VALUES(verified_name),
            display_phone_number = VALUES(display_phone_number),
            code_verification_status = VALUES(code_verification_status),
            quality_rating = VALUES(quality_rating),
            platform_type = VALUES(platform_type),
            throughput_level = VALUES(throughput_level),
            webhook_url = VALUES(webhook_url),
            updated_at = CURRENT_TIMESTAMP
        `,
          [
            user.user_id,
            wabaId,
            phone.id,
            businessId,
            businessName || "Unknown Business",
            phone.verified_name,
            phone.display_phone_number,
            phone.code_verification_status,
            phone.quality_rating,
            phone.platform_type,
            phone.throughput?.level,
            phone.webhook_configuration?.application,
          ]
        );

        dbInsertPromises.push(insertPromise);
      }

      // Execute all database inserts
      await Promise.all(dbInsertPromises);
      console.log("=== Database Storage Complete ===");
      console.log(
        `Stored ${phones.length} phone number(s) for user ${user.user_id}`
      );
    } else {
      console.log("=== No phone data to store ===");
      console.log("phoneData exists:", !!phoneData);
      console.log("phones array:", phones);
      console.log("phones length:", Array.isArray(phones) ? phones.length : 0);
    }

    console.log("=== Connection Process Complete ===");
    console.log("Stored connected WABA:", wabaConnection);

    return Response.json({
      success: true,
      message: "WABA and phone numbers connected successfully",
      data: {
        wabaId,
        businessId,
        businessName,
        connectedPhones: phones.length || 0,
        phoneNumbers:
          phones.map((phone) => ({
            id: phone.id,
            displayNumber: phone.display_phone_number,
            verifiedName: phone.verified_name,
            qualityRating: phone.quality_rating,
          })) || [],
      },
    });
  } catch (err) {
    console.error("=== Error in WABA Phone Connection ===");
    console.error("Error:", err.message);
    console.error("Stack:", err.stack);

    return Response.json(
      {
        success: false,
        error: err.message,
        details: "Failed to connect WABA and phone numbers",
      },
      { status: 500 }
    );
  }
}
// GET method to check current connection status
export async function GET(req) {
  try {
    // Get authenticated user
    const user = getUserFromRequest(req);
    if (!user) {
      return Response.json(
        {
          success: false,
          error: "Authentication required",
        },
        { status: 401 }
      );
    }

    const connectedWaba = getConnectedWaba();

    // Also get data from database
    const [dbRows] = await pool.execute(
      `
      SELECT * FROM connected_account 
      WHERE user_id = ? 
      ORDER BY created_at DESC
    `,
      [user.user_id]
    );

    return Response.json({
      success: true,
      connected: !!connectedWaba,
      connection: connectedWaba,
      dbConnections: dbRows,
    });
  } catch (err) {
    console.error("Error fetching connection status:", err);
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

// DELETE method to disconnect current WABA
export async function DELETE(req) {
  try {
    // Get authenticated user
    const user = getUserFromRequest(req);
    if (!user) {
      return Response.json(
        {
          success: false,
          error: "Authentication required",
        },
        { status: 401 }
      );
    }

    const previousConnection = getConnectedWaba();
    clearConnectedWaba();

    // Also remove from database
    const [result] = await pool.execute(
      `
      DELETE FROM connected_account WHERE user_id = ?
    `,
      [user.user_id]
    );

    console.log("=== WABA Disconnected ===");
    console.log("Previous connection:", previousConnection);
    console.log(
      `Removed ${result.affectedRows} database record(s) for user ${user.user_id}`
    );

    return Response.json({
      success: true,
      message: "WABA disconnected successfully",
      previousConnection,
      removedRecords: result.affectedRows,
    });
  } catch (err) {
    console.error("=== Error disconnecting WABA ===");
    console.error("Error:", err.message);

    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
