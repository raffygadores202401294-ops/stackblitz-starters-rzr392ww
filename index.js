const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// ✅ GET / — Health check
app.get('/', (req, res) => {
  res.send('Task Manager API is running!');
});

// ✅ GET /api/tasks — Retrieve all tasks
app.get('/api/tasks', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT tasks.*, categories.name AS category_name, categories.color
      FROM tasks
      LEFT JOIN categories ON tasks.category_id = categories.id
      ORDER BY tasks.id ASC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ POST /api/tasks — Create a new task
app.post('/api/tasks', async (req, res) => {
  const { title, category_id } = req.body;
  if (!title || !category_id) {
    return res
      .status(400)
      .json({ error: 'title and category_id are required' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO tasks (title, category_id, completed) VALUES ($1, $2, false) RETURNING *',
      [title, category_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ PUT /api/tasks/:id — Update task title or category
app.put('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  const { title, category_id } = req.body;
  try {
    const result = await pool.query(
      'UPDATE tasks SET title = COALESCE($1, title), category_id = COALESCE($2, category_id) WHERE id = $3 RETURNING *',
      [title, category_id, id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Task not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ PUT /api/tasks/:id/toggle — Toggle completed status
app.put('/api/tasks/:id/toggle', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'UPDATE tasks SET completed = NOT completed WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Task not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ DELETE /api/tasks/:id — Delete a task
app.delete('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'DELETE FROM tasks WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ GET /api/categories — Retrieve all categories
app.get('/api/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`Task Manager API is running on port ${port}`);
});
