const express = require("express");
const mysql = require("mysql2/promise");
require("dotenv").config();

const app = express();

app.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT || 3000;
const INSTANCE_ID = process.env.INSTANCE_ID || "LOCAL";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

function layout(title, content) {
  return `
  <!DOCTYPE html>
  <html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <style>
      body {
        margin: 0;
        font-family: Arial, sans-serif;
        background: #f4f6f8;
        color: #222;
      }
      .navbar {
        background: #2563eb;
        color: white;
        padding: 18px 32px;
        font-size: 22px;
        font-weight: bold;
      }
      .container {
        padding: 28px;
        max-width: 900px;
        margin: auto;
      }
      .card {
        background: white;
        border-radius: 12px;
        padding: 22px;
        margin-bottom: 20px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      }
      .badge {
        display: inline-block;
        background: #dbeafe;
        color: #1d4ed8;
        padding: 8px 12px;
        border-radius: 8px;
        font-weight: bold;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 12px;
      }
      th, td {
        border-bottom: 1px solid #ddd;
        padding: 10px;
        text-align: left;
      }
      th {
        background: #f1f5f9;
      }
      input {
        width: 100%;
        padding: 10px;
        margin: 8px 0 14px;
        border: 1px solid #ccc;
        border-radius: 8px;
      }
      button {
        background: #2563eb;
        color: white;
        padding: 10px 16px;
        border: none;
        border-radius: 8px;
        cursor: pointer;
      }
      a {
        color: #2563eb;
        text-decoration: none;
        font-weight: bold;
      }
    </style>
  </head>
  <body>
    <div class="navbar">Cloud Member Portal</div>
    <div class="container">
      ${content}
    </div>
  </body>
  </html>
  `;
}

app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

app.get("/login", (req, res) => {
  res.send(layout("Login", `
    <div class="card">
      <h2>Login</h2>
      <p>Gunakan akun dari database.</p>
      <form method="POST" action="/login">
        <label>Username</label>
        <input type="text" name="username" required />

        <label>Password</label>
        <input type="password" name="password" required />

        <button type="submit">Login</button>
      </form>
    </div>
  `));
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const [rows] = await pool.query(
      "SELECT * FROM users WHERE username = ? AND password = ?",
      [username, password]
    );

    if (rows.length > 0) {
      res.redirect(`/?user=${username}`);
    } else {
      res.send(layout("Login Gagal", `
        <div class="card">
          <h2>Login gagal</h2>
          <p>Username atau password salah.</p>
          <a href="/login">Coba lagi</a>
        </div>
      `));
    }
  } catch (error) {
    res.status(500).send("Database error: " + error.message);
  }
});

app.get("/", async (req, res) => {
  try {
    const [members] = await pool.query("SELECT * FROM members");
    const [menus] = await pool.query("SELECT * FROM menus");

    const memberRows = members.map(member => `
      <tr>
        <td>${member.name}</td>
        <td>${member.nim}</td>
        <td>${member.role}</td>
      </tr>
    `).join("");

    const menuItems = menus.map(menu => `
      <li><b>${menu.menu_name}</b> - ${menu.description}</li>
    `).join("");

    res.send(layout("Dashboard", `
      <div class="card">
        <h2>Dashboard Tugas Besar Komputasi Awan</h2>
        <p class="badge">Dilayani oleh Web Server Instance ${INSTANCE_ID}</p>
        <p>User login: <b>${req.query.user || "Belum login"}</b></p>
        <p><a href="/login">Login</a></p>
      </div>

      <div class="card">
        <h3>Menu Utama</h3>
        <ul>
          ${menuItems}
        </ul>
      </div>

      <div class="card">
        <h3>Data Anggota Kelompok dari Database Server</h3>
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>NIM</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            ${memberRows}
          </tbody>
        </table>
      </div>
    `));
  } catch (error) {
    res.status(500).send("Database error: " + error.message);
  }
});

app.listen(PORT, () => {
  console.log(`App running on port ${PORT}`);
});