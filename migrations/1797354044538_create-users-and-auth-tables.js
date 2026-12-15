export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE users (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      phone VARCHAR(15) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      first_name VARCHAR(100),
      last_name VARCHAR(100),
      role VARCHAR(20) NOT NULL DEFAULT 'customer'
        CHECK (role IN ('customer', 'admin')),
      phone_verified_at TIMESTAMPTZ,
      deleted_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE refresh_tokens (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash VARCHAR(255) NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      revoked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE otp_codes (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      phone VARCHAR(15) NOT NULL,
      code_hash VARCHAR(255) NOT NULL,
      purpose VARCHAR(30) NOT NULL
        CHECK (purpose IN ('register', 'password_reset', 'password_change')),
      expires_at TIMESTAMPTZ NOT NULL,
      attempt_count INTEGER NOT NULL DEFAULT 0
        CHECK (attempt_count >= 0),
      consumed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE addresses (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_name VARCHAR(150) NOT NULL,
      recipient_phone VARCHAR(15) NOT NULL,
      province VARCHAR(100) NOT NULL,
      city VARCHAR(100) NOT NULL,
      postal_code VARCHAR(10) NOT NULL,
      full_address TEXT NOT NULL,
      plaque VARCHAR(20),
      unit VARCHAR(20),
      is_default BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_refresh_tokens_user_id
      ON refresh_tokens(user_id);

    CREATE INDEX idx_otp_codes_phone_purpose
      ON otp_codes(phone, purpose);

    CREATE INDEX idx_otp_codes_expires_at
      ON otp_codes(expires_at);

    CREATE INDEX idx_addresses_user_id
      ON addresses(user_id);

    CREATE UNIQUE INDEX idx_addresses_one_default_per_user
      ON addresses(user_id)
      WHERE is_default = TRUE;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS addresses;
    DROP TABLE IF EXISTS otp_codes;
    DROP TABLE IF EXISTS refresh_tokens;
    DROP TABLE IF EXISTS users;
  `);
};
