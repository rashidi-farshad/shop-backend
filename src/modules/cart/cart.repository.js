import { pool } from "../../database/pool.js";

export const findOrCreateCart = async (userId, db = pool) => {
  const { rows } = await db.query(
    `INSERT INTO carts (user_id) VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
     RETURNING id, user_id, created_at, updated_at`,
    [userId],
  );
  return rows[0];
};

export const findCartByUserId = async (userId, db = pool) => {
  const { rows } = await db.query(
    `SELECT id, user_id, created_at, updated_at
     FROM carts WHERE user_id = $1 LIMIT 1`,
    [userId],
  );
  return rows[0] ?? null;
};

export const lockCart = async (cartId, db) => {
  const { rows } = await db.query(
    "SELECT id FROM carts WHERE id = $1 FOR UPDATE",
    [cartId],
  );
  return rows[0] ?? null;
};

export const findAvailableVariantForShare = async (variantId, db) => {
  const { rows } = await db.query(
    `WITH RECURSIVE active_categories AS (
       SELECT id, parent_id FROM categories WHERE is_active = TRUE AND parent_id IS NULL
       UNION ALL
       SELECT child.id, child.parent_id FROM categories child
       JOIN active_categories parent ON parent.id = child.parent_id
       WHERE child.is_active = TRUE
     )
     SELECT variant.id, variant.stock, product.id AS product_id
     FROM product_variants variant
     JOIN products product ON product.id = variant.product_id AND product.is_active = TRUE
     JOIN active_categories category ON category.id = product.category_id
     JOIN product_colors color ON color.id = variant.color_id
       AND color.product_id = variant.product_id AND color.is_active = TRUE
     JOIN product_sizes size ON size.id = variant.size_id
       AND size.product_id = variant.product_id AND size.is_active = TRUE
     WHERE variant.id = $1 AND variant.is_active = TRUE
     FOR SHARE OF variant`,
    [variantId],
  );
  return rows[0] ?? null;
};

export const findCartItemByVariant = async (cartId, variantId, db) => {
  const { rows } = await db.query(
    `SELECT id, quantity FROM cart_items
     WHERE cart_id = $1 AND variant_id = $2 FOR UPDATE`,
    [cartId, variantId],
  );
  return rows[0] ?? null;
};

export const upsertCartItem = async (cartId, variantId, quantity, db) => {
  const { rows } = await db.query(
    `INSERT INTO cart_items (cart_id, variant_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (cart_id, variant_id) DO UPDATE SET
       quantity = EXCLUDED.quantity, updated_at = NOW()
     RETURNING id, cart_id, variant_id, quantity, created_at, updated_at`,
    [cartId, variantId, quantity],
  );
  return rows[0];
};

export const findCartItemById = async (cartId, itemId, db) => {
  const { rows } = await db.query(
    `SELECT id, cart_id, variant_id, quantity
     FROM cart_items WHERE cart_id = $1 AND id = $2 LIMIT 1 FOR UPDATE`,
    [cartId, itemId],
  );
  return rows[0] ?? null;
};

export const updateCartItemQuantity = async (cartId, itemId, quantity, db) => {
  const { rows } = await db.query(
    `UPDATE cart_items SET quantity = $3, updated_at = NOW()
     WHERE cart_id = $1 AND id = $2
     RETURNING id, cart_id, variant_id, quantity, created_at, updated_at`,
    [cartId, itemId, quantity],
  );
  return rows[0] ?? null;
};

export const deleteCartItem = async (cartId, itemId, db) => {
  const { rowCount } = await db.query(
    "DELETE FROM cart_items WHERE cart_id = $1 AND id = $2",
    [cartId, itemId],
  );
  return rowCount > 0;
};

export const listCartItems = async (cartId, db = pool) => {
  const { rows } = await db.query(
    `WITH RECURSIVE active_categories AS (
       SELECT id, parent_id FROM categories WHERE is_active = TRUE AND parent_id IS NULL
       UNION ALL
       SELECT child.id, child.parent_id FROM categories child
       JOIN active_categories parent ON parent.id = child.parent_id
       WHERE child.is_active = TRUE
     )
     SELECT item.id, item.variant_id, item.quantity, item.created_at, item.updated_at,
            product.id AS product_id, product.name AS product_name, product.slug AS product_slug,
            product.is_active AS product_is_active, category.id IS NOT NULL AS category_is_active,
            variant.sku, variant.stock,
            color.name AS color_name, color.color_code,
            size.name AS size_name,
            product.price,
            product.discount_percent,
            FLOOR(product.price::numeric * (100 - product.discount_percent) / 100)::bigint AS unit_price,
            FLOOR(product.price::numeric * (100 - product.discount_percent) / 100) * item.quantity AS line_total,
            (variant.is_active AND product.is_active AND category.id IS NOT NULL
              AND color.is_active AND size.is_active AND variant.stock >= item.quantity) AS is_available,
            main_image.image_url AS main_image_url
     FROM cart_items item
     JOIN product_variants variant ON variant.id = item.variant_id
     JOIN products product ON product.id = variant.product_id
     LEFT JOIN active_categories category ON category.id = product.category_id
     JOIN product_colors color ON color.id = variant.color_id AND color.product_id = variant.product_id
     JOIN product_sizes size ON size.id = variant.size_id AND size.product_id = variant.product_id
     LEFT JOIN LATERAL (
       SELECT image_url FROM product_images
       WHERE product_id = product.id
       ORDER BY is_main DESC, sort_order ASC, id ASC LIMIT 1
     ) main_image ON TRUE
     WHERE item.cart_id = $1
     ORDER BY item.created_at ASC, item.id ASC`,
    [cartId],
  );
  return rows;
};
