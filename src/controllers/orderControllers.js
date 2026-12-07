import pool from "../config/database.js";

// Membuat pesanan
async function createOrder(req, res) {
  try {
    const items = req.body.items;

    // Harus ada minimal 1 produk
    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Pesanan harus memiliki minimal satu produk",
      });
    }

    let totalHarga = 0;
    const daftarItem = [];

    // Langkah 1: cek stok dan hitung total harga
    for (const item of items) {
      if (!item.product_id || !item.quantity || item.quantity <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID produk dan jumlah pesanan tidak valid",
        });
      }

      const [produk] = await pool.query("SELECT * FROM products WHERE id = ?", [
        item.product_id,
      ]);

      if (produk.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Produk tidak ditemukan",
        });
      }

      if (produk[0].stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: "Stok " + produk[0].name + " tidak mencukupi",
        });
      }

      const subtotal = Number(produk[0].price) * Number(item.quantity);

      totalHarga = totalHarga + subtotal;

      daftarItem.push({
        product_id: item.product_id,
        quantity: item.quantity,
        subtotal: subtotal,
      });
    }

    // Data customer
    const { customer_name, phone, address, note, payment_method } = req.body;

    if (!["COD", "TRANSFER"].includes(payment_method)) {
      return res.status(400).json({
        success: false,
        message: "Metode pembayaran tidak valid",
      });
    }

    // Cek data customer
    if (!customer_name || !phone || !address) {
      return res.status(400).json({
        success: false,
        message: "Nama, nomor HP, dan alamat wajib diisi",
      });
    }

    // Langkah 2 & 3: simpan pesanan, detail, dan kurangi stok
    // [PERBAIKAN] dalam satu transaksi. Kalau stok ternyata sudah habis
    // (misal dibeli customer lain di saat bersamaan), semuanya dibatalkan.
    const koneksi = await pool.getConnection();
    let orderId;

    try {
      await koneksi.beginTransaction();

      const [pesanan] = await koneksi.query(
        `INSERT INTO orders
        (user_id, customer_name, phone, address, note, payment_method, total_price)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id,
          customer_name,
          phone,
          address,
          note || null,
          payment_method,
          totalHarga,
        ],
      );

      orderId = pesanan.insertId;

      for (const item of daftarItem) {
        // stok hanya berkurang kalau masih cukup
        const [kurang] = await koneksi.query(
          "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
          [item.quantity, item.product_id, item.quantity],
        );

        if (kurang.affectedRows === 0) {
          throw new Error("STOK_HABIS");
        }

        await koneksi.query(
          `INSERT INTO order_details
          (order_id, product_id, quantity, subtotal)
          VALUES (?, ?, ?, ?)`,
          [orderId, item.product_id, item.quantity, item.subtotal],
        );
      }

      await koneksi.commit();
    } catch (error) {
      await koneksi.rollback();

      if (error.message === "STOK_HABIS") {
        return res.status(400).json({
          success: false,
          message: "Stok produk tidak mencukupi",
        });
      }

      throw error;
    } finally {
      koneksi.release();
    }

    res.status(201).json({
      success: true,
      message: "Pesanan berhasil dibuat",
      data: {
        id: orderId,
        total_price: totalHarga,
        payment_method: payment_method,
        items: daftarItem,
      },
    });
  } catch (error) {
    console.log("Create order error:", error.message);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Mengambil daftar pesanan
async function getOrders(req, res) {
  try {
    let orders;

    // Admin lihat semua pesanan
    if (req.user.role === "admin") {
      const [hasil] = await pool.query(
        `SELECT orders.*, users.name AS customer_name
         FROM orders
         JOIN users ON users.id = orders.user_id
         ORDER BY orders.id DESC`,
      );

      orders = hasil;
    } else {
      // Customer hanya melihat pesanannya sendiri
      const [hasil] = await pool.query(
        `SELECT orders.*, users.name AS user_name
         FROM orders
         JOIN users ON users.id = orders.user_id
         WHERE orders.user_id = ?
         ORDER BY orders.id DESC`,
        [req.user.id],
      );

      orders = hasil;
    }

    // Ambil detail produk setiap pesanan
    for (const order of orders) {
      const [items] = await pool.query(
        `SELECT
          products.name AS product_name,
          products.image_url AS image_url,
          order_details.quantity,
          order_details.subtotal
         FROM order_details
         JOIN products
           ON products.id = order_details.product_id
         WHERE order_details.order_id = ?`,
        [order.id],
      );

      order.items = items;
    }

    res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.log("Get orders error:", error.message);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Mengubah status pesanan
async function updateOrderStatus(req, res) {
  try {
    const status = req.body.status;

    // Status harus sama dengan ENUM di database
    const statusBoleh = ["Menunggu", "Diproses", "Selesai"];

    if (!statusBoleh.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status pesanan tidak valid",
      });
    }

    // [BARU] saat status jadi Selesai, simpan tanggal & jam selesainya.
    // Kalau status diubah ke selain Selesai, tanggal selesai dikosongkan.
    const [hasil] = await pool.query(
      `UPDATE orders
       SET status = ?,
           completed_at = IF(? = 'Selesai', NOW(), NULL)
       WHERE id = ?`,
      [status, status, req.params.id],
    );

    if (hasil.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Pesanan tidak ditemukan",
      });
    }

    res.status(200).json({
      success: true,
      message: "Status pesanan berhasil diubah",
    });
  } catch (error) {
    console.log("Update order error:", error.message);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

// Menghapus pesanan
async function deleteOrder(req, res) {
  try {
    const [hasil] = await pool.query("DELETE FROM orders WHERE id = ?", [
      req.params.id,
    ]);

    if (hasil.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Pesanan tidak ditemukan",
      });
    }

    res.status(200).json({
      success: true,
      message: "Pesanan berhasil dihapus",
    });
  } catch (error) {
    console.log("Delete order error:", error.message);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
}

export { createOrder, getOrders, updateOrderStatus, deleteOrder };
