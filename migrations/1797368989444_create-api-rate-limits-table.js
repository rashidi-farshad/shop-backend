export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE api_rate_limits (
      key VARCHAR(64) PRIMARY KEY,
      window_started_at TIMESTAMPTZ NOT NULL,
      hit_count INTEGER NOT NULL CHECK (hit_count > 0)
    );
  `);
};

export const down = (pgm) => {
  pgm.sql("DROP TABLE IF EXISTS api_rate_limits;");
};
