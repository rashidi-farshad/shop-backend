import { pool } from "../../database/pool.js";

const publicColumns = `
  id, phone, first_name, last_name, role,
  phone_verified_at, created_at, updated_at
`;

export const findById = async (userId, db = pool) => {
  const { rows } = await db.query(
    `SELECT ${publicColumns} FROM users
     WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
    [userId]
  );
  return rows[0] ?? null;
};

export const updateProfile = async (userId, data, db = pool) => {
  const { rows } = await db.query(
    `UPDATE users
     SET first_name = $2, last_name = $3, updated_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING ${publicColumns}`,
    [userId, data.firstName, data.lastName]
  );
  return rows[0] ?? null;
};
