import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pool = process.env.DATABASE_URL 
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  : null;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", db: pool ? "connected" : "local-only" });
  });

  // Memories CRUD (Sync endpoint)
  app.post("/api/sync", async (req, res) => {
    if (!pool) {
      return res.status(503).json({ error: "Database not configured for sync" });
    }

    const { memories } = req.body;
    // Simple upsert logic for memories
    try {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const memory of memories) {
          await client.query(
            `INSERT INTO memories (id, title, description, tags, people, location, date, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             ON CONFLICT (id) DO UPDATE SET
               title = EXCLUDED.title,
               description = EXCLUDED.description,
               tags = EXCLUDED.tags,
               people = EXCLUDED.people,
               location = EXCLUDED.location,
               date = EXCLUDED.date,
               updated_at = EXCLUDED.updated_at`,
            [
              memory.id,
              memory.title,
              memory.description,
              JSON.stringify(memory.tags),
              JSON.stringify(memory.people),
              JSON.stringify(memory.location),
              memory.date,
              memory.createdAt,
              memory.updatedAt,
            ]
          );
        }
        await client.query("COMMIT");
        res.json({ success: true });
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error("Sync error:", err);
      res.status(500).json({ error: "Sync failed" });
    }
  });

  app.get("/api/memories", async (req, res) => {
    if (!pool) return res.json([]);
    try {
      const result = await pool.query("SELECT * FROM memories ORDER BY date DESC");
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Fetch failed" });
    }
  });

  // Table initialization (internal)
  if (pool) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS memories (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT,
          tags JSONB DEFAULT '[]',
          people JSONB DEFAULT '[]',
          location JSONB,
          date TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `);
      console.log("Database initialized");
    } catch (err) {
      console.error("Database initialization failed:", err);
    }
  }

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
