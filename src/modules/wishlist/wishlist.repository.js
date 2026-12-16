import { pool } from "../../database/pool.js";

export const findWishlistByUserId = async (userId, db = pool) => {
  const { rows } = await db.query(
    "SELECT id, user_id, created_at FROM wishlists WHERE user_id = $1 LIMIT 1",
    [userId],
  );
  return rows[0] ?? null;
};

export const findOrCreateWishlist = async (userId, db) => {
  const { rows } = await db.query(
    `INSERT INTO wishlists (user_id) VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
     RETURNING id, user_id, created_at`,
    [userId],
  );
  return rows[0];
};

export const findActiveProductForShare = async (productId, db) => {
  const { rows } = await db.query(
    `WITH RECURSIVE active_categories AS (
       SELECT id, parent_id FROM categories WHERE is_active = TRUE AND parent_id IS NULL
       UNION ALL
       SELECT child.id, child.parent_id FROM categories child
       JOIN active_categories parent ON parent.id = child.parent_id
       WHERE child.is_active = TRUE
     )
     SELECT product.id FROM products product
     JOIN active_categories category ON category.id = product.category_id
     WHERE product.id = $1 AND product.is_active = TRUE
     FOR SHARE OF product`,
    [productId],
  );
  return rows[0] ?? null;
};

export const listWishlistItems = async (wishlistId, db = pool) => {
  const { rows } = await db.query(
    `WITH RECURSIVE active_categories AS (
       SELECT id, parent_id FROM categories WHERE is_active = TRUE AND parent_id IS NULL
       UNION ALL
       SELECT child.id, child.parent_id FROM categories child
       JOIN active_categories parent ON parent.id = child.parent_id
       WHERE child.is_active = TRUE
     )
     SELECT item.id, item.product_id, item.created_at,
            product.name AS product_name, product.slug AS product_slug,
            product.price, product.discount_percent,
            FLOOR(product.price::numeric * (100 - product.discount_percent) / 100)::bigint AS discounted_price,
            product.is_active AND category.id IS NOT NULL AS is_available,
            main_image.image_url AS main_image_url
     FROM wishlist_items item
     JOIN products product ON product.id = item.product_id
     LEFT JOIN active_categories category ON category.id = product.category_id
     LEFT JOIN LATERAL (
       SELECT image_url FROM product_images
       WHERE product_id = product.id
       ORDER BY is_main DESC, sort_order ASC, id ASC LIMIT 1
     ) main_image ON TRUE
     WHERE item.wishlist_id = $1
     ORDER BY item.created_at DESC, item.id DESC`,
    [wishlistId],
  );
  return rows;
};

export const addWishlistItem = async (wishlistId, productId, db) => {
  const { rows } = await db.query(
    `INSERT INTO wishlist_items (wishlist_id, product_id)
     VALUES ($1, $2)
     ON CONFLICT (wishlist_id, product_id) DO UPDATE
       SET product_id = EXCLUDED.product_id
     RETURNING id, wishlist_id, product_id, created_at`,
    [wishlistId, productId],
  );
  return rows[0];
};

export const removeWishlistItem = async (wishlistId, productId, db) => {
  const { rowCount } = await db.query(
    "DELETE FROM wishlist_items WHERE wishlist_id = $1 AND product_id = $2",
    [wishlistId, productId],
  );
  return rowCount > 0;
};
