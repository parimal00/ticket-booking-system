import "dotenv/config";

import app from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./database/pool.js";

async function bootstrap(): Promise<void> {
  await pool.query("SELECT 1");

  console.log("PostgreSQL connected successfully");

  app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
}

bootstrap().catch((error: unknown) => {
  console.error("Application startup failed:", error);
  process.exit(1);
});