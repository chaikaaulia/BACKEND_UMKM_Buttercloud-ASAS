import pool from "../config/database.js";
import uploadToCloudinary from "../cloudinary/uploadToCloudinary.js";

// Ambil semua produk
async function getProducts(req, res) {
  try {
    const [products] = await pool.query(
      `SELECT products.*, categories.name AS category_name
       FROM products
       JOIN categories ON categories.id_category = products.id_category
       ORDER BY products.id DESC`,
    );

    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    console.log("Get products error:", error.message);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Ambil satu produk
async function getProductById(req, res) {
  try {
    const [products] = await pool.query(
      `SELECT products.*, categories.name AS category_name
       FROM products
       JOIN categories ON categories.id_category = products.id_category
       WHERE products.id = ?`,
      [req.params.id],
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Produk tidak ditemukan",
      });
    }

    res.status(200).json({
      success: true,
      data: products[0],
    });
  } catch (error) {
    console.log("Get product error:", error.message);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Tambah produk
async function createProduct(req, res) {
  try {
    console.log("BODY:", req.body);
    console.log("FILE:", req.file);
    console.log("USER:", req.user);

    const { id_category, name, description, price, stock } = req.body;

    // Cek user login
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "User belum login atau token tidak valid",
      });
    }

    // Cek data wajib
    if (!id_category || !name || !price || !stock) {
      return res.status(400).json({
        success: false,
        message: "Kategori, nama, harga, dan stok wajib diisi",
      });
    }

    // Cek kategori
    const [kategori] = await pool.query(
      "SELECT id_category FROM categories WHERE id_category = ?",
      [id_category],
    );

    if (kategori.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Kategori tidak ditemukan",
      });
    }

    // Cek gambar
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Gambar produk wajib diupload",
      });
    }

    // Upload gambar ke Cloudinary
    let imageUrl = null;

    try {
      const hasilUpload = await uploadToCloudinary(req.file.buffer);
      imageUrl = hasilUpload.secure_url;
    } catch (error) {
      console.log("Cloudinary upload error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Gagal mengupload gambar ke Cloudinary",
      });
    }

    // Simpan produk
    const [hasil] = await pool.query(
      `INSERT INTO products
       (id_category, created_by, name, description, price, stock, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id_category,
        req.user.id,
        name,
        description || null,
        price,
        stock,
        imageUrl,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Produk berhasil ditambahkan",
      data: {
        id: hasil.insertId,
        id_category: id_category,
        name: name,
        description: description || null,
        price: price,
        stock: stock,
        image_url: imageUrl,
      },
    });
  } catch (error) {
    console.log("Create product error:", error.message);

    res.status(500).json({
      success: false,
      message: "Gagal menyimpan produk",
      error: error.message,
    });
  }
}

// Ubah produk
async function updateProduct(req, res) {
  try {
    const { id_category, name, description, price, stock } = req.body;

    // Cek user login
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "User belum login atau token tidak valid",
      });
    }

    // Cek produk
    const [produkLama] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [req.params.id],
    );

    if (produkLama.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Produk tidak ditemukan",
      });
    }

    // Cek data wajib
    if (!id_category || !name || !price || !stock) {
      return res.status(400).json({
        success: false,
        message: "Kategori, nama, harga, dan stok wajib diisi",
      });
    }

    // Cek kategori
    const [kategori] = await pool.query(
      "SELECT id_category FROM categories WHERE id_category = ?",
      [id_category],
    );

    if (kategori.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Kategori tidak ditemukan",
      });
    }

    // Gunakan gambar lama
    let imageUrl = produkLama[0].image_url;

    // Kalau ada gambar baru, upload ke Cloudinary
    if (req.file) {
      try {
        const hasilUpload = await uploadToCloudinary(req.file.buffer);
        imageUrl = hasilUpload.secure_url;
      } catch (error) {
        console.log("Cloudinary upload error:", error.message);

        return res.status(500).json({
          success: false,
          message: "Gagal mengupload gambar baru",
        });
      }
    }

    // Update produk
    await pool.query(
      `UPDATE products
       SET id_category = ?,
           name = ?,
           description = ?,
           price = ?,
           stock = ?,
           image_url = ?
       WHERE id = ?`,
      [
        id_category,
        name,
        description || null,
        price,
        stock,
        imageUrl,
        req.params.id,
      ],
    );

    res.status(200).json({
      success: true,
      message: "Produk berhasil diubah",
    });
  } catch (error) {
    console.log("Update product error:", error.message);

    res.status(500).json({
      success: false,
      message: "Gagal mengubah produk",
      error: error.message,
    });
  }
}

// Hapus produk
async function deleteProduct(req, res) {
  try {
    // Cek user login
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "User belum login atau token tidak valid",
      });
    }

    const [hasil] = await pool.query("DELETE FROM products WHERE id = ?", [
      req.params.id,
    ]);

    if (hasil.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Produk tidak ditemukan",
      });
    }

    res.status(200).json({
      success: true,
      message: "Produk berhasil dihapus",
    });
  } catch (error) {
    console.log("Delete product error:", error.message);

    res.status(500).json({
      success: false,
      message: "Gagal menghapus produk",
      error: error.message,
    });
  }
}

export {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
