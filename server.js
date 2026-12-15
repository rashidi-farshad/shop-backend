import app from "./src/app.js";
import { appConfig } from "./src/config/appConfig.js";
import { pool } from "./src/database/pool.js";

const startServer = async () => {
  try {
    await pool.query("SELECT 1");

    console.log("Database connected successfully");

    const server = app.listen(appConfig.port, () => {
      console.log(`Server running on port ${appConfig.port}`);
    });

    server.on("error", (error) => {
      console.error("Server error:", error);
      process.exit(1);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
