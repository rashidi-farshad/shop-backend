import { pool } from "../../database/pool.js";

const discountedPrice = "FLOOR(p.price::numeric * (100 - p.discount_percent) / 100)::bigint";
const sortSql = {
  newest: "p.created_at DESC, p.id DESC",
  price_asc: "discounted_price ASC, p.id ASC",
  price_desc: "discounted_price DESC, p.id DESC",
  name_asc: "p.name ASC, p.id ASC",
};

const productFields = `
  p.id, p.category_id, p.name, p.slug, p.description, p.price,
  p.discount_percent, ${discountedPrice} AS discounted_price, p.is_active,
  p.created_at, p.updated_at
`;

const productDetails = (includeInactive = false) => `
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', image.id, 'image_url', image.image_url,
      'sort_order', image.sort_order, 'is_main', image.is_main
    ) ORDER BY image.is_main DESC, image.sort_order ASC, image.id ASC)
    FROM product_images image WHERE image.product_id = p.id
  ), '[]'::jsonb) AS images,
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', variant.id, 'sku', variant.sku, 'stock', variant.stock,
      'is_active', variant.is_active,
      'color', jsonb_build_object('id', color.id, 'name', color.name, 'color_code', color.color_code),
      'size', jsonb_build_object('id', size.id, 'name', size.name)
    ) ORDER BY color.name, size.name, variant.id)
    FROM product_variants variant
    JOIN product_colors color ON color.id = variant.color_id AND color.product_id = variant.product_id
    JOIN product_sizes size ON size.id = variant.size_id AND size.product_id = variant.product_id
    WHERE variant.product_id = p.id ${includeInactive ? "" : "AND variant.is_active = TRUE AND color.is_active = TRUE AND size.is_active = TRUE"}
  ), '[]'::jsonb) AS variants
`;

const activeCategoryCte = `WITH RECURSIVE active_categories AS (
  SELECT * FROM categories WHERE is_active = TRUE AND parent_id IS NULL
  UNION ALL
  SELECT child.* FROM categories child
  JOIN active_categories parent ON parent.id = child.parent_id
  WHERE child.is_active = TRUE
)`;

const buildFilters = (filters) => {
  const clauses = ["p.is_active = TRUE", "category.is_active = TRUE"];
  const values = [];
  const bind = (value) => {
    values.push(value);
    return `$${values.length}`;
  };

  if (filters.q) {
    const escapedSearch = filters.q.replace(/[\\%_]/g, "\\$&");
    const parameter = bind(`%${escapedSearch}%`);
    clauses.push(`(p.name ILIKE ${parameter} ESCAPE E'\\\\' OR COALESCE(p.description, '') ILIKE ${parameter} ESCAPE E'\\\\')`);
  }
  if (filters.categoryId) clauses.push(`p.category_id = ${bind(filters.categoryId)}`);
  if (filters.minPrice !== undefined) clauses.push(`${discountedPrice} >= ${bind(filters.minPrice)}`);
  if (filters.maxPrice !== undefined) clauses.push(`${discountedPrice} <= ${bind(filters.maxPrice)}`);
  if (filters.sizeId || filters.colorId) {
    const variantClauses = [
      "variant.product_id = p.id", "variant.is_active = TRUE",
      "color.is_active = TRUE", "size.is_active = TRUE",
    ];
    if (filters.colorId) variantClauses.push(`color.id = ${bind(filters.colorId)}`);
    if (filters.sizeId) variantClauses.push(`size.id = ${bind(filters.sizeId)}`);
    clauses.push(`EXISTS (
      SELECT 1 FROM product_variants variant
      JOIN product_colors color ON color.id = variant.color_id AND color.product_id = variant.product_id
      JOIN product_sizes size ON size.id = variant.size_id AND size.product_id = variant.product_id
      WHERE ${variantClauses.join(" AND ")}
    )`);
  }

  return { where: clauses.join(" AND "), values };
};

export const listActiveCategories = async (db = pool) => {
  const { rows } = await db.query(
    `${activeCategoryCte}
     SELECT category.id, category.parent_id, category.name, category.slug,
            category.description
     FROM active_categories category
     ORDER BY category.parent_id NULLS FIRST, category.name ASC, category.id ASC`,
  );
  return rows;
};

export const listAdminCategories = async (db = pool) => {
  const { rows } = await db.query(
    `SELECT id, parent_id, name, slug, description, is_active, created_at, updated_at
     FROM categories ORDER BY parent_id NULLS FIRST, name ASC, id ASC`,
  );
  return rows;
};

export const findCategoryById = async (id, db = pool) => {
  const { rows } = await db.query("SELECT id, parent_id, is_active FROM categories WHERE id = $1 LIMIT 1", [id]);
  return rows[0] ?? null;
};

export const isDescendantCategory = async (categoryId, possibleAncestorId, db = pool) => {
  const { rows } = await db.query(
    `WITH RECURSIVE descendants AS (
       SELECT id, parent_id FROM categories WHERE id = $1
       UNION ALL
       SELECT category.id, category.parent_id
       FROM categories category JOIN descendants d ON category.parent_id = d.id
     )
     SELECT 1 FROM descendants WHERE id = $2 LIMIT 1`,
    [categoryId, possibleAncestorId],
  );
  return rows.length > 0;
};

export const createCategory = async (data, db = pool) => {
  const { rows } = await db.query(
    `INSERT INTO categories (parent_id, name, slug, description, is_active)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, parent_id, name, slug, description, is_active, created_at, updated_at`,
    [data.parentId ?? null, data.name, data.slug, data.description ?? null, data.isActive ?? true],
  );
  return rows[0];
};

export const updateCategory = async (id, data, db = pool) => {
  const columns = { parentId: "parent_id", name: "name", slug: "slug", description: "description", isActive: "is_active" };
  const entries = Object.entries(data).filter(([key]) => columns[key]);
  const values = entries.map(([, value]) => value);
  const assignments = entries.map(([key], index) => `${columns[key]} = $${index + 2}`);
  const { rows } = await db.query(
    `UPDATE categories SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $1
     RETURNING id, parent_id, name, slug, description, is_active, created_at, updated_at`,
    [id, ...values],
  );
  return rows[0] ?? null;
};

export const findActiveProductBySlug = async (slug, db = pool) => {
  const { rows } = await db.query(
    `${activeCategoryCte}
     SELECT ${productFields}, category.name AS category_name, category.slug AS category_slug,
            ${productDetails()}
     FROM products p JOIN active_categories category ON category.id = p.category_id
     WHERE p.slug = $1 AND p.is_active = TRUE
     LIMIT 1`,
    [slug],
  );
  return rows[0] ?? null;
};

export const listActiveProducts = async (filters, db = pool) => {
  const { where, values } = buildFilters(filters);
  const countResult = await db.query(
    `${activeCategoryCte}
     SELECT COUNT(*)::int AS total
     FROM products p JOIN active_categories category ON category.id = p.category_id
     WHERE ${where}`,
    values,
  );
  const offset = (filters.page - 1) * filters.limit;
  const rowsResult = await db.query(
    `${activeCategoryCte}
     SELECT ${productFields}, category.name AS category_name, category.slug AS category_slug,
            ${productDetails()}
     FROM products p JOIN active_categories category ON category.id = p.category_id
     WHERE ${where}
     ORDER BY ${sortSql[filters.sort]}
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, filters.limit, offset],
  );
  return { items: rowsResult.rows, total: countResult.rows[0].total };
};

export const findAdminProductById = async (id, db = pool) => {
  const { rows } = await db.query(
    `SELECT ${productFields}, ${productDetails(true)}
     FROM products p WHERE p.id = $1 LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
};

export const createProduct = async (data, db) => {
  const { rows } = await db.query(
    `INSERT INTO products (category_id, name, slug, description, price, discount_percent, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [data.categoryId, data.name, data.slug, data.description ?? null, data.price, data.discountPercent ?? 0, data.isActive ?? true],
  );
  return rows[0];
};

export const updateProduct = async (id, data, db) => {
  const columns = { categoryId: "category_id", name: "name", slug: "slug", description: "description", price: "price", discountPercent: "discount_percent", isActive: "is_active" };
  const entries = Object.entries(data).filter(([key]) => columns[key]);
  if (!entries.length) return findAdminProductById(id, db);
  const values = entries.map(([, value]) => value);
  const assignments = entries.map(([key], index) => `${columns[key]} = $${index + 2}`);
  const { rows } = await db.query(
    `UPDATE products SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $1 RETURNING id`,
    [id, ...values],
  );
  return rows[0] ?? null;
};

export const replaceProductImages = async (productId, images, db) => {
  await db.query("DELETE FROM product_images WHERE product_id = $1", [productId]);
  for (const [index, image] of images.entries()) {
    await db.query(
      `INSERT INTO product_images (product_id, image_url, sort_order, is_main)
       VALUES ($1, $2, $3, $4)`,
      [productId, image.imageUrl, image.sortOrder ?? index, image.isMain ?? false],
    );
  }
};

export const createProductVariant = async (productId, data, db) => {
  const colorResult = await db.query(
    `INSERT INTO product_colors (product_id, name, color_code)
     VALUES ($1, $2, $3)
     ON CONFLICT (product_id, name) DO UPDATE SET
       color_code = COALESCE(EXCLUDED.color_code, product_colors.color_code), is_active = TRUE
     RETURNING id`,
    [productId, data.colorName, data.colorCode ?? null],
  );
  const sizeResult = await db.query(
    `INSERT INTO product_sizes (product_id, name)
     VALUES ($1, $2)
     ON CONFLICT (product_id, name) DO UPDATE SET is_active = TRUE
     RETURNING id`,
    [productId, data.sizeName],
  );
  const { rows } = await db.query(
    `INSERT INTO product_variants (product_id, color_id, size_id, sku, stock, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, product_id, color_id, size_id, sku, stock, is_active, created_at, updated_at`,
    [productId, colorResult.rows[0].id, sizeResult.rows[0].id, data.sku, data.stock ?? 0, data.isActive ?? true],
  );
  return rows[0];
};

export const updateProductVariant = async (productId, variantId, data, db) => {
  const columns = { sku: "sku", stock: "stock", isActive: "is_active" };
  const entries = Object.entries(data).filter(([key]) => columns[key]);
  const values = entries.map(([, value]) => value);
  const assignments = entries.map(([key], index) => `${columns[key]} = $${index + 3}`);
  const { rows } = await db.query(
    `UPDATE product_variants SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE product_id = $1 AND id = $2
     RETURNING id, product_id, color_id, size_id, sku, stock, is_active, created_at, updated_at`,
    [productId, variantId, ...values],
  );
  return rows[0] ?? null;
};
