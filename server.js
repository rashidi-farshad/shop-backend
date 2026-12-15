import app from "./src/app.js";
import { appConfig } from "./src/config/appConfig.js";
import { pool } from "./src/database/pool.js";
import { logger } from "./src/shared/logger.js";

const startServer = async () => {
  try {
    await pool.query("SELECT 1");

    logger.info("Database connected successfully");

    const server = app.listen(appConfig.port, () => {
      logger.info(`Server running on port ${appConfig.port}`);
    });

    server.on("error", (error) => {
      logger.fatal(error, "Server failed");
      process.exit(1);
    });
  } catch (error) {
    logger.fatal(error, "Failed to start server");
    process.exit(1);
  }
};

startServer();
