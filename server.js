const express = require("express");
const Database = require("better-sqlite3");
const cors = require("cors");
const path = require("path");

const app = express();
const db = new Database("todos.db");

// ─── DB setup ─────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    text      TEXT    NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT   NOT NULL DEFAULT (datetime('now'))
  )
`);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Routes ───────────────────────────────────────────────────────────────────
// GET all todos
app.get("/api/todos", (req, res) => {
  const todos = db.prepare("SELECT * FROM todos ORDER BY id ASC").all();
  res.json(todos.map(t => ({ ...t, completed: t.completed === 1 })));
});

// POST new todo
app.post("/api/todos", (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: "Text is required" });
  const result = db.prepare("INSERT INTO todos (text) VALUES (?)").run(text.trim());
  const todo = db.prepare("SELECT * FROM todos WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ ...todo, completed: false });
});

// PATCH toggle completed
app.patch("/api/todos/:id", (req, res) => {
  const { id } = req.params;
  const todo = db.prepare("SELECT * FROM todos WHERE id = ?").get(id);
  if (!todo) return res.status(404).json({ error: "Not found" });
  db.prepare("UPDATE todos SET completed = ? WHERE id = ?").run(todo.completed ? 0 : 1, id);
  res.json({ ...todo, completed: !todo.completed });
});

// DELETE todo
app.delete("/api/todos/:id", (req, res) => {
  const { id } = req.params;
  db.prepare("DELETE FROM todos WHERE id = ?").run(id);
  res.status(204).end();
});

// ─── Static files (after API routes) ─────────────────────────────────────────
app.use(express.static(path.join(__dirname)));

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3333;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
