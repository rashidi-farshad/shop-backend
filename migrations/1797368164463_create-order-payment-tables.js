export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE orders (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

      order_number VARCHAR(50) NOT NULL UNIQUE,

      status VARCHAR(30) NOT NULL DEFAULT 'pending_payment'
        CHECK (status IN (
          'pending_payment',
          'paid',
          'processing',
          'shipped',
          'delivered',
          'cancelled',
          'refunded'
        )),

      subtotal BIGINT NOT NULL CHECK (subtotal >= 0),
      discount_amount BIGINT NOT NULL DEFAULT 0
        CHECK (discount_amount >= 0),
      shipping_cost BIGINT NOT NULL DEFAULT 0
        CHECK (shipping_cost >= 0),
      total_amount BIGINT NOT NULL CHECK (total_amount >= 0),

      recipient_name VARCHAR(150) NOT NULL,
      recipient_phone VARCHAR(15) NOT NULL,
      province VARCHAR(100) NOT NULL,
      city VARCHAR(100) NOT NULL,
      postal_code VARCHAR(10) NOT NULL,
      full_address TEXT NOT NULL,
      plaque VARCHAR(20),
      unit VARCHAR(20),

      tracking_code VARCHAR(100),

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE order_items (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      order_id INTEGER NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,
      variant_id INTEGER NOT NULL
        REFERENCES product_variants(id) ON DELETE RESTRICT,

      product_name VARCHAR(200) NOT NULL,
      sku VARCHAR(100) NOT NULL,
      color_name VARCHAR(50) NOT NULL,
      size_name VARCHAR(30) NOT NULL,

      unit_price BIGINT NOT NULL CHECK (unit_price >= 0),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      discount_amount BIGINT NOT NULL DEFAULT 0
        CHECK (discount_amount >= 0),
      total_price BIGINT NOT NULL CHECK (total_price >= 0),

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE payments (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      order_id INTEGER NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

      amount BIGINT NOT NULL CHECK (amount > 0),

      status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
          'pending',
          'success',
          'failed',
          'refunded'
        )),

      gateway VARCHAR(50) NOT NULL,
      authority VARCHAR(255),
      reference_id VARCHAR(255),
      paid_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE stock_reservations (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

      order_item_id INTEGER NOT NULL
        REFERENCES order_items(id) ON DELETE RESTRICT,

      variant_id INTEGER NOT NULL
        REFERENCES product_variants(id) ON DELETE RESTRICT,

      quantity INTEGER NOT NULL CHECK (quantity > 0),

      expires_at TIMESTAMPTZ NOT NULL,

      status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'consumed', 'released')),

      released_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_orders_user_id
      ON orders(user_id);

    CREATE INDEX idx_orders_status
      ON orders(status);

    CREATE INDEX idx_order_items_order_id
      ON order_items(order_id);

    CREATE INDEX idx_payments_order_id
      ON payments(order_id);

    CREATE INDEX idx_stock_reservations_order_item_id
      ON stock_reservations(order_item_id);

    CREATE INDEX idx_stock_reservations_variant_id
      ON stock_reservations(variant_id);

    CREATE INDEX idx_stock_reservations_expires_at
      ON stock_reservations(expires_at)
      WHERE status = 'active';
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS stock_reservations;
    DROP TABLE IF EXISTS payments;
    DROP TABLE IF EXISTS order_items;
    DROP TABLE IF EXISTS orders;
  `);
};
