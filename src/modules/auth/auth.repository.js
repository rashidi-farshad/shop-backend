import { pool } from "../../database/pool.js";

export const findUserByPhone = async (phone, db = pool) => {
  const { rows } = await db.query(
    `SELECT id, phone, password_hash, first_name, last_name,
            role, phone_verified_at, deleted_at
     FROM users
     WHERE phone = $1 AND deleted_at IS NULL
     LIMIT 1`,
    [phone],
  );

  return rows[0] ?? null;
};

export const findUserById = async (userId, db = pool) => {
  const { rows } = await db.query(
    `SELECT id, phone, password_hash, first_name, last_name,
            role, phone_verified_at
     FROM users
     WHERE id = $1 AND deleted_at IS NULL
     LIMIT 1`,
    [userId],
  );

  return rows[0] ?? null;
};

export const findUserByIdForUpdate = async (userId, db) => {
  const { rows } = await db.query(
    `SELECT id, phone, password_hash, first_name, last_name,
            role, phone_verified_at
     FROM users
     WHERE id = $1 AND deleted_at IS NULL
     LIMIT 1
     FOR UPDATE`,
    [userId],
  );

  return rows[0] ?? null;
};

export const createUser = async (data, db) => {
  const { phone, passwordHash, firstName, lastName } = data;

  const { rows } = await db.query(
    `INSERT INTO users (
       phone, password_hash, first_name, last_name,
       phone_verified_at
     )
     VALUES ($1, $2, $3, $4, NOW())
     RETURNING id, phone, first_name, last_name, role`,
    [phone, passwordHash, firstName, lastName],
  );

  return rows[0];
};

export const updatePassword = async (userId, passwordHash, db) => {
  await db.query(
    `UPDATE users
     SET password_hash = $1, updated_at = NOW()
     WHERE id = $2 AND deleted_at IS NULL`,
    [passwordHash, userId],
  );
};

export const createOtp = async (data, db = pool) => {
  const { userId, phone, codeHash, purpose, expiresAt } = data;

  const { rows } = await db.query(
    `INSERT INTO otp_codes (
       user_id, phone, code_hash, purpose, expires_at
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [userId, phone, codeHash, purpose, expiresAt],
  );

  return rows[0];
};

export const lockOtpRateLimit = async (phone, purpose, db) => {
  await db.query(
    "SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))",
    [phone, purpose],
  );
};

export const deleteOtp = async (otpId, db = pool) => {
  await db.query(`DELETE FROM otp_codes WHERE id = $1`, [otpId]);
};

export const getOtpRateInfo = async (phone, purpose, db = pool) => {
  const { rows } = await db.query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(created_at) AS last_sent_at
     FROM otp_codes
     WHERE phone = $1
       AND purpose = $2
       AND created_at > NOW() - INTERVAL '10 minutes'`,
    [phone, purpose],
  );

  return rows[0];
};

export const findValidOtpForUpdate = async (phone, purpose, db) => {
  const { rows } = await db.query(
    `SELECT id, user_id, phone, code_hash,
            purpose, expires_at, attempt_count
     FROM otp_codes
     WHERE phone = $1
       AND purpose = $2
       AND consumed_at IS NULL
       AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 1
     FOR UPDATE`,
    [phone, purpose],
  );

  return rows[0] ?? null;
};

export const incrementOtpAttempt = async (otpId, db) => {
  await db.query(
    `UPDATE otp_codes
     SET attempt_count = attempt_count + 1,
         consumed_at = CASE
           WHEN attempt_count + 1 >= 5 THEN NOW()
           ELSE consumed_at
         END
     WHERE id = $1`,
    [otpId],
  );
};

export const consumeOtp = async (otpId, db) => {
  await db.query(
    `UPDATE otp_codes
     SET consumed_at = NOW()
     WHERE id = $1`,
    [otpId],
  );
};

export const createRefreshToken = async (userId, tokenHash, expiresAt, db) => {
  await db.query(
    `INSERT INTO refresh_tokens (
       user_id, token_hash, expires_at
     )
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt],
  );
};

export const findRefreshToken = async (tokenHash, db) => {
  const { rows } = await db.query(
    `SELECT id, user_id, token_hash, expires_at, revoked_at
     FROM refresh_tokens
     WHERE token_hash = $1
       AND revoked_at IS NULL
       AND expires_at > NOW()
     LIMIT 1
     FOR UPDATE`,
    [tokenHash],
  );

  return rows[0] ?? null;
};

export const revokeRefreshToken = async (tokenHash, db = pool) => {
  await db.query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE token_hash = $1 AND revoked_at IS NULL`,
    [tokenHash],
  );
};

export const revokeAllRefreshTokens = async (userId, db) => {
  await db.query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId],
  );
};
