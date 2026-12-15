export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE reviews (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
      product_id INTEGER NOT NULL
        REFERENCES products(id) ON DELETE RESTRICT,

      rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT,

      status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE coupons (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      code VARCHAR(100) NOT NULL UNIQUE,

      discount_type VARCHAR(20) NOT NULL
        CHECK (discount_type IN ('percentage', 'fixed')),

      discount_value BIGINT NOT NULL CHECK (discount_value > 0),
      min_order_amount BIGINT NOT NULL DEFAULT 0
        CHECK (min_order_amount >= 0),
      max_discount_amount BIGINT
        CHECK (max_discount_amount IS NULL OR max_discount_amount > 0),

      usage_limit INTEGER
        CHECK (usage_limit IS NULL OR usage_limit > 0),
      used_count INTEGER NOT NULL DEFAULT 0
        CHECK (used_count >= 0),
      per_user_limit INTEGER
        CHECK (per_user_limit IS NULL OR per_user_limit > 0),

      starts_at TIMESTAMPTZ,
      expires_at TIMESTAMPTZ,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      CHECK (
        starts_at IS NULL
        OR expires_at IS NULL
        OR expires_at > starts_at
      )
    );

    CREATE TABLE coupon_usages (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      coupon_id INTEGER NOT NULL
        REFERENCES coupons(id) ON DELETE RESTRICT,
      user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
      order_id INTEGER NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

      discount_amount BIGINT NOT NULL CHECK (discount_amount >= 0),

      status VARCHAR(20) NOT NULL DEFAULT 'reserved'
        CHECK (status IN ('reserved', 'used', 'released')),

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      UNIQUE (coupon_id, user_id, order_id)
    );

    CREATE TABLE banners (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      image_url VARCHAR(500) NOT NULL,
      link_url VARCHAR(500),
      sort_order SMALLINT NOT NULL DEFAULT 0,
      starts_at TIMESTAMPTZ,
      expires_at TIMESTAMPTZ,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      CHECK (
        starts_at IS NULL
        OR expires_at IS NULL
        OR expires_at > starts_at
      )
    );

    CREATE TABLE site_settings (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      key VARCHAR(100) NOT NULL UNIQUE,
      value TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE pages (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      slug VARCHAR(220) NOT NULL UNIQUE,
      content TEXT NOT NULL,
      is_published BOOLEAN NOT NULL DEFAULT FALSE,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE shipping_settings (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      method VARCHAR(50) NOT NULL UNIQUE,
      title VARCHAR(150) NOT NULL,
      cost BIGINT NOT NULL DEFAULT 0 CHECK (cost >= 0),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_reviews_product_id
      ON reviews(product_id);

    CREATE INDEX idx_reviews_user_id
      ON reviews(user_id);

    CREATE INDEX idx_reviews_status
      ON reviews(status);

    CREATE INDEX idx_coupon_usages_coupon_user
      ON coupon_usages(coupon_id, user_id);

    CREATE INDEX idx_banners_active_dates
      ON banners(is_active, starts_at, expires_at);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS shipping_settings;
    DROP TABLE IF EXISTS pages;
    DROP TABLE IF EXISTS site_settings;
    DROP TABLE IF EXISTS banners;
    DROP TABLE IF EXISTS coupon_usages;
    DROP TABLE IF EXISTS coupons;
    DROP TABLE IF EXISTS reviews;
  `);
};
