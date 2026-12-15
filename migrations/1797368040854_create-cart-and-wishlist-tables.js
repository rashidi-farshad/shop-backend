export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE carts (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id INTEGER NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE cart_items (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      cart_id INTEGER NOT NULL
        REFERENCES carts(id) ON DELETE CASCADE,
      variant_id INTEGER NOT NULL
        REFERENCES product_variants(id) ON DELETE RESTRICT,
      quantity INTEGER NOT NULL DEFAULT 1
        CHECK (quantity > 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      UNIQUE (cart_id, variant_id)
    );

    CREATE TABLE wishlists (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id INTEGER NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE wishlist_items (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      wishlist_id INTEGER NOT NULL
        REFERENCES wishlists(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL
        REFERENCES products(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      UNIQUE (wishlist_id, product_id)
    );

    CREATE INDEX idx_cart_items_variant_id
      ON cart_items(variant_id);

    CREATE INDEX idx_wishlist_items_product_id
      ON wishlist_items(product_id);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS wishlist_items;
    DROP TABLE IF EXISTS wishlists;
    DROP TABLE IF EXISTS cart_items;
    DROP TABLE IF EXISTS carts;
  `);
};
