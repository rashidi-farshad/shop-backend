import { pool } from "../../database/pool.js";

const columns = `
  id, user_id, recipient_name, recipient_phone, province, city,
  postal_code, full_address, plaque, unit, is_default, created_at, updated_at
`;

export const findAllByUserId = async (userId, db = pool) => {
  const { rows } = await db.query(
    `SELECT ${columns} FROM addresses
     WHERE user_id = $1
     ORDER BY is_default DESC, created_at DESC`,
    [userId]
  );
  return rows;
};

export const findById = async (addressId, userId, db = pool) => {
  const { rows } = await db.query(
    `SELECT ${columns} FROM addresses
     WHERE id = $1 AND user_id = $2 LIMIT 1`,
    [addressId, userId]
  );
  return rows[0] ?? null;
};

export const create = async (userId, data, db = pool) => {
  const { rows } = await db.query(
    `INSERT INTO addresses (
       user_id, recipient_name, recipient_phone, province, city,
       postal_code, full_address, plaque, unit, is_default
     )
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING ${columns}`,
    [
      userId, data.recipientName, data.recipientPhone, data.province,
      data.city, data.postalCode, data.fullAddress, data.plaque ?? null,
      data.unit ?? null, data.isDefault ?? false
    ]
  );
  return rows[0];
};

export const update = async (addressId, userId, data, db = pool) => {
  const { rows } = await db.query(
    `UPDATE addresses
     SET recipient_name = $3, recipient_phone = $4, province = $5,
         city = $6, postal_code = $7, full_address = $8,
         plaque = $9, unit = $10, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING ${columns}`,
    [
      addressId, userId, data.recipientName, data.recipientPhone,
      data.province, data.city, data.postalCode, data.fullAddress,
      data.plaque ?? null, data.unit ?? null
    ]
  );
  return rows[0] ?? null;
};

export const deleteById = async (addressId, userId, db = pool) => {
  const { rowCount } = await db.query(
    "DELETE FROM addresses WHERE id = $1 AND user_id = $2",
    [addressId, userId]
  );
  return rowCount > 0;
};

export const clearDefault = async (userId, db) => {
  await db.query(
    "UPDATE addresses SET is_default = FALSE, updated_at = NOW() WHERE user_id = $1 AND is_default = TRUE",
    [userId]
  );
};

export const setDefault = async (addressId, userId, db = pool) => {
  const { rows } = await db.query(
    `UPDATE addresses SET is_default = TRUE, updated_at = NOW()
     WHERE id = $1 AND user_id = $2 RETURNING ${columns}`,
    [addressId, userId]
  );
  return rows[0] ?? null;
};

export const exists = async (addressId, userId, db = pool) => {
  const { rows } = await db.query(
    "SELECT 1 FROM addresses WHERE id = $1 AND user_id = $2 LIMIT 1",
    [addressId, userId]
  );
  return rows.length > 0;
};
