const contractJson = require("../prisma/contract.json");

let dbInstance = null;
let dbPromise = null;

/**
 * Returns the shared Prisma 8 PostgreSQL runtime client.
 * Constructed once at module level so Express routes reuse the same connection pool.
 * Uses dynamic import() because @prisma/orm-postgres is ESM while the backend is CommonJS.
 */
async function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  if (!dbPromise) {
    dbPromise = (async () => {
      const url = process.env.DATABASE_URL;
      if (!url) {
        throw new Error(
          "DATABASE_URL is missing. Make sure dotenv is loaded and backend/.env is configured."
        );
      }

      const [{ default: postgres }, { contractFromJson }] = await Promise.all([
        import("@prisma/orm-postgres/runtime"),
        import("@prisma/orm-postgres/static"),
      ]);

      const contract = contractFromJson(contractJson);
      dbInstance = postgres({ contract, url });
      return dbInstance;
    })().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }

  return dbPromise;
}

/**
 * Cleanly closes the PostgreSQL connection pool (useful for scripts or graceful shutdown).
 */
async function closeDb() {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    dbPromise = null;
  }
}

module.exports = { getDb, closeDb };
