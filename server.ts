import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("jaguaria.db");

// Inicializar Banco de Dados
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER,
    title TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT,
    role TEXT,
    text TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(session_id) REFERENCES sessions(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());

  // --- API ROUTES ---

  // Auth Simples
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    let user = db.prepare("SELECT * FROM users WHERE username = ?").get(username) as any;
    
    if (!user) {
      const info = db.prepare("INSERT INTO users (username, password) VALUES (?, ?)").run(username, password);
      user = { id: info.lastInsertRowid, username };
    } else if (user.password !== password) {
      return res.status(401).json({ error: "Senha incorreta, pro player!" });
    }

    res.cookie("user_id", user.id, { httpOnly: true, sameSite: 'none', secure: true });
    res.json({ id: user.id, username: user.username });
  });

  app.get("/api/me", (req, res) => {
    const userId = req.cookies.user_id;
    if (!userId) return res.status(401).json({ error: "Não logado" });
    const user = db.prepare("SELECT id, username FROM users WHERE id = ?").get(userId);
    res.json(user);
  });

  app.post("/api/logout", (req, res) => {
    res.clearCookie("user_id");
    res.json({ success: true });
  });

  // Chats
  app.get("/api/sessions", (req, res) => {
    const sessions = db.prepare("SELECT * FROM sessions ORDER BY created_at DESC").all();
    res.json(sessions);
  });

  app.post("/api/sessions", (req, res) => {
    const { id, title } = req.body;
    db.prepare("INSERT INTO sessions (id, user_id, title) VALUES (?, ?, ?)").run(id, 1, title);
    res.json({ success: true });
  });

  app.delete("/api/sessions/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM messages WHERE session_id = ?").run(id);
    db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
    res.json({ success: true });
  });

  app.get("/api/sessions/:id/messages", (req, res) => {
    const { id } = req.params;
    const messages = db.prepare("SELECT role, text FROM messages WHERE session_id = ? ORDER BY created_at ASC").all(id);
    res.json(messages);
  });

  app.post("/api/messages", (req, res) => {
    const { session_id, role, text } = req.body;
    db.prepare("INSERT INTO messages (session_id, role, text) VALUES (?, ?, ?)").run(session_id, role, text);
    res.json({ success: true });
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
