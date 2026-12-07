import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";

// Register
async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    // Semua data wajib diisi
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Nama, email, dan password wajib diisi",
      });
    }

    // Password minimal 6 karakter
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password minimal 6 karakter",
      });
    }

    // Cek email sudah dipakai atau belum
    const [cekEmail] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );

    if (cekEmail.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email sudah digunakan",
      });
    }

    // Enkripsi password
    const passwordAcak = await bcrypt.hash(password, 10);

    // Simpan ke database
    const [hasil] = await pool.query(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, passwordAcak],
    );

    res.status(201).json({
      success: true,
      message: "Register berhasil",
      data: { id: hasil.insertId, name: name, email: email },
    });
  } catch (error) {
    console.log("Register error:", error.message);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Login
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email dan password wajib diisi",
      });
    }

    // Cari user berdasarkan email
    const [users] = await pool.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);

    // Kalau email tidak ketemu
    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah",
      });
    }

    const user = users[0];

    // Cek password
    const cocok = await bcrypt.compare(password, user.password);

    if (!cocok) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah",
      });
    }

    // Buat token
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.status(200).json({
      success: true,
      message: "Login berhasil",
      data: {
        token: token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    console.log("Login error:", error.message);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

export { register, login };
