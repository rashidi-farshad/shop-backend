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
  const fields = {
    firstName: "first_name",
    lastName: "last_name",
  };
  const entries = Object.entries(data).filter(([key]) => fields[key]);
  if (entries.length === 0) return findById(userId, db);

  const assignments = entries.map(
    ([key], index) => `${fields[key]} = $${index + 2}`,
  );
  const values = entries.map(([, value]) => value);
  const { rows } = await db.query(
    `UPDATE users
     SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING ${publicColumns}`,
    [userId, ...values]
  );
  return rows[0] ?? null;
};
