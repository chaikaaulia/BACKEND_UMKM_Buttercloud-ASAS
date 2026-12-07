import pool from "../config/database.js";

// Ambil semua kategori
async function getCategories(req, res) {
  try {
    const [categories] = await pool.query("SELECT * FROM categories");

    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.log("Get categories error:", error.message);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Tambah kategori
async function createCategory(req, res) {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Nama kategori wajib diisi",
      });
    }

    const [hasil] = await pool.query(
      "INSERT INTO categories (name, description) VALUES (?, ?)",
      [name, description],
    );

    res.status(201).json({
      success: true,
      message: "Kategori berhasil ditambahkan",
      data: { id: hasil.insertId, name: name, description: description },
    });
  } catch (error) {
    console.log("Create category error:", error.message);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Ubah kategori
async function updateCategory(req, res) {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Nama kategori wajib diisi",
      });
    }

    const [hasil] = await pool.query(
      "UPDATE categories SET name = ?, description = ? WHERE id = ?",
      [name, description, req.params.id],
    );

    // Kalau id tidak ketemu
    if (hasil.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Kategori tidak ditemukan",
      });
    }

    res.status(200).json({
      success: true,
      message: "Kategori berhasil diubah",
    });
  } catch (error) {
    console.log("Update category error:", error.message);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Hapus kategori
async function deleteCategory(req, res) {
  try {
    const [hasil] = await pool.query("DELETE FROM categories WHERE id = ?", [
      req.params.id,
    ]);

    if (hasil.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Kategori tidak ditemukan",
      });
    }

    res.status(200).json({
      success: true,
      message: "Kategori berhasil dihapus",
    });
  } catch (error) {
    console.log("Delete category error:", error.message);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

export { getCategories, createCategory, updateCategory, deleteCategory };
