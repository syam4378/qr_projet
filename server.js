const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || 'Syam@8056',
  database: process.env.DB_NAME || 'qr_users',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

function testConnection() {
  pool.getConnection((err, connection) => {
    if (err) {
      console.log('⏳ Waiting for MySQL...');
      setTimeout(testConnection, 3000);
    } else {
      console.log('✅ MySQL connected successfully');
      connection.query(`CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL,
        phone VARCHAR(20),
        address TEXT,
        date_of_birth DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`, (err) => {
        if (err) console.log('❌ Table error:', err.message);
        else console.log('✅ Table ready');
        connection.release();
      });
    }
  });
}

testConnection();

app.post('/api/users', (req, res) => {
  const { user_id, name, email, phone, address, date_of_birth } = req.body;
  if (!user_id || !name || !email) {
    return res.status(400).json({ error: 'user_id, name and email are required' });
  }
  const sql = `INSERT INTO users (user_id, name, email, phone, address, date_of_birth) VALUES (?, ?, ?, ?, ?, ?)`;
  pool.query(sql, [user_id, name, email, phone || null, address || null, date_of_birth || null], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'User ID already exists' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true, id: result.insertId });
  });
});

app.get('/api/users', (req, res) => {
  pool.query('SELECT * FROM users ORDER BY created_at DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
  console.log('Form  →  http://localhost:3000/form.html');
  console.log('Table →  http://localhost:3000/table.html');
});