import pool from "../db/connectDB.js";

let cachedConfig = null;

export async function getWhatsAppConfig(userId) {
  // Return cached config if available
  if (cachedConfig) return cachedConfig;

  const [rows] = await pool.execute(
    `SELECT 
      id,
      user_id,
      waba_id,
      phone_number_id,
      business_id,
      business_name,
      verified_name,
      display_phone_number,
      code_verification_status,
      quality_rating,
      platform_type,
      throughput_level,
      webhook_url,
      created_at,
      updated_at
     FROM connected_account 
     WHERE user_id = ? 
     ORDER BY created_at DESC 
     LIMIT 1`,
    [userId]
  );

  if (!rows.length) return null;

  const row = rows[0];

  cachedConfig = {
    // IDs
    ID:                       row.id,
    USER_ID:                  row.user_id,
    WABA_ID:                  row.waba_id,
    PHONE_NUMBER_ID:          row.phone_number_id,
    BUSINESS_ID:              row.business_id,

    // Business info
    BUSINESS_NAME:            row.business_name,
    VERIFIED_NAME:            row.verified_name,
    DISPLAY_PHONE_NUMBER:     row.display_phone_number,

    // Status & quality
    CODE_VERIFICATION_STATUS: row.code_verification_status,
    QUALITY_RATING:           row.quality_rating,
    PLATFORM_TYPE:            row.platform_type,
    THROUGHPUT_LEVEL:         row.throughput_level,

    // Webhook
    WEBHOOK_URL:              row.webhook_url,

    // Timestamps
    CONNECTED_AT:             row.created_at,
    UPDATED_AT:               row.updated_at,

    // Token stays in .env for security
    ACCESS_TOKEN:             process.env.FACEBOOK_ACCESS_TOKEN,
  };

  return cachedConfig;
}

export function clearWhatsAppConfig() {
  cachedConfig = null;
}

// Optional: refresh cache forcefully (call after reconnecting WABA)
export async function refreshWhatsAppConfig(userId) {
  cachedConfig = null;
  return await getWhatsAppConfig(userId);
}