import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";

// ==========================================
// REGISTER CUSTOMER
// ==========================================
async function register(req, res) {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Nama, email, dan password wajib diisi",
      });
    }

    if (!email.includes("@")) {
      return res.status(400).json({
        success: false,
        message: "Format email tidak valid",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password minimal 6 karakter",
      });
    }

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

    const passwordAcak = await bcrypt.hash(password, 10);

    // Semua akun yang mendaftar otomatis menjadi customer.
    // Role admin tidak boleh dipilih melalui Register.
    const [hasil] = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'customer')`,
      [name, email, passwordAcak],
    );

    return res.status(201).json({
      success: true,
      message: "Register berhasil. Silakan login.",
      data: {
        id: hasil.insertId,
        name,
        email,
        role: "customer",
      },
    });
  } catch (error) {
    console.log("Register error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// ==========================================
// LOGIN ADMIN DAN CUSTOMER
// ==========================================
async function login(req, res) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email dan password wajib diisi",
      });
    }

    const [users] = await pool.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah",
      });
    }

    const user = users[0];

    const cocok = await bcrypt.compare(password, user.password);

    if (!cocok) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah",
      });
    }

    const role = String(user.role).toLowerCase();

    if (!["admin", "customer"].includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Role akun tidak valid",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      },
    );

    return res.status(200).json({
      success: true,
      message: "Login berhasil",
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role,
        },
      },
    });
  } catch (error) {
    console.log("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// ==========================================
// CEK SESSION / AKUN YANG SEDANG LOGIN
// ==========================================
async function getMe(req, res) {
  try {
    const [users] = await pool.query(
      `SELECT id, name, email, role
       FROM users
       WHERE id = ?`,
      [req.user.id],
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Akun tidak ditemukan",
      });
    }

    const user = users[0];
    const role = String(user.role).toLowerCase();

    if (!["admin", "customer"].includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Role akun tidak valid",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role,
        },
      },
    });
  } catch (error) {
    console.log("Get profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

export { register, login, getMe };
