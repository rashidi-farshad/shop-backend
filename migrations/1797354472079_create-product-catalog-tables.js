export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE categories (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      parent_id INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
      name VARCHAR(100) NOT NULL,
      slug VARCHAR(120) NOT NULL UNIQUE,
      description TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE products (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      name VARCHAR(200) NOT NULL,
      slug VARCHAR(220) NOT NULL UNIQUE,
      description TEXT,
      price BIGINT NOT NULL CHECK (price >= 0),
      discount_percent SMALLINT NOT NULL DEFAULT 0
        CHECK (discount_percent BETWEEN 0 AND 100),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE product_images (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      image_url VARCHAR(500) NOT NULL,
      sort_order SMALLINT NOT NULL DEFAULT 0,
      is_main BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE product_colors (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name VARCHAR(50) NOT NULL,
      color_code VARCHAR(7),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      UNIQUE (product_id, id),
      UNIQUE (product_id, name)
    );

    CREATE TABLE product_sizes (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name VARCHAR(30) NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      UNIQUE (product_id, id),
      UNIQUE (product_id, name)
    );

    CREATE TABLE product_variants (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
      color_id INTEGER NOT NULL,
      size_id INTEGER NOT NULL,
      sku VARCHAR(100) NOT NULL UNIQUE,
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      UNIQUE (product_id, color_id, size_id),

      FOREIGN KEY (product_id, color_id)
        REFERENCES product_colors(product_id, id) ON DELETE RESTRICT,

      FOREIGN KEY (product_id, size_id)
        REFERENCES product_sizes(product_id, id) ON DELETE RESTRICT
    );

    CREATE INDEX idx_categories_parent_id ON categories(parent_id);
    CREATE INDEX idx_products_category_id ON products(category_id);
    CREATE INDEX idx_product_images_product_id ON product_images(product_id);
    CREATE INDEX idx_product_variants_product_id ON product_variants(product_id);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS product_variants;
    DROP TABLE IF EXISTS product_sizes;
    DROP TABLE IF EXISTS product_colors;
    DROP TABLE IF EXISTS product_images;
    DROP TABLE IF EXISTS products;
    DROP TABLE IF EXISTS categories;
  `);
};
