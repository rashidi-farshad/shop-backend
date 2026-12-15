import pg from "pg";
import { appConfig } from "../config/appConfig.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: appConfig.database.uri,

  // حداکثر تعداد اتصال‌های هم‌زمان
  max: 10,

  // مدت انتظار برای گرفتن اتصال (میلی‌ثانیه)
  connectionTimeoutMillis: 5000,

  // مدت نگهداری اتصال بدون استفاده (میلی‌ثانیه)
  idleTimeoutMillis: 30000,
});

// مدیریت خطاهای اتصال‌های بلااستفاده
pool.on("error", (error) => {
  console.error("Unexpected database error:", error);
});
