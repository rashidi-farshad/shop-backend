export const up = (pgm) => {
  pgm.sql(`
    -- 1. Allow phone reuse after soft delete
    ALTER TABLE users
      DROP CONSTRAINT users_phone_key;

    CREATE UNIQUE INDEX idx_users_active_phone
      ON users(phone)
      WHERE deleted_at IS NULL;


    -- 2. Allow OTP for login
    ALTER TABLE otp_codes
      DROP CONSTRAINT otp_codes_purpose_check;

    ALTER TABLE otp_codes
      ADD CONSTRAINT otp_codes_purpose_check
      CHECK (
        purpose IN (
          'register',
          'login',
          'password_reset',
          'password_change'
        )
      );


    -- 3. Fix stock reservations
    ALTER TABLE stock_reservations
      DROP CONSTRAINT stock_reservations_variant_id_fkey;

    ALTER TABLE stock_reservations
      DROP COLUMN variant_id;

    ALTER TABLE stock_reservations
      ADD CONSTRAINT stock_reservations_order_item_id_key
      UNIQUE (order_item_id);


    -- 4. Limit percentage coupon discount to 100
    ALTER TABLE coupons
      DROP CONSTRAINT coupons_discount_value_check;

    ALTER TABLE coupons
      ADD CONSTRAINT coupons_discount_value_check
      CHECK (
        discount_value > 0
        AND (
          discount_type <> 'percentage'
          OR discount_value <= 100
        )
      );


    -- 5. Allow only one main image per product
    CREATE UNIQUE INDEX idx_product_images_one_main_per_product
      ON product_images(product_id)
      WHERE is_main = TRUE;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    -- 5. Remove main image restriction
    DROP INDEX IF EXISTS idx_product_images_one_main_per_product;


    -- 4. Restore previous coupon constraint
    ALTER TABLE coupons
      DROP CONSTRAINT coupons_discount_value_check;

    ALTER TABLE coupons
      ADD CONSTRAINT coupons_discount_value_check
      CHECK (discount_value > 0);


    -- 3. Restore variant_id in stock reservations
    ALTER TABLE stock_reservations
      DROP CONSTRAINT stock_reservations_order_item_id_key;

    ALTER TABLE stock_reservations
      ADD COLUMN variant_id INTEGER;

    UPDATE stock_reservations sr
    SET variant_id = oi.variant_id
    FROM order_items oi
    WHERE oi.id = sr.order_item_id;

    ALTER TABLE stock_reservations
      ALTER COLUMN variant_id SET NOT NULL;

    ALTER TABLE stock_reservations
      ADD CONSTRAINT stock_reservations_variant_id_fkey
      FOREIGN KEY (variant_id)
      REFERENCES product_variants(id)
      ON DELETE RESTRICT;


    -- 2. Remove login from OTP purposes
    ALTER TABLE otp_codes
      DROP CONSTRAINT otp_codes_purpose_check;

    ALTER TABLE otp_codes
      ADD CONSTRAINT otp_codes_purpose_check
      CHECK (
        purpose IN (
          'register',
          'password_reset',
          'password_change'
        )
      );


    -- 1. Restore original phone uniqueness
    DROP INDEX IF EXISTS idx_users_active_phone;

    ALTER TABLE users
      ADD CONSTRAINT users_phone_key UNIQUE (phone);
  `);
};
