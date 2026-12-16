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

export const lockUserForAddressWrite = async (userId, db) => {
  await db.query("SELECT id FROM users WHERE id = $1 FOR UPDATE", [userId]);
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
  const fields = {
    recipientName: "recipient_name",
    recipientPhone: "recipient_phone",
    province: "province",
    city: "city",
    postalCode: "postal_code",
    fullAddress: "full_address",
    plaque: "plaque",
    unit: "unit",
  };
  const entries = Object.entries(data).filter(([key]) => fields[key]);
  if (entries.length === 0) return findById(addressId, userId, db);

  const assignments = entries.map(
    ([key], index) => `${fields[key]} = $${index + 3}`,
  );
  const values = entries.map(([, value]) => value);
  const { rows } = await db.query(
    `UPDATE addresses
     SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING ${columns}`,
    [addressId, userId, ...values]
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
